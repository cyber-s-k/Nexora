import { NextResponse } from "next/server";
import { db, ensureDbInitialized } from "@/db";
import { tasks, projects } from "@/db/schema";
import { taskSchema } from "@/lib/validations";
import { requireAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { eq, and, asc, desc } from "drizzle-orm";

export async function GET(req: Request) {
  try {
    const user = await requireAuth();
    await ensureDbInitialized();

    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get("projectId");

    const conditions = [eq(tasks.userId, user.id)];
    if (projectId) {
      conditions.push(eq(tasks.projectId, projectId));
    }

    const list = await db
      .select()
      .from(tasks)
      .where(and(...conditions))
      .orderBy(asc(tasks.position), desc(tasks.createdAt));

    return NextResponse.json({ tasks: list });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const parsed = taskSchema.parse(body);

    await ensureDbInitialized();

    // Verify project ownership if projectId is provided
    if (parsed.projectId) {
      const [proj] = await db
        .select({ id: projects.id })
        .from(projects)
        .where(and(eq(projects.id, parsed.projectId), eq(projects.userId, user.id)))
        .limit(1);

      if (!proj) {
        return NextResponse.json(
          { error: "Указанный проект не найден или доступ запрещён" },
          { status: 403 }
        );
      }
    }

    const [created] = await db
      .insert(tasks)
      .values({
        userId: user.id,
        projectId: parsed.projectId || null,
        title: parsed.title,
        description: parsed.description || "",
        status: parsed.status,
        priority: parsed.priority,
        dueDate: parsed.dueDate ? new Date(parsed.dueDate) : null,
        position: parsed.position ?? 0,
        completedAt: parsed.status === "done" ? new Date() : null,
      })
      .returning();

    return NextResponse.json({ task: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
