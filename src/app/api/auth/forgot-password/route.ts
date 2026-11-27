import { NextResponse } from "next/server";
import { db, ensureDbInitialized } from "@/db";
import { users, passwordResetTokens } from "@/db/schema";
import { forgotPasswordSchema } from "@/lib/validations";
import { generateResetToken } from "@/lib/auth";
import { sendPasswordResetEmail } from "@/lib/email";
import { handleApiError } from "@/lib/api-error";
import { eq } from "drizzle-orm";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = forgotPasswordSchema.parse(body);

    await ensureDbInitialized();

    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, parsed.email))
      .limit(1);

    // Always respond with 200 to prevent email enumeration, but generate token if user exists
    if (!user) {
      return NextResponse.json({
        ok: true,
        message:
          "Если аккаунт с таким email существует, инструкция по сбросу пароля отправлена.",
      });
    }

    const { rawToken, tokenHash } = generateResetToken();
    const expiresInMinutes = 30;
    const expiresAt = new Date(Date.now() + expiresInMinutes * 60 * 1000);

    await db.insert(passwordResetTokens).values({
      userId: user.id,
      tokenHash,
      expiresAt,
    });

    const origin =
      req.headers.get("origin") ||
      process.env.NEXT_PUBLIC_APP_URL ||
      "http://localhost:3000";
    const resetUrl = `${origin}/reset-password?token=${rawToken}`;

    const delivery = await sendPasswordResetEmail({
      to: user.email,
      userName: user.name,
      resetUrl,
      expiresInMinutes,
    });

    return NextResponse.json({
      ok: true,
      provider: delivery.provider,
      message:
        delivery.provider === "console"
          ? "Одноразовая ссылка для восстановления пароля выведена в серверную консоль."
          : "Письмо со ссылкой для восстановления отправлено на вашу почту.",
      // In local development / test mode, also expose devResetUrl ONLY when EMAIL_PROVIDER=console and NODE_ENV !== 'production'
      ...(process.env.NODE_ENV !== "production" && delivery.provider === "console"
        ? { devResetUrl: resetUrl }
        : {}),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
