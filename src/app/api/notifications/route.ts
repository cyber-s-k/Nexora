import { NextResponse } from "next/server";
import { db, ensureDbInitialized } from "@/db";
import { notifications } from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { eq, desc } from "drizzle-orm";

export async function GET() {
  try {
    const user = await requireAuth();
    await ensureDbInitialized();

    const list = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, user.id))
      .orderBy(desc(notifications.createdAt));

    return NextResponse.json({ notifications: list });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH() {
  try {
    const user = await requireAuth();
    await ensureDbInitialized();

    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.userId, user.id));

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
