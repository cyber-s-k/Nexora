import bcrypt from "bcryptjs";
import crypto from "crypto";
import { cookies } from "next/headers";
import { db, ensureDbInitialized } from "@/db";
import {
  users,
  profiles,
  projects,
  tasks,
  notes,
  folders,
  calendarEvents,
  conversations,
  messages,
  notifications,
} from "@/db/schema";
import { eq } from "drizzle-orm";
import {
  SESSION_COOKIE_NAME,
  SESSION_DURATION_SECONDS,
  SessionPayload,
  signSessionToken,
  verifySessionToken,
} from "./session";

export {
  SESSION_COOKIE_NAME,
  SESSION_DURATION_SECONDS,
  type SessionPayload,
  signSessionToken,
  verifySessionToken,
};

export function deriveDeterministicUuid(seed: string): string {
  const clean = seed.trim().toLowerCase();
  const hex = crypto
    .createHash("sha256")
    .update(`nexora-deterministic-v3:${clean}`)
    .digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(
    13,
    16
  )}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

export function deriveDeterministicUserId(email: string): string {
  return deriveDeterministicUuid(`user:${email.trim().toLowerCase()}`);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateResetToken(): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  return { rawToken, tokenHash };
}

export function hashResetToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export async function setSessionCookie(payload: SessionPayload): Promise<void> {
  const token = await signSessionToken(payload);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function seedUserWorkspaceIfEmpty(params: {
  userId: string;
  email: string;
  name: string;
  passwordHash?: string;
}) {
  await ensureDbInitialized();
  const cleanEmail = params.email.trim().toLowerCase();
  const [existingByEmail] = await db
    .select()
    .from(users)
    .where(eq(users.email, cleanEmail))
    .limit(1);

  let targetUser = existingByEmail;

  if (!targetUser) {
    const fallbackHash =
      params.passwordHash || (await hashPassword("nexora-auto-session"));
    const [inserted] = await db
      .insert(users)
      .values({
        id: params.userId,
        email: cleanEmail,
        name: params.name || cleanEmail.split("@")[0] || "NEXORA User",
        passwordHash: fallbackHash,
      })
      .onConflictDoNothing()
      .returning();

    if (inserted) {
      targetUser = inserted;
    } else {
      const [foundById] = await db
        .select()
        .from(users)
        .where(eq(users.id, params.userId))
        .limit(1);
      targetUser = foundById;
    }
  }

  if (!targetUser) return null;

  let [profile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.userId, targetUser.id))
    .limit(1);

  if (!profile) {
    const [createdProfile] = await db
      .insert(profiles)
      .values({
        id: deriveDeterministicUuid(`profile:${targetUser.id}`),
        userId: targetUser.id,
        jobTitle: "Founder & Product Architect",
        company: "NEXORA Workspace",
        bio: "Строю технологические продукты нового поколения в NEXORA.",
        language: "ru",
        theme: "dark",
      })
      .onConflictDoNothing()
      .returning();
    profile = createdProfile;
  }

  const defaultConvId = deriveDeterministicUuid(`conv:${targetUser.id}:default`);
  const existingConvs = await db
    .select({ id: conversations.id })
    .from(conversations)
    .where(eq(conversations.userId, targetUser.id))
    .limit(1);

  if (existingConvs.length === 0) {
    const now = new Date();
    const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const welcomeProjId = deriveDeterministicUuid(`proj:${targetUser.id}:welcome`);
    const [welcomeProject] = await db
      .insert(projects)
      .values({
        id: welcomeProjId,
        userId: targetUser.id,
        name: "Запуск платформы NEXORA 2.0",
        description:
          "Комплексная разработка AI-ассистента, системы управления проектами и аналитического ядра.",
        status: "active",
        priority: "high",
        color: "#7c3aed",
        dueDate: nextWeek,
      })
      .onConflictDoNothing()
      .returning();

    const pId = welcomeProject?.id || welcomeProjId;

    await db
      .insert(tasks)
      .values([
        {
          id: deriveDeterministicUuid(`task:${targetUser.id}:1`),
          userId: targetUser.id,
          projectId: pId,
          title: "Спроектировать архитектуру базы данных PostgreSQL",
          description:
            "Настроить таблицы, индексы и строгую изоляцию данных пользователей.",
          status: "done",
          priority: "high",
          position: 0,
          completedAt: now,
          dueDate: now,
        },
        {
          id: deriveDeterministicUuid(`task:${targetUser.id}:2`),
          userId: targetUser.id,
          projectId: pId,
          title: "Протестировать Kanban-доску и AI-ассистента",
          description:
            "Проверить перетаскивание задач между статусами, голосовой ввод и генерацию изображений.",
          status: "in_progress",
          priority: "urgent",
          position: 1,
          dueDate: tomorrow,
        },
      ])
      .onConflictDoNothing();

    const notesFolderId = deriveDeterministicUuid(`folder:${targetUser.id}:notes`);
    await db
      .insert(folders)
      .values({
        id: notesFolderId,
        userId: targetUser.id,
        name: "Стратегия и архитектура",
        kind: "notes",
        color: "#8b5cf6",
      })
      .onConflictDoNothing();

    await db
      .insert(notes)
      .values({
        id: deriveDeterministicUuid(`note:${targetUser.id}:welcome`),
        userId: targetUser.id,
        folderId: notesFolderId,
        projectId: pId,
        title: "Архитектурный манифест NEXORA",
        content:
          "NEXORA объединяет мультимодельный ИИ (ChatGPT 5.4, Claude Opus 5.5, Gemini 3.6), голосовое управление, генерацию фото, авто-статистику файлов и умные напоминания на телефон.",
        summary:
          "Единая рабочая платформа с мультимодельным ИИ, голосовым управлением и напоминаниями на телефон.",
        tags: JSON.stringify(["Архитектура", "AI", "Стратегия"]),
        isFavorite: true,
      })
      .onConflictDoNothing();

    await db
      .insert(conversations)
      .values({
        id: defaultConvId,
        userId: targetUser.id,
        projectId: pId,
        title: "Основной диалог NEXORA AI",
        model: "gpt-5.4-omni",
      })
      .onConflictDoNothing();

    await db
      .insert(messages)
      .values({
        id: deriveDeterministicUuid(`msg:${targetUser.id}:welcome`),
        conversationId: defaultConvId,
        userId: targetUser.id,
        role: "assistant",
        content:
          "Приветствую в **NEXORA AI Studio**! Вы можете выбрать любую модель (**ChatGPT 5.4**, **Claude Opus 5.5**, **Gemini 3.6**), включить голосовой ввод, попросить меня сгенерировать картинку, проанализировать файл со статистикой или автоматически создать заметку, проект и задачу. Чем займёмся?",
      })
      .onConflictDoNothing();

    await db
      .insert(notifications)
      .values({
        id: deriveDeterministicUuid(`notif:${targetUser.id}:welcome`),
        userId: targetUser.id,
        title: "Добро пожаловать в NEXORA!",
        message: "Ваше рабочее пространство инициализировано и готово к работе.",
        type: "success",
        link: "/dashboard",
      })
      .onConflictDoNothing();
  }

  return {
    id: targetUser.id,
    email: targetUser.email,
    name: targetUser.name,
    createdAt: targetUser.createdAt,
    profile: profile || null,
  };
}

export async function getSessionUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await verifySessionToken(token);
  if (!session) return null;

  await ensureDbInitialized();
  const [user] = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.id, session.userId))
    .limit(1);

  if (!user) {
    return await seedUserWorkspaceIfEmpty({
      userId: session.userId,
      email: session.email,
      name: session.name,
    });
  }

  const [profile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.userId, user.id))
    .limit(1);

  return {
    ...user,
    profile: profile || null,
  };
}

export async function requireAuth() {
  const user = await getSessionUser();
  if (!user) {
    throw new UnauthorizedError("Требуется авторизация");
  }
  return user;
}

export class UnauthorizedError extends Error {
  constructor(message = "Unauthorized") {
    super(message);
    this.name = "UnauthorizedError";
  }
}
