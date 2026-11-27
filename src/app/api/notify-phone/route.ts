import { NextResponse } from "next/server";
import https from "https";
import { requireAuth } from "@/lib/auth";
import { db, ensureDbInitialized } from "@/db";
import { notifications, calendarEvents } from "@/db/schema";
import { getAccountSyncTopic, getPhonePushTopic } from "@/lib/cloud-sync";
import { handleApiError } from "@/lib/api-error";

function sendHttpsRequest(
  url: string,
  bodyStr: string,
  headers: Record<string, string> = {}
): Promise<{ ok: boolean; raw: string }> {
  return new Promise((resolve) => {
    try {
      const req = https.request(
        url,
        {
          method: "POST",
          family: 4,
          headers: {
            "Content-Length": String(Buffer.byteLength(bodyStr)),
            ...headers,
          },
          timeout: 8000,
        },
        (res) => {
          let raw = "";
          res.on("data", (c) => {
            raw += c;
          });
          res.on("end", () => {
            resolve({
              ok: Boolean(
                res.statusCode && res.statusCode >= 200 && res.statusCode < 300
              ),
              raw,
            });
          });
        }
      );
      req.on("error", () => resolve({ ok: false, raw: "" }));
      req.on("timeout", () => {
        req.destroy();
        resolve({ ok: false, raw: "" });
      });
      req.write(bodyStr);
      req.end();
    } catch {
      resolve({ ok: false, raw: "" });
    }
  });
}

export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    await ensureDbInitialized();

    const title = String(body.title || "Напоминание из NEXORA").trim();
    const content = String(body.content || "").trim();
    const noteId = String(body.noteId || crypto.randomUUID());
    const reminderAt = body.reminderAt
      ? String(body.reminderAt)
      : new Date().toISOString();
    const instantTest = Boolean(body.instantTest);
    const phoneOrChat = String(body.phoneNumber || "").trim();
    const telegramBotToken = String(
      body.telegramBotToken || process.env.TELEGRAM_BOT_TOKEN || ""
    ).trim();
    const telegramChatId = String(
      body.telegramChatId || process.env.TELEGRAM_CHAT_ID || ""
    ).trim();

    const targetDate = new Date(reminderAt);
    const validStart = Number.isNaN(targetDate.getTime())
      ? new Date()
      : targetDate;

    const formattedDate = validStart.toLocaleString("ru-RU", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    const alertText = `🔔 NEXORA (${formattedDate}): ${title}${
      content ? ` — ${content.slice(0, 180)}` : ""
    }`;

    const cleanDigits = phoneOrChat.replace(/[^\d+]/g, "");
    const e164Phone = cleanDigits.startsWith("+")
      ? cleanDigits
      : cleanDigits
      ? `+${cleanDigits}`
      : "";

    // 1. Cross-Device Account Sync (PC -> Phone & all devices logged into user.email)
    const accountTopic = getAccountSyncTopic(user.email);
    const syncPacket = JSON.stringify({
      kind: instantTest ? "INSTANT_RING" : "REMINDER_SET",
      ts: Date.now(),
      reminder: {
        noteId,
        title,
        content: content.slice(0, 240),
        reminderAt: validStart.toISOString(),
        phoneNumber: e164Phone,
        fired: false,
        instantTest,
      },
    });

    const crossDevicePromise = sendHttpsRequest(
      `https://ntfy.sh/${accountTopic}`,
      syncPacket,
      {
        "Content-Type": "text/plain;charset=utf-8",
      }
    );

    // 2. Direct Phone Push Channel (works with free ntfy mobile app even when browser is closed, supports scheduled future time!)
    const phoneTopic = getPhonePushTopic(e164Phone || user.email);
    const futureSec = Math.floor(validStart.getTime() / 1000);
    const nowSec = Math.floor(Date.now() / 1000);

    const pushHeaders: Record<string, string> = {
      "Content-Type": "text/plain;charset=utf-8",
      Title: "NEXORA Alerts",
      Priority: "urgent",
      Tags: "bell,iphone",
    };
    if (!instantTest && futureSec > nowSec + 20) {
      pushHeaders.Delay = String(futureSec);
    }

    const phonePushPromise = sendHttpsRequest(
      `https://ntfy.sh/${phoneTopic}`,
      alertText,
      pushHeaders
    );

    // 3. Carrier SMS Gateway attempt via Textbelt
    let smsGatewayDelivered = false;
    if (e164Phone.length >= 9) {
      const smsRes = await sendHttpsRequest(
        "https://textbelt.com/text",
        JSON.stringify({
          phone: e164Phone,
          message: alertText,
          key: process.env.TEXTBELT_API_KEY || "textbelt",
        }),
        { "Content-Type": "application/json" }
      );
      try {
        const parsedSms = JSON.parse(smsRes.raw);
        smsGatewayDelivered = Boolean(parsedSms.success);
      } catch {
        smsGatewayDelivered = false;
      }
    }

    // 4. Optional Telegram Bot delivery
    let telegramDelivered = false;
    if (telegramBotToken && telegramChatId) {
      const tgRes = await sendHttpsRequest(
        `https://api.telegram.org/bot${encodeURIComponent(
          telegramBotToken
        )}/sendMessage`,
        JSON.stringify({
          chat_id: telegramChatId,
          text: alertText,
        }),
        { "Content-Type": "application/json" }
      );
      telegramDelivered = tgRes.ok;
    }

    await Promise.all([
      crossDevicePromise,
      phonePushPromise,
      db.insert(notifications).values({
        userId: user.id,
        title: `📱 Напоминание на телефон: ${title}`,
        message: `Синхронизировано на все ваши устройства (${formattedDate})`,
        type: "info",
        link: "/notes",
      }),
      db.insert(calendarEvents).values({
        userId: user.id,
        title: `📱 ${title}`,
        description: `${content}\nТелефон: ${e164Phone || user.email}`,
        startTime: validStart,
        endTime: new Date(validStart.getTime() + 30 * 60 * 1000),
        allDay: false,
        reminderMinutes: 0,
        color: "#10b981",
      }),
    ]);

    const whatsappDigits = cleanDigits.replace(/^\+/, "");
    const whatsappUrl = whatsappDigits
      ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(alertText)}`
      : `https://wa.me/?text=${encodeURIComponent(alertText)}`;
    const smsUrl = e164Phone
      ? `sms:${e164Phone}?body=${encodeURIComponent(alertText)}`
      : `sms:?body=${encodeURIComponent(alertText)}`;

    return NextResponse.json({
      ok: true,
      scheduledFor: formattedDate,
      crossDeviceSynced: true,
      phoneTopic,
      smsGatewayDelivered,
      telegramDelivered,
      whatsappUrl,
      smsUrl,
      alertText,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
