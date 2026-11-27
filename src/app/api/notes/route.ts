import { NextResponse } from "next/server";
import { db, ensureDbInitialized } from "@/db";
import { notes } from "@/db/schema";
import { noteSchema } from "@/lib/validations";
import { requireAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { eq, desc } from "drizzle-orm";

function formatNote(n: typeof notes.$inferSelect) {
  let parsedTags: string[] = [];
  try {
    parsedTags = JSON.parse(n.tags || "[]");
  } catch {
    parsedTags = [];
  }
  return {
    ...n,
    tags: Array.isArray(parsedTags) ? parsedTags : [],
  };
}

export async function GET() {
  try {
    const user = await requireAuth();
    await ensureDbInitialized();

    const list = await db
      .select()
      .from(notes)
      .where(eq(notes.userId, user.id))
      .orderBy(desc(notes.updatedAt));

    return NextResponse.json({ notes: list.map(formatNote) });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const parsed = noteSchema.parse(body);

    await ensureDbInitialized();

    const [created] = await db
      .insert(notes)
      .values({
        userId: user.id,
        title: parsed.title,
        content: parsed.content || "",
        summary: parsed.summary || "",
        folderId: parsed.folderId || null,
        projectId: parsed.projectId || null,
        tags: JSON.stringify(parsed.tags || []),
        isFavorite: parsed.isFavorite ?? false,
      })
      .returning();

    return NextResponse.json({ note: formatNote(created) }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
