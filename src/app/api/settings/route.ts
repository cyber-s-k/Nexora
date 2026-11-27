import { NextResponse } from "next/server";
import { db, ensureDbInitialized } from "@/db";
import { users, profiles } from "@/db/schema";
import { profileUpdateSchema, passwordChangeSchema } from "@/lib/validations";
import {
  requireAuth,
  verifyPassword,
  hashPassword,
  setSessionCookie,
  clearSessionCookie,
} from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { eq } from "drizzle-orm";

export async function GET() {
  try {
    const user = await requireAuth();
    return NextResponse.json({ user });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const parsed = profileUpdateSchema.parse(body);

    await ensureDbInitialized();

    if (parsed.name) {
      await db
        .update(users)
        .set({ name: parsed.name, updatedAt: new Date() })
        .where(eq(users.id, user.id));

      await setSessionCookie({
        userId: user.id,
        email: user.email,
        name: parsed.name,
      });
    }

    const profileUpdates: Record<string, unknown> = {
      updatedAt: new Date(),
    };
    if (parsed.bio !== undefined) profileUpdates.bio = parsed.bio;
    if (parsed.jobTitle !== undefined) profileUpdates.jobTitle = parsed.jobTitle;
    if (parsed.company !== undefined) profileUpdates.company = parsed.company;
    if (parsed.language !== undefined) profileUpdates.language = parsed.language;
    if (parsed.theme !== undefined) profileUpdates.theme = parsed.theme;
    if (parsed.emailNotifications !== undefined)
      profileUpdates.emailNotifications = parsed.emailNotifications;
    if (parsed.pushNotifications !== undefined)
      profileUpdates.pushNotifications = parsed.pushNotifications;
    if (parsed.taskReminders !== undefined)
      profileUpdates.taskReminders = parsed.taskReminders;

    const existingProfile = await db
      .select()
      .from(profiles)
      .where(eq(profiles.userId, user.id))
      .limit(1);

    let updatedProfile;
    if (existingProfile.length === 0) {
      [updatedProfile] = await db
        .insert(profiles)
        .values({
          userId: user.id,
          bio: parsed.bio || "",
          jobTitle: parsed.jobTitle || "",
          company: parsed.company || "",
          language: parsed.language || "ru",
          theme: parsed.theme || "dark",
        })
        .returning();
    } else {
      [updatedProfile] = await db
        .update(profiles)
        .set(profileUpdates)
        .where(eq(profiles.userId, user.id))
        .returning();
    }

    return NextResponse.json({
      user: {
        ...user,
        name: parsed.name || user.name,
        profile: updatedProfile,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(req: Request) {
  try {
    const sessionUser = await requireAuth();
    const body = await req.json();
    const parsed = passwordChangeSchema.parse(body);

    await ensureDbInitialized();

    const [dbUser] = await db
      .select()
      .from(users)
      .where(eq(users.id, sessionUser.id))
      .limit(1);

    if (!dbUser) {
      return NextResponse.json(
        { error: "Пользователь не найден" },
        { status: 404 }
      );
    }

    const isCurrentValid = await verifyPassword(
      parsed.currentPassword,
      dbUser.passwordHash
    );
    if (!isCurrentValid) {
      return NextResponse.json(
        { error: "Текущий пароль указан неверно" },
        { status: 400 }
      );
    }

    const newHash = await hashPassword(parsed.newPassword);
    await db
      .update(users)
      .set({ passwordHash: newHash, updatedAt: new Date() })
      .where(eq(users.id, sessionUser.id));

    return NextResponse.json({
      ok: true,
      message: "Пароль успешно изменён",
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE() {
  try {
    const user = await requireAuth();
    await ensureDbInitialized();

    await db.delete(users).where(eq(users.id, user.id));
    await clearSessionCookie();

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
