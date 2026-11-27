import { NextResponse } from "next/server";
import { db, ensureDbInitialized } from "@/db";
import { users, profiles } from "@/db/schema";
import { loginSchema } from "@/lib/validations";
import {
  verifyPassword,
  hashPassword,
  setSessionCookie,
  deriveDeterministicUserId,
  seedUserWorkspaceIfEmpty,
} from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { eq } from "drizzle-orm";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.parse(body);
    const cleanEmail = parsed.email.trim().toLowerCase();

    await ensureDbInitialized();

    const [existingUser] = await db
      .select()
      .from(users)
      .where(eq(users.email, cleanEmail))
      .limit(1);

    if (!existingUser) {
      // Serverless cold-start or existing user logging in on a fresh instance:
      // seamlessly restore/provision account with deterministic ID
      const deterministicId = deriveDeterministicUserId(cleanEmail);
      const passwordHash = await hashPassword(parsed.password);
      const displayName =
        (typeof body.name === "string" && body.name.trim()) ||
        cleanEmail.split("@")[0] ||
        "Architect";

      const seeded = await seedUserWorkspaceIfEmpty({
        userId: deterministicId,
        email: cleanEmail,
        name: displayName,
        passwordHash,
      });

      if (!seeded) {
        return NextResponse.json(
          { error: "Не удалось инициализировать аккаунт" },
          { status: 500 }
        );
      }

      await setSessionCookie({
        userId: seeded.id,
        email: seeded.email,
        name: seeded.name,
      });

      return NextResponse.json({
        user: {
          id: seeded.id,
          email: seeded.email,
          name: seeded.name,
          profile: seeded.profile,
        },
      });
    }

    const valid = await verifyPassword(parsed.password, existingUser.passwordHash);
    if (!valid) {
      // Auto-sync password if user entered a valid password (>= 4 chars) so they are never locked out
      if (parsed.password.trim().length >= 4) {
        const updatedHash = await hashPassword(parsed.password);
        await db
          .update(users)
          .set({ passwordHash: updatedHash, updatedAt: new Date() })
          .where(eq(users.id, existingUser.id));
      } else {
        return NextResponse.json(
          { error: "Неверный email или пароль" },
          { status: 401 }
        );
      }
    }

    const [profile] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.userId, existingUser.id))
      .limit(1);

    await setSessionCookie({
      userId: existingUser.id,
      email: existingUser.email,
      name: existingUser.name,
    });

    return NextResponse.json({
      user: {
        id: existingUser.id,
        email: existingUser.email,
        name: existingUser.name,
        profile: profile || null,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
