import { NextResponse } from "next/server";
import { db, ensureDbInitialized } from "@/db";
import { projects, tasks } from "@/db/schema";
import { projectSchema } from "@/lib/validations";
import { requireAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { eq, desc } from "drizzle-orm";

export async function GET() {
  try {
    const user = await requireAuth();
    await ensureDbInitialized();

    const userProjects = await db
      .select()
      .from(projects)
      .where(eq(projects.userId, user.id))
      .orderBy(desc(projects.createdAt));

    const userTasks = await db
      .select()
      .from(tasks)
      .where(eq(tasks.userId, user.id));

    const enriched = userProjects.map((proj) => {
      const projTasks = userTasks.filter((t) => t.projectId === proj.id);
      const totalTasks = projTasks.length;
      const completedTasks = projTasks.filter((t) => t.status === "done").length;
      const progress =
        totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

      return {
        ...proj,
        totalTasks,
        completedTasks,
        progress,
      };
    });

    return NextResponse.json({ projects: enriched });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const parsed = projectSchema.parse(body);

    await ensureDbInitialized();

    const [created] = await db
      .insert(projects)
      .values({
        userId: user.id,
        name: parsed.name,
        description: parsed.description || "",
        status: parsed.status,
        priority: parsed.priority,
        color: parsed.color,
        dueDate: parsed.dueDate ? new Date(parsed.dueDate) : null,
      })
      .returning();

    return NextResponse.json(
      {
        project: {
          ...created,
          totalTasks: 0,
          completedTasks: 0,
          progress: 0,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
