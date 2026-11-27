import { z } from "zod";

// AUTHENTICATION SCHEMAS
export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Имя должно содержать минимум 2 символа")
    .max(80, "Имя слишком длинное"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Введите корректный адрес электронной почты"),
  password: z
    .string()
    .min(8, "Пароль должен содержать минимум 8 символов")
    .max(100, "Пароль слишком длинный"),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Введите корректный адрес электронной почты"),
  password: z.string().min(1, "Введите пароль"),
});

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Введите корректный адрес электронной почты"),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(16, "Недействительный токен восстановления"),
  password: z
    .string()
    .min(8, "Новый пароль должен содержать минимум 8 символов")
    .max(100, "Пароль слишком длинный"),
});

// PROJECT SCHEMAS
export const projectSchema = z.object({
  name: z.string().trim().min(1, "Введите название проекта").max(120),
  description: z.string().trim().max(2000).optional().default(""),
  status: z.enum(["planning", "active", "on_hold", "completed"]).default("active"),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#7c3aed"),
  dueDate: z.string().nullable().optional(),
});

export const projectUpdateSchema = projectSchema.partial();

// TASK SCHEMAS
export const taskSchema = z.object({
  projectId: z.string().uuid().nullable().optional(),
  title: z.string().trim().min(1, "Введите название задачи").max(200),
  description: z.string().trim().max(4000).optional().default(""),
  status: z.enum(["todo", "in_progress", "review", "done"]).default("todo"),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  dueDate: z.string().nullable().optional(),
  position: z.number().int().optional().default(0),
});

export const taskUpdateSchema = taskSchema.partial();

// NOTE SCHEMAS
export const noteSchema = z.object({
  title: z.string().trim().min(1, "Введите заголовок заметки").max(200),
  content: z.string().max(100000).optional().default(""),
  summary: z.string().max(5000).optional().default(""),
  folderId: z.string().uuid().nullable().optional(),
  projectId: z.string().uuid().nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(40)).optional().default([]),
  isFavorite: z.boolean().optional().default(false),
  reminderAt: z.string().nullable().optional(),
  phoneNumber: z.string().max(60).nullable().optional(),
});

export const noteUpdateSchema = noteSchema.partial();

// FOLDER SCHEMAS
export const folderSchema = z.object({
  name: z.string().trim().min(1, "Введите название папки").max(100),
  kind: z.enum(["notes", "files"]).default("files"),
  parentId: z.string().uuid().nullable().optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#6366f1"),
});

// CALENDAR EVENT SCHEMAS
export const calendarEventSchema = z.object({
  title: z.string().trim().min(1, "Введите название события").max(200),
  description: z.string().trim().max(2000).optional().default(""),
  startTime: z.string().min(1, "Укажите время начала"),
  endTime: z.string().min(1, "Укажите время окончания"),
  allDay: z.boolean().optional().default(false),
  reminderMinutes: z.number().int().min(0).max(10080).nullable().optional().default(30),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#8b5cf6"),
  taskId: z.string().uuid().nullable().optional(),
  projectId: z.string().uuid().nullable().optional(),
});

export const calendarEventUpdateSchema = calendarEventSchema.partial();

// AI CONVERSATION & MESSAGE SCHEMAS
export const conversationSchema = z.object({
  title: z.string().trim().min(1, "Введите название диалога").max(160),
  projectId: z.string().uuid().nullable().optional(),
});

export const aiMessageInputSchema = z.object({
  conversationId: z.string().optional(),
  content: z.string().trim().min(1, "Введите сообщение").max(30000),
  attachmentName: z.string().max(255).nullable().optional(),
  attachmentContent: z.string().max(100000).nullable().optional(),
  mode: z
    .enum(["chat", "generate", "summarize", "project_assist", "image"])
    .optional()
    .default("chat"),
  lang: z.enum(["ru", "en", "uz"]).optional().default("ru"),
  selectedModel: z.string().max(80).optional().default("gpt-5.4-omni"),
  autoActions: z.boolean().optional().default(true),
  clientHistory: z
    .array(
      z.object({
        role: z.enum(["user", "assistant", "system"]),
        content: z.string(),
      })
    )
    .optional(),
});

// FILE UPDATE SCHEMA
export const fileUpdateSchema = z.object({
  name: z.string().trim().min(1).max(255).optional(),
  folderId: z.string().uuid().nullable().optional(),
  projectId: z.string().uuid().nullable().optional(),
});

// PROFILE & SETTINGS SCHEMAS
export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  bio: z.string().max(500).optional(),
  jobTitle: z.string().max(100).optional(),
  company: z.string().max(100).optional(),
  language: z.enum(["ru", "en", "uz"]).optional(),
  theme: z.enum(["dark", "light"]).optional(),
  emailNotifications: z.boolean().optional(),
  pushNotifications: z.boolean().optional(),
  taskReminders: z.boolean().optional(),
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, "Введите текущий пароль"),
  newPassword: z
    .string()
    .min(8, "Новый пароль должен содержать минимум 8 символов")
    .max(100),
});
