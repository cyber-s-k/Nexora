import { NextResponse } from "next/server";
import { db, ensureDbInitialized } from "@/db";
import { folders } from "@/db/schema";
import { folderSchema } from "@/lib/validations";
import { requireAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { eq, and, asc } from "drizzle-orm";

export async function GET(req: Request) {
  try {
    const user = await requireAuth();
    await ensureDbInitialized();

    const { searchParams } = new URL(req.url);
    const kind = searchParams.get("kind");

    const conditions = [eq(folders.userId, user.id)];
    if (kind === "notes" || kind === "files") {
      conditions.push(eq(folders.kind, kind));
    }

    const list = await db
      .select()
      .from(folders)
      .where(and(...conditions))
      .orderBy(asc(folders.name));

    return NextResponse.json({ folders: list });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const parsed = folderSchema.parse(body);

    await ensureDbInitialized();

    const [created] = await db
      .insert(folders)
      .values({
        userId: user.id,
        name: parsed.name,
        kind: parsed.kind,
        parentId: parsed.parentId || null,
        color: parsed.color,
      })
      .returning();

    return NextResponse.json({ folder: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
