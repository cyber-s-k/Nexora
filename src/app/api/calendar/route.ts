import { NextResponse } from "next/server";
import { db, ensureDbInitialized } from "@/db";
import { calendarEvents } from "@/db/schema";
import { calendarEventSchema } from "@/lib/validations";
import { requireAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { eq, asc } from "drizzle-orm";

export async function GET() {
  try {
    const user = await requireAuth();
    await ensureDbInitialized();

    const events = await db
      .select()
      .from(calendarEvents)
      .where(eq(calendarEvents.userId, user.id))
      .orderBy(asc(calendarEvents.startTime));

    return NextResponse.json({ events });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const parsed = calendarEventSchema.parse(body);

    await ensureDbInitialized();

    const [created] = await db
      .insert(calendarEvents)
      .values({
        userId: user.id,
        title: parsed.title,
        description: parsed.description || "",
        startTime: new Date(parsed.startTime),
        endTime: new Date(parsed.endTime),
        allDay: parsed.allDay ?? false,
        reminderMinutes: parsed.reminderMinutes ?? 30,
        color: parsed.color,
        taskId: parsed.taskId || null,
        projectId: parsed.projectId || null,
      })
      .returning();

    return NextResponse.json({ event: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
