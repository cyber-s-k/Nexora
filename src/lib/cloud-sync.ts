export interface SyncNotePayload {
  id: string;
  folderId: string | null;
  title: string;
  content: string;
  summary: string | null;
  tags: string[];
  isFavorite: boolean;
  updatedAt: string;
}

export interface SyncReminderPayload {
  noteId: string;
  title: string;
  content: string;
  reminderAt: string;
  phoneNumber?: string;
  fired?: boolean;
  instantTest?: boolean;
}

export interface CloudSyncPacket {
  kind: "NOTE_UPSERT" | "NOTE_DELETE" | "REMINDER_SET" | "INSTANT_RING";
  ts: number;
  note?: SyncNotePayload;
  noteId?: string;
  reminder?: SyncReminderPayload;
}

export function getAccountSyncTopic(emailOrId: string): string {
  const clean = emailOrId.trim().toLowerCase();
  let hash = 5381;
  for (let i = 0; i < clean.length; i++) {
    hash = (hash * 33) ^ clean.charCodeAt(i);
  }
  const hex = (hash >>> 0).toString(16);
  const safeChars = clean.replace(/[^a-z0-9]/g, "").slice(0, 14);
  return `nexora_sync_v4_${safeChars}_${hex}`;
}

export function getPhonePushTopic(phoneNumber: string): string {
  const digits = phoneNumber.replace(/[^\d]/g, "");
  return `nexora_sms_${digits || "default"}`;
}

export async function publishAccountSyncEvent(
  emailOrId: string,
  packet: CloudSyncPacket
): Promise<boolean> {
  try {
    const topic = getAccountSyncTopic(emailOrId);
    const res = await fetch(`https://ntfy.sh/${topic}`, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
        Title:
          packet.kind === "INSTANT_RING" || packet.kind === "REMINDER_SET"
            ? `NEXORA: ${packet.reminder?.title || "Напоминание"}`
            : "NEXORA Cloud Sync",
      },
      body: JSON.stringify(packet),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchAccountSyncHistory(
  emailOrId: string
): Promise<CloudSyncPacket[]> {
  try {
    const topic = getAccountSyncTopic(emailOrId);
    const res = await fetch(
      `https://ntfy.sh/${topic}/json?poll=1&since=48h`,
      { cache: "no-store" }
    );
    if (!res.ok) return [];
    const text = await res.text();
    const lines = text.split(/\r?\n/).filter(Boolean);
    const packets: CloudSyncPacket[] = [];
    for (const line of lines) {
      try {
        const envelope = JSON.parse(line);
        if (envelope.event === "message" && typeof envelope.message === "string") {
          const parsed = JSON.parse(envelope.message);
          if (parsed && parsed.kind) {
            packets.push(parsed as CloudSyncPacket);
          }
        }
      } catch {
        // skip non-json lines
      }
    }
    return packets;
  } catch {
    return [];
  }
}
