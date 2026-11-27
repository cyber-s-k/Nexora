import { NextResponse } from "next/server";
import { db, ensureDbInitialized } from "@/db";
import { conversations, messages } from "@/db/schema";
import { conversationSchema } from "@/lib/validations";
import { requireAuth } from "@/lib/auth";
import { getAIStatus } from "@/lib/ai-provider";
import { handleApiError } from "@/lib/api-error";
import { eq, desc, asc, and } from "drizzle-orm";

export async function GET(req: Request) {
  try {
    const user = await requireAuth();
    await ensureDbInitialized();

    const { searchParams } = new URL(req.url);
    const conversationId = searchParams.get("conversationId");

    const convList = await db
      .select()
      .from(conversations)
      .where(eq(conversations.userId, user.id))
      .orderBy(desc(conversations.updatedAt));

    let activeMessages: (typeof messages.$inferSelect)[] = [];
    const targetConvId = conversationId || convList[0]?.id;

    if (targetConvId) {
      // Ensure user owns conversation
      const owns = convList.some((c) => c.id === targetConvId);
      if (owns) {
        activeMessages = await db
          .select()
          .from(messages)
          .where(
            and(
              eq(messages.conversationId, targetConvId),
              eq(messages.userId, user.id)
            )
          )
          .orderBy(asc(messages.createdAt));
      }
    }

    return NextResponse.json({
      conversations: convList,
      activeConversationId: targetConvId || null,
      messages: activeMessages,
      aiStatus: getAIStatus(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const parsed = conversationSchema.parse(body);

    await ensureDbInitialized();

    const aiStatus = getAIStatus();

    const [created] = await db
      .insert(conversations)
      .values({
        userId: user.id,
        projectId: parsed.projectId || null,
        title: parsed.title,
        model: aiStatus.model,
      })
      .returning();

    return NextResponse.json({ conversation: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
