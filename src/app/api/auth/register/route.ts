import { NextResponse } from "next/server";
import { db, ensureDbInitialized } from "@/db";
import { users } from "@/db/schema";
import { registerSchema } from "@/lib/validations";
import {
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
    const parsed = registerSchema.parse(body);
    const cleanEmail = parsed.email.trim().toLowerCase();

    await ensureDbInitialized();

    const passwordHash = await hashPassword(parsed.password);
    const deterministicId = deriveDeterministicUserId(cleanEmail);

    const [existing] = await db
      .select()
      .from(users)
      .where(eq(users.email, cleanEmail))
      .limit(1);

    if (existing) {
      await db
        .update(users)
        .set({
          name: parsed.name,
          passwordHash,
          updatedAt: new Date(),
        })
        .where(eq(users.id, existing.id));
    }

    const seeded = await seedUserWorkspaceIfEmpty({
      userId: existing?.id || deterministicId,
      email: cleanEmail,
      name: parsed.name,
      passwordHash,
    });

    if (!seeded) {
      return NextResponse.json(
        { error: "Ошибка при создании рабочего пространства" },
        { status: 500 }
      );
    }

    await setSessionCookie({
      userId: seeded.id,
      email: seeded.email,
      name: seeded.name,
    });

    return NextResponse.json(
      {
        user: {
          id: seeded.id,
          email: seeded.email,
          name: seeded.name,
          profile: seeded.profile,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
