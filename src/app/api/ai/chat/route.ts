import { NextResponse } from "next/server";
import { db, ensureDbInitialized } from "@/db";
import {
  conversations,
  messages,
  projects,
  tasks,
  notes,
  calendarEvents,
  notifications,
} from "@/db/schema";
import { aiMessageInputSchema } from "@/lib/validations";
import { requireAuth, deriveDeterministicUuid } from "@/lib/auth";
import { getAIProvider, analyzeAttachedFileStats } from "@/lib/ai-provider";
import { handleApiError } from "@/lib/api-error";
import { eq, and, asc } from "drizzle-orm";

export interface ExecutedAgentAction {
  type: "note" | "project" | "task" | "calendar" | "phone_reminder";
  title: string;
  details: string;
  link: string;
  createdNote?: {
    id: string;
    folderId: string | null;
    title: string;
    content: string;
    summary: string;
    tags: string[];
    isFavorite: boolean;
    updatedAt: string;
  };
  createdProject?: {
    id: string;
    name: string;
    description: string;
    status: string;
    priority: string;
    color: string;
  };
}

async function executeAutonomousWorkspaceActions(params: {
  userId: string;
  prompt: string;
  aiReply: string;
  attachmentName?: string | null;
  attachmentContent?: string | null;
}): Promise<ExecutedAgentAction[]> {
  const executed: ExecutedAgentAction[] = [];
  const lower = params.prompt.toLowerCase();

  // 1. Detect Note / Reminder / Statistics Note creation intent
  const wantsNote =
    lower.includes("создай заметку") ||
    lower.includes("сделай заметку") ||
    lower.includes("добавь заметку") ||
    lower.includes("запиши в заметки") ||
    lower.includes("сохрани в заметки") ||
    lower.includes("сохрани отчёт в заметки") ||
    lower.includes("напомни") ||
    lower.includes("уведомление на телефон") ||
    lower.includes("заметку") ||
    lower.includes("create note") ||
    lower.includes("qayd") ||
    Boolean(params.attachmentContent);

  if (wantsNote) {
    const cleanTitle =
      params.prompt
        .replace(
          /^(создай заметку на завтра:?|создай заметку:?|сделай заметку:?|добавь заметку:?|запиши в заметки:?|сохрани в заметки:?|напомни мне:?|напомни:?)\s*/i,
          ""
        )
        .slice(0, 90)
        .trim() ||
      (params.attachmentName
        ? `Статистика и анализ: ${params.attachmentName}`
        : "Заметка от ИИ-агента NEXORA");

    const now = new Date();
    let reminderDate = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    if (lower.includes("сегодня") || lower.includes("через час")) {
      reminderDate = new Date(now.getTime() + 60 * 60 * 1000);
    }
    const isoDateStr = reminderDate.toISOString().slice(0, 16).replace("T", " ");
    const tags = ["AI-Агент", `⏰ ${isoDateStr}`];
    const summaryText = `Автоматически создано ИИ-агентом по запросу: «${params.prompt.slice(
      0,
      120
    )}»`;
    const fullNoteContent = `${params.aiReply}\n\n---\n📱 Напоминание на телефон активно на дату: ${isoDateStr}`;

    const [insertedNote] = await db
      .insert(notes)
      .values({
        userId: params.userId,
        title: cleanTitle,
        content: fullNoteContent,
        summary: summaryText,
        tags: JSON.stringify(tags),
        isFavorite: true,
      })
      .returning();

    await Promise.all([
      db.insert(calendarEvents).values({
        userId: params.userId,
        title: `📱 Напоминание: ${cleanTitle}`,
        description: params.prompt,
        startTime: reminderDate,
        endTime: new Date(reminderDate.getTime() + 60 * 60 * 1000),
        allDay: false,
        reminderMinutes: 15,
        color: "#10b981",
      }),
      db.insert(notifications).values({
        userId: params.userId,
        title: `📱 Напоминание поставлено: ${cleanTitle}`,
        message: `Уведомление на телефон сработает ${isoDateStr}`,
        type: "info",
        link: "/notes",
      }),
    ]);

    executed.push({
      type: "note",
      title: `Создана заметка: «${cleanTitle}»`,
      details: `Сохранено в «Умные заметки» + включено напоминание на телефон (${isoDateStr})`,
      link: "/notes",
      createdNote: {
        id: insertedNote.id,
        folderId: null,
        title: cleanTitle,
        content: fullNoteContent,
        summary: summaryText,
        tags,
        isFavorite: true,
        updatedAt: new Date().toISOString(),
      },
    });
  }

  // 2. Detect Project creation intent
  const wantsProject =
    lower.includes("создай проект") ||
    lower.includes("открой проект") ||
    lower.includes("новый проект") ||
    lower.includes("create project") ||
    lower.includes("loyiha");

  if (wantsProject) {
    const projName =
      params.prompt
        .replace(/^(создай проект:?|открой проект:?|новый проект:?|create project:?)\s*/i, "")
        .slice(0, 80)
        .trim() || "Новый AI-Проект";

    const [createdProj] = await db
      .insert(projects)
      .values({
        userId: params.userId,
        name: projName,
        description: `Проект автоматически развёрнут ИИ-агентом NEXORA. Описание: ${params.prompt}`,
        status: "active",
        priority: "high",
        color: "#8b5cf6",
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      })
      .returning();

    await db.insert(tasks).values([
      {
        userId: params.userId,
        projectId: createdProj.id,
        title: `Этап 1: Подготовка и аналитика (${projName})`,
        description: "Сформировано ИИ-агентом автоматически",
        status: "in_progress",
        priority: "high",
        position: 0,
      },
      {
        userId: params.userId,
        projectId: createdProj.id,
        title: `Этап 2: Реализация и запуск (${projName})`,
        description: "Контроль выполнения ключевых показателей",
        status: "todo",
        priority: "urgent",
        position: 1,
      },
    ]);

    executed.push({
      type: "project",
      title: `Создан проект: «${projName}»`,
      details: "Проект и 2 стартовые задачи добавлены на Канбан-доску",
      link: "/projects",
      createdProject: {
        id: createdProj.id,
        name: createdProj.name,
        description: createdProj.description,
        status: createdProj.status,
        priority: createdProj.priority,
        color: createdProj.color,
      },
    });
  }

  // 3. Detect Task creation intent
  const wantsTask =
    lower.includes("создай задачу") ||
    lower.includes("добавь задачу") ||
    lower.includes("поставь задачу") ||
    lower.includes("create task") ||
    lower.includes("vazifa");

  if (wantsTask) {
    const taskTitle =
      params.prompt
        .replace(/^(создай задачу:?|добавь задачу:?|поставь задачу:?|create task:?)\s*/i, "")
        .slice(0, 100)
        .trim() || "Задача от ИИ-агента";

    await db.insert(tasks).values({
      userId: params.userId,
      title: taskTitle,
      description: params.aiReply.slice(0, 500),
      status: "todo",
      priority: "high",
      position: 0,
      dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    executed.push({
      type: "task",
      title: `Добавлена задача в Канбан: «${taskTitle}»`,
      details: "Статус: К выполнению • Приоритет: Высокий",
      link: "/projects",
    });
  }

  return executed;
}

export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const parsed = aiMessageInputSchema.parse(body);

    await ensureDbInitialized();

    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const targetConvId =
      parsed.conversationId && uuidRegex.test(parsed.conversationId)
        ? parsed.conversationId
        : deriveDeterministicUuid(`conv:${user.id}:default`);

    // Ensure conversation exists in this serverless container's DB (never throw 404!)
    let [conv] = await db
      .select()
      .from(conversations)
      .where(eq(conversations.id, targetConvId))
      .limit(1);

    if (!conv) {
      const [insertedConv] = await db
        .insert(conversations)
        .values({
          id: targetConvId,
          userId: user.id,
          title: parsed.content.slice(0, 48) || "Диалог NEXORA AI",
          model: parsed.selectedModel || "gpt-5.4-omni",
        })
        .onConflictDoNothing()
        .returning();

      conv = insertedConv || {
        id: targetConvId,
        userId: user.id,
        projectId: null,
        title: parsed.content.slice(0, 48) || "Диалог NEXORA AI",
        model: parsed.selectedModel || "gpt-5.4-omni",
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    }

    // Run DB operations in parallel
    const [[userMsg], dbHistory, userProjects, userTasks] = await Promise.all([
      db
        .insert(messages)
        .values({
          conversationId: conv.id,
          userId: user.id,
          role: "user",
          content: parsed.content,
          attachmentName: parsed.attachmentName || null,
          attachmentContent: parsed.attachmentContent || null,
        })
        .returning(),
      db
        .select()
        .from(messages)
        .where(
          and(
            eq(messages.conversationId, conv.id),
            eq(messages.userId, user.id)
          )
        )
        .orderBy(asc(messages.createdAt)),
      db
        .select({ name: projects.name, status: projects.status })
        .from(projects)
        .where(eq(projects.userId, user.id)),
      db
        .select({
          title: tasks.title,
          status: tasks.status,
          priority: tasks.priority,
        })
        .from(tasks)
        .where(eq(tasks.userId, user.id)),
    ]);

    // Combine clientHistory (if provided by browser) with newly sent user message so context is never lost
    const historyForAi =
      parsed.clientHistory && parsed.clientHistory.length > 0
        ? [
            ...parsed.clientHistory,
            { role: "user" as const, content: parsed.content },
          ]
        : [...dbHistory, userMsg].map((m) => ({
            role: m.role as "user" | "assistant" | "system",
            content: m.content,
          }));

    const userContext = `Проекты (${userProjects.length}): ${userProjects
      .map((p) => `${p.name} [${p.status}]`)
      .join(", ")}. Задачи (${userTasks.length}): ${userTasks
      .slice(0, 10)
      .map((t) => `${t.title} (${t.status})`)
      .join("; ")}.`;

    const fileStats =
      parsed.attachmentContent && parsed.attachmentName
        ? analyzeAttachedFileStats(
            parsed.attachmentName,
            parsed.attachmentContent
          )
        : null;

    const aiAdapter = getAIProvider();
    const aiResult = await aiAdapter.complete({
      messages: historyForAi,
      mode: parsed.mode,
      lang: parsed.lang,
      selectedModel: parsed.selectedModel,
      attachmentName: parsed.attachmentName,
      attachmentContent: parsed.attachmentContent,
      userContext,
      fileStats,
    });

    // Execute autonomous site actions if requested by user
    let executedActions: ExecutedAgentAction[] = [];
    if (parsed.autoActions !== false) {
      executedActions = await executeAutonomousWorkspaceActions({
        userId: user.id,
        prompt: parsed.content,
        aiReply: aiResult.reply,
        attachmentName: parsed.attachmentName,
        attachmentContent: parsed.attachmentContent,
      });
    }

    let finalAssistantContent = aiResult.reply;
    if (executedActions.length > 0) {
      const actionsBlock = executedActions
        .map(
          (a) =>
            `✅ **[Авто-действие ИИ выполнено]** ${a.title} — *${a.details}*`
        )
        .join("\n");
      finalAssistantContent = `${actionsBlock}\n\n---\n\n${aiResult.reply}`;
    }

    const [[assistantMsg]] = await Promise.all([
      db
        .insert(messages)
        .values({
          conversationId: conv.id,
          userId: user.id,
          role: "assistant",
          content: finalAssistantContent,
        })
        .returning(),
      db
        .update(conversations)
        .set({
          updatedAt: new Date(),
          model: parsed.selectedModel || "gpt-5.4-omni",
        })
        .where(eq(conversations.id, conv.id)),
    ]);

    return NextResponse.json({
      configured: true,
      provider: aiResult.provider,
      model: aiResult.model,
      conversationId: conv.id,
      userMessage: userMsg,
      assistantMessage: assistantMsg,
      fileStats: aiResult.fileStats || fileStats,
      generatedImages: aiResult.generatedImages || [],
      executedActions,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
