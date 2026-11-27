export interface PasswordResetEmailParams {
  to: string;
  userName: string;
  resetUrl: string;
  expiresInMinutes: number;
}

export async function sendPasswordResetEmail(
  params: PasswordResetEmailParams
): Promise<{ provider: "console" | "resend"; delivered: boolean }> {
  const provider = (process.env.EMAIL_PROVIDER || "console").toLowerCase();

  if (provider === "resend" && process.env.RESEND_API_KEY) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM || "NEXORA <noreply@nexora.app>",
          to: [params.to],
          subject: "Восстановление пароля NEXORA",
          html: `
            <div style="font-family: sans-serif; background: #0b0d14; color: #f8fafc; padding: 32px; border-radius: 16px;">
              <h2 style="color: #a855f7;">NEXORA — Восстановление доступа</h2>
              <p>Здравствуйте, ${params.userName}!</p>
              <p>Вы запросили сброс пароля. Нажмите на кнопку ниже, чтобы задать новый пароль (ссылка одноразовая и действует ${params.expiresInMinutes} минут):</p>
              <p style="margin: 24px 0;">
                <a href="${params.resetUrl}" style="background: linear-gradient(135deg, #7c3aed, #2563eb); color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600;">
                  Сбросить пароль
                </a>
              </p>
              <p style="font-size: 12px; color: #94a3b8;">Или скопируйте ссылку: ${params.resetUrl}</p>
            </div>
          `,
        }),
      });
      if (res.ok) {
        return { provider: "resend", delivered: true };
      }
    } catch (err) {
      console.error("[NEXORA Email Error]:", err);
    }
  }

  // Development stage: print clearly formatted recovery link to server console
  console.log("\n==============================================================");
  console.log("🔐 [NEXORA PASSWORD RECOVERY — SERVER CONSOLE]");
  console.log(`👤 Пользователь: ${params.userName} <${params.to}>`);
  console.log(`⏳ Срок действия: ${params.expiresInMinutes} минут (одноразовый токен)`);
  console.log(`🔗 Ссылка для сброса пароля: ${params.resetUrl}`);
  console.log("==============================================================\n");

  return { provider: "console", delivered: true };
}
