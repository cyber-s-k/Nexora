import { NextResponse } from "next/server";
import { db, ensureDbInitialized } from "@/db";
import {
  projects,
  tasks,
  notes,
  files,
  calendarEvents,
  messages,
} from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { eq } from "drizzle-orm";

export async function GET(req: Request) {
  try {
    const user = await requireAuth();
    await ensureDbInitialized();

    const { searchParams } = new URL(req.url);
    const range = searchParams.get("range") === "month" ? 30 : 7;

    const [
      userProjects,
      userTasks,
      userNotes,
      userFiles,
      userEvents,
      userMessages,
    ] = await Promise.all([
      db.select().from(projects).where(eq(projects.userId, user.id)),
      db.select().from(tasks).where(eq(tasks.userId, user.id)),
      db.select().from(notes).where(eq(notes.userId, user.id)),
      db.select().from(files).where(eq(files.userId, user.id)),
      db.select().from(calendarEvents).where(eq(calendarEvents.userId, user.id)),
      db.select().from(messages).where(eq(messages.userId, user.id)),
    ]);

    const totalProjects = userProjects.length;
    const activeProjects = userProjects.filter((p) => p.status === "active").length;
    const completedProjects = userProjects.filter(
      (p) => p.status === "completed"
    ).length;

    const totalTasks = userTasks.length;
    const completedTasks = userTasks.filter((t) => t.status === "done").length;
    const inProgressTasks = userTasks.filter(
      (t) => t.status === "in_progress"
    ).length;
    const reviewTasks = userTasks.filter((t) => t.status === "review").length;
    const todoTasks = userTasks.filter((t) => t.status === "todo").length;

    const completionRate =
      totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    // Build daily activity timeline for the last `range` days (7 or 30)
    const now = new Date();
    const dailyStats: {
      date: string;
      label: string;
      completedTasks: number;
      createdTasks: number;
      notesUpdated: number;
      aiInteractions: number;
      productivityScore: number;
    }[] = [];

    for (let i = range - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const dayKey = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("ru-RU", {
        day: "2-digit",
        month: "short",
      });

      const completedOnDay = userTasks.filter(
        (t) =>
          t.completedAt &&
          new Date(t.completedAt).toISOString().slice(0, 10) === dayKey
      ).length;

      const createdOnDay = userTasks.filter(
        (t) => new Date(t.createdAt).toISOString().slice(0, 10) === dayKey
      ).length;

      const notesOnDay = userNotes.filter(
        (n) => new Date(n.updatedAt).toISOString().slice(0, 10) === dayKey
      ).length;

      const aiOnDay = userMessages.filter(
        (m) =>
          m.role === "user" &&
          new Date(m.createdAt).toISOString().slice(0, 10) === dayKey
      ).length;

      const productivityScore =
        completedOnDay * 25 + createdOnDay * 10 + notesOnDay * 15 + aiOnDay * 5;

      dailyStats.push({
        date: dayKey,
        label,
        completedTasks: completedOnDay,
        createdTasks: createdOnDay,
        notesUpdated: notesOnDay,
        aiInteractions: aiOnDay,
        productivityScore,
      });
    }

    // Project progress breakdown
    const projectProgress = userProjects.map((p) => {
      const pTasks = userTasks.filter((t) => t.projectId === p.id);
      const done = pTasks.filter((t) => t.status === "done").length;
      const total = pTasks.length;
      const percent = total > 0 ? Math.round((done / total) * 100) : 0;
      return {
        id: p.id,
        name: p.name,
        color: p.color,
        status: p.status,
        totalTasks: total,
        completedTasks: done,
        progress: percent,
      };
    });

    // Priority distribution
    const priorityDistribution = [
      {
        name: "Низкий",
        key: "low",
        value: userTasks.filter((t) => t.priority === "low").length,
        color: "#64748b",
      },
      {
        name: "Средний",
        key: "medium",
        value: userTasks.filter((t) => t.priority === "medium").length,
        color: "#3b82f6",
      },
      {
        name: "Высокий",
        key: "high",
        value: userTasks.filter((t) => t.priority === "high").length,
        color: "#8b5cf6",
      },
      {
        name: "Критический",
        key: "urgent",
        value: userTasks.filter((t) => t.priority === "urgent").length,
        color: "#ec4899",
      },
    ];

    const statusDistribution = [
      { name: "К выполнению", value: todoTasks, color: "#64748b" },
      { name: "В работе", value: inProgressTasks, color: "#3b82f6" },
      { name: "На проверке", value: reviewTasks, color: "#a855f7" },
      { name: "Готово", value: completedTasks, color: "#10b981" },
    ];

    return NextResponse.json({
      summary: {
        totalProjects,
        activeProjects,
        completedProjects,
        totalTasks,
        completedTasks,
        inProgressTasks,
        todoTasks,
        reviewTasks,
        completionRate,
        totalNotes: userNotes.length,
        totalFiles: userFiles.length,
        totalStorageBytes: userFiles.reduce((acc, f) => acc + f.sizeBytes, 0),
        upcomingEventsCount: userEvents.filter(
          (e) => new Date(e.startTime).getTime() >= Date.now()
        ).length,
      },
      dailyStats,
      projectProgress,
      priorityDistribution,
      statusDistribution,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
