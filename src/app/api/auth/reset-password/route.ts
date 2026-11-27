import { NextResponse } from "next/server";
import { db, ensureDbInitialized } from "@/db";
import { users, passwordResetTokens } from "@/db/schema";
import { resetPasswordSchema } from "@/lib/validations";
import { hashResetToken, hashPassword } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { eq, and, isNull } from "drizzle-orm";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = resetPasswordSchema.parse(body);

    await ensureDbInitialized();

    const tokenHash = hashResetToken(parsed.token);

    const [record] = await db
      .select()
      .from(passwordResetTokens)
      .where(
        and(
          eq(passwordResetTokens.tokenHash, tokenHash),
          isNull(passwordResetTokens.usedAt)
        )
      )
      .limit(1);

    if (!record) {
      return NextResponse.json(
        { error: "Токен восстановления недействителен или уже был использован" },
        { status: 400 }
      );
    }

    if (new Date(record.expiresAt).getTime() < Date.now()) {
      return NextResponse.json(
        { error: "Срок действия ссылки для восстановления истёк" },
        { status: 400 }
      );
    }

    const newPasswordHash = await hashPassword(parsed.password);

    // Mark token as used (one-time use enforcement)
    await db
      .update(passwordResetTokens)
      .set({ usedAt: new Date() })
      .where(eq(passwordResetTokens.id, record.id));

    await db
      .update(users)
      .set({ passwordHash: newPasswordHash, updatedAt: new Date() })
      .where(eq(users.id, record.userId));

    return NextResponse.json({
      ok: true,
      message: "Пароль успешно обновлён. Теперь вы можете войти в аккаунт.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
