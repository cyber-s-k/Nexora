import { NextResponse } from "next/server";
import { db, ensureDbInitialized } from "@/db";
import { notes } from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { getAIProvider } from "@/lib/ai-provider";
import { handleApiError } from "@/lib/api-error";
import { eq, and } from "drizzle-orm";
import { z } from "zod";

const summarizeSchema = z.object({
  noteId: z.string().uuid().optional(),
  text: z.string().min(10, "Текст для суммаризации слишком короткий").max(100000),
});

export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const parsed = summarizeSchema.parse(body);

    await ensureDbInitialized();

    const aiAdapter = getAIProvider();
    const result = await aiAdapter.complete({
      mode: "summarize",
      messages: [
        {
          role: "user",
          content: `Сделай краткую структурированную выжимку (Summary) и выдели главные тезисы из следующего текста:\n\n${parsed.text}`,
        },
      ],
    });

    if (!result.configured) {
      return NextResponse.json(
        {
          configured: false,
          error: result.error,
          setupInstructions: result.setupInstructions,
        },
        { status: 503 }
      );
    }

    if (result.error || !result.reply) {
      return NextResponse.json(
        {
          configured: true,
          error: result.error || "Ошибка генерации суммаризации",
        },
        { status: 502 }
      );
    }

    if (parsed.noteId) {
      await db
        .update(notes)
        .set({ summary: result.reply, updatedAt: new Date() })
        .where(and(eq(notes.id, parsed.noteId), eq(notes.userId, user.id)));
    }

    return NextResponse.json({
      configured: true,
      summary: result.reply,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
