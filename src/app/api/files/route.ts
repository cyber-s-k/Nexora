import { NextResponse } from "next/server";
import { db, ensureDbInitialized } from "@/db";
import { files } from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { getStorageProvider } from "@/lib/storage";
import { handleApiError } from "@/lib/api-error";
import { eq, desc } from "drizzle-orm";

export async function GET() {
  try {
    const user = await requireAuth();
    await ensureDbInitialized();

    const list = await db
      .select()
      .from(files)
      .where(eq(files.userId, user.id))
      .orderBy(desc(files.createdAt));

    return NextResponse.json({ files: list });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    await ensureDbInitialized();

    const formData = await req.formData();
    const fileEntry = formData.get("file");
    const folderId = formData.get("folderId")?.toString() || null;
    const projectId = formData.get("projectId")?.toString() || null;
    const customName = formData.get("name")?.toString()?.trim();

    if (!fileEntry || !(fileEntry instanceof File)) {
      return NextResponse.json(
        { error: "Файл не передан в запросе" },
        { status: 400 }
      );
    }

    const maxBytes = 10 * 1024 * 1024; // 10MB
    if (fileEntry.size > maxBytes) {
      return NextResponse.json(
        { error: "Размер файла превышает 10 МБ" },
        { status: 400 }
      );
    }

    const arrayBuffer = await fileEntry.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const storage = getStorageProvider();
    const stored = await storage.upload({
      userId: user.id,
      originalName: fileEntry.name,
      buffer,
      mimeType: fileEntry.type || "application/octet-stream",
    });

    const [created] = await db
      .insert(files)
      .values({
        userId: user.id,
        folderId: folderId || null,
        projectId: projectId || null,
        name: customName || fileEntry.name,
        originalName: fileEntry.name,
        mimeType: fileEntry.type || "application/octet-stream",
        sizeBytes: stored.sizeBytes,
        storageKey: stored.storageKey,
        storageProvider: stored.provider,
      })
      .returning();

    return NextResponse.json({ file: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
