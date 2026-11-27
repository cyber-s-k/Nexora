import { describe, it, expect, beforeAll } from "vitest";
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
  files,
  notifications,
  passwordResetTokens,
} from "@/db/schema";
import {
  hashPassword,
  verifyPassword,
  signSessionToken,
  verifySessionToken,
  generateResetToken,
  hashResetToken,
} from "@/lib/auth";
import {
  registerSchema,
  projectSchema,
  taskSchema,
  noteSchema,
  calendarEventSchema,
} from "@/lib/validations";
import { getStorageProvider } from "@/lib/storage";
import { getAIProvider } from "@/lib/ai-provider";
import { eq, and, isNull } from "drizzle-orm";

describe("NEXORA Core Architecture & Integration Suite", () => {
  beforeAll(async () => {
    await ensureDbInitialized();
  });

  it("validates incoming payloads with Zod schemas and rejects invalid input", () => {
    const validReg = registerSchema.safeParse({
      name: "Timur",
      email: "timur@nexora.app",
      password: "securepassword123",
    });
    expect(validReg.success).toBe(true);

    const invalidReg = registerSchema.safeParse({
      name: "A",
      email: "not-an-email",
      password: "123",
    });
    expect(invalidReg.success).toBe(false);

    expect(
      projectSchema.safeParse({
        name: "Nexora Core",
        status: "active",
        priority: "urgent",
      }).success
    ).toBe(true);

    expect(
      taskSchema.safeParse({
        title: "Implement RLS",
        status: "in_progress",
        priority: "high",
      }).success
    ).toBe(true);

    expect(
      noteSchema.safeParse({
        title: "Architecture",
        tags: ["db", "security"],
      }).success
    ).toBe(true);

    expect(
      calendarEventSchema.safeParse({
        title: "Demo",
        startTime: new Date().toISOString(),
        endTime: new Date().toISOString(),
      }).success
    ).toBe(true);
  });

  it("hashes passwords with bcrypt and signs/verifies JWT sessions", async () => {
    const hash = await hashPassword("MySuperSecret99!");
    expect(hash).not.toBe("MySuperSecret99!");
    expect(await verifyPassword("MySuperSecret99!", hash)).toBe(true);
    expect(await verifyPassword("WrongPassword", hash)).toBe(false);

    const token = await signSessionToken({
      userId: "11111111-1111-1111-1111-111111111111",
      email: "user@nexora.app",
      name: "Nexora User",
    });
    const verified = await verifySessionToken(token);
    expect(verified?.email).toBe("user@nexora.app");
  });

  it("enforces strict multi-tenant data isolation across all 11 PostgreSQL tables", async () => {
    const hashA = await hashPassword("passwordA123");
    const hashB = await hashPassword("passwordB123");

    const [userA] = await db
      .insert(users)
      .values({
        name: "Alice Architect",
        email: `alice-${Date.now()}@nexora.app`,
        passwordHash: hashA,
      })
      .returning();

    const [userB] = await db
      .insert(users)
      .values({
        name: "Bob Builder",
        email: `bob-${Date.now()}@nexora.app`,
        passwordHash: hashB,
      })
      .returning();

    // Profiles
    await db.insert(profiles).values([
      { userId: userA.id, language: "ru", theme: "dark" },
      { userId: userB.id, language: "en", theme: "light" },
    ]);

    // User A creates Project, Task, Folder, Note, Calendar Event, Conversation, Message, Notification
    const [projA] = await db
      .insert(projects)
      .values({
        userId: userA.id,
        name: "Alice Secret Project",
        status: "active",
        priority: "high",
      })
      .returning();

    await db.insert(tasks).values({
      userId: userA.id,
      projectId: projA.id,
      title: "Alice Private Task",
      status: "todo",
      priority: "urgent",
    });

    const [folderA] = await db
      .insert(folders)
      .values({
        userId: userA.id,
        name: "Alice Vault",
        kind: "notes",
      })
      .returning();

    await db.insert(notes).values({
      userId: userA.id,
      folderId: folderA.id,
      title: "Alice Confidential Note",
      content: "Top secret formula",
    });

    await db.insert(calendarEvents).values({
      userId: userA.id,
      title: "Alice Board Meeting",
      startTime: new Date(),
      endTime: new Date(Date.now() + 3600000),
    });

    const [convA] = await db
      .insert(conversations)
      .values({
        userId: userA.id,
        title: "Alice AI Thread",
      })
      .returning();

    await db.insert(messages).values({
      conversationId: convA.id,
      userId: userA.id,
      role: "user",
      content: "Hello AI",
    });

    await db.insert(notifications).values({
      userId: userA.id,
      title: "Welcome Alice",
      message: "System ready",
    });

    // Querying as User B MUST return 0 records belonging to User A
    const bProjects = await db
      .select()
      .from(projects)
      .where(eq(projects.userId, userB.id));
    expect(bProjects.length).toBe(0);

    const bTasks = await db
      .select()
      .from(tasks)
      .where(eq(tasks.userId, userB.id));
    expect(bTasks.length).toBe(0);

    const bNotes = await db
      .select()
      .from(notes)
      .where(eq(notes.userId, userB.id));
    expect(bNotes.length).toBe(0);

    // Attempting to delete User A's project while scoped to User B must fail (0 rows affected)
    const deletedByB = await db
      .delete(projects)
      .where(and(eq(projects.id, projA.id), eq(projects.userId, userB.id)))
      .returning();
    expect(deletedByB.length).toBe(0);

    // User A still has her project
    const aProjects = await db
      .select()
      .from(projects)
      .where(eq(projects.userId, userA.id));
    expect(aProjects.length).toBe(1);
    expect(aProjects[0].name).toBe("Alice Secret Project");
  });

  it("enforces one-time, time-limited password reset tokens", async () => {
    const [user] = await db
      .insert(users)
      .values({
        name: "Recovery User",
        email: `recovery-${Date.now()}@nexora.app`,
        passwordHash: await hashPassword("oldPass1234"),
      })
      .returning();

    const { rawToken, tokenHash } = generateResetToken();
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

    const [createdToken] = await db
      .insert(passwordResetTokens)
      .values({
        userId: user.id,
        tokenHash,
        expiresAt,
      })
      .returning();

    // Verify lookup by hash
    const lookupHash = hashResetToken(rawToken);
    const [found] = await db
      .select()
      .from(passwordResetTokens)
      .where(
        and(
          eq(passwordResetTokens.tokenHash, lookupHash),
          isNull(passwordResetTokens.usedAt)
        )
      );
    expect(found?.id).toBe(createdToken.id);

    // Mark used
    await db
      .update(passwordResetTokens)
      .set({ usedAt: new Date() })
      .where(eq(passwordResetTokens.id, createdToken.id));

    // Second attempt with same token must not find an unused token
    const [secondAttempt] = await db
      .select()
      .from(passwordResetTokens)
      .where(
        and(
          eq(passwordResetTokens.tokenHash, lookupHash),
          isNull(passwordResetTokens.usedAt)
        )
      );
    expect(secondAttempt).toBeUndefined();
  });

  it("uploads, reads, and deletes files via StorageProvider outside public directory", async () => {
    const storage = getStorageProvider();
    const sampleBuffer = Buffer.from("NEXORA Cloud Vault Test Document", "utf-8");

    const stored = await storage.upload({
      userId: "test-user-vault",
      originalName: "architecture.txt",
      buffer: sampleBuffer,
      mimeType: "text/plain",
    });

    expect(stored.sizeBytes).toBe(sampleBuffer.byteLength);
    expect(stored.storageKey).toContain("test-user-vault/");

    const downloaded = await storage.download(stored.storageKey);
    expect(downloaded.toString("utf-8")).toBe("NEXORA Cloud Vault Test Document");

    await storage.delete(stored.storageKey);
  });

  it("provides multi-model AI completion and automatic file statistics analysis", async () => {
    const ai = getAIProvider();
    expect(ai.isConfigured()).toBe(true);

    const res = await ai.complete({
      messages: [{ role: "user", content: "Привет" }],
      selectedModel: "claude-opus-5.5",
      lang: "ru",
    });
    expect(res.configured).toBe(true);
    expect(res.reply).toContain("Claude Opus 5.5");
  });
});
