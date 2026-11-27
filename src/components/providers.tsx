"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { ThemeProvider as NextThemesProvider, useTheme as useNextTheme } from "next-themes";
import { Language, getDictionary, translations } from "@/lib/i18n";
import {
  getAccountSyncTopic,
  fetchAccountSyncHistory,
  CloudSyncPacket,
  SyncReminderPayload,
} from "@/lib/cloud-sync";

export interface UserProfile {
  id?: string;
  bio: string | null;
  jobTitle: string | null;
  company: string | null;
  language: string;
  theme: string;
  emailNotifications: boolean;
  pushNotifications: boolean;
  taskReminders: boolean;
}

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  profile: UserProfile | null;
}

interface AppContextValue {
  user: SessionUser | null;
  setUser: React.Dispatch<React.SetStateAction<SessionUser | null>>;
  refreshUser: () => Promise<void>;
  lang: Language;
  setLang: (lang: Language) => void;
  themeMode: "dark" | "light";
  setThemeMode: (mode: "dark" | "light") => void;
  toggleThemeMode: () => void;
  t: typeof translations.ru;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function applyDomTheme(mode: "dark" | "light") {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (mode === "dark") {
    root.classList.add("dark");
    root.classList.remove("light");
    root.style.colorScheme = "dark";
  } else {
    root.classList.remove("dark");
    root.classList.add("light");
    root.style.colorScheme = "light";
  }
}

function triggerDeviceAlarmAndNotification(item: SyncReminderPayload) {
  try {
    if (typeof window === "undefined") return;

    // 1. Vibrate on mobile phones
    if ("vibrate" in navigator) {
      navigator.vibrate([400, 150, 400, 150, 700]);
    }

    // 2. Play melodic alarm chime
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.18);
      osc.frequency.setValueAtTime(1174.66, ctx.currentTime + 0.36);
      gain.gain.setValueAtTime(0.22, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.9);
    }

    // 3. Fire Native Phone / ServiceWorker Push Notification
    const title = `📱 NEXORA: ${item.title}`;
    const body = item.content || "Наступило время запланированной заметки!";

    if ("serviceWorker" in navigator && Notification.permission === "granted") {
      navigator.serviceWorker.ready
        .then((reg) => {
          reg.showNotification(title, {
            body,
            icon: "/favicon.ico",
            tag: `nexora-rem-${item.noteId}`,
          });
        })
        .catch(() => {
          new Notification(title, { body });
        });
    } else if ("Notification" in window && Notification.permission === "granted") {
      new Notification(title, { body });
    }
  } catch {
    // ignore
  }
}

function applyIncomingCloudPacket(
  packet: CloudSyncPacket,
  onTriggerAlert: (rem: SyncReminderPayload) => void
) {
  try {
    if (packet.kind === "NOTE_UPSERT" && packet.note) {
      const raw = localStorage.getItem("nexora_synced_notes_v3");
      const list = raw ? JSON.parse(raw) : [];
      const arr = Array.isArray(list) ? list : [];
      const filtered = arr.filter((n: { id?: string }) => n.id !== packet.note?.id);
      const updated = [packet.note, ...filtered];
      localStorage.setItem("nexora_synced_notes_v3", JSON.stringify(updated));
      window.dispatchEvent(new Event("nexora-cloud-sync"));
    } else if (packet.kind === "NOTE_DELETE" && packet.noteId) {
      const raw = localStorage.getItem("nexora_synced_notes_v3");
      const list = raw ? JSON.parse(raw) : [];
      if (Array.isArray(list)) {
        const filtered = list.filter((n: { id?: string }) => n.id !== packet.noteId);
        localStorage.setItem("nexora_synced_notes_v3", JSON.stringify(filtered));
        window.dispatchEvent(new Event("nexora-cloud-sync"));
      }
    } else if (packet.kind === "REMINDER_SET" && packet.reminder) {
      const raw = localStorage.getItem("nexora_scheduled_reminders");
      const list: SyncReminderPayload[] = raw ? JSON.parse(raw) : [];
      const arr = Array.isArray(list) ? list : [];
      const filtered = arr.filter((r) => r.noteId !== packet.reminder?.noteId);
      filtered.push({ ...packet.reminder, fired: false });
      localStorage.setItem("nexora_scheduled_reminders", JSON.stringify(filtered));
    } else if (packet.kind === "INSTANT_RING" && packet.reminder) {
      onTriggerAlert(packet.reminder);
      triggerDeviceAlarmAndNotification(packet.reminder);
    }
  } catch {
    // ignore
  }
}

function InnerProvider({
  children,
  initialUser,
}: {
  children: React.ReactNode;
  initialUser: SessionUser | null;
}) {
  const [user, setUser] = useState<SessionUser | null>(initialUser);
  const [lang, setLangState] = useState<Language>(
    (initialUser?.profile?.language as Language) || "ru"
  );
  const [themeMode, setThemeModeState] = useState<"dark" | "light">(
    initialUser?.profile?.theme === "light" ? "light" : "dark"
  );
  const [activeAlert, setActiveAlert] = useState<SyncReminderPayload | null>(
    null
  );
  const { setTheme: setNextTheme } = useNextTheme();

  // Register Service Worker & initialize theme/language
  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const savedLang = localStorage.getItem("nexora_lang") as Language | null;
    if (savedLang && ["ru", "en", "uz"].includes(savedLang)) {
      setLangState(savedLang);
    } else if (initialUser?.profile?.language) {
      setLangState(initialUser.profile.language as Language);
    }

    const savedTheme = localStorage.getItem("nexora_theme") as "dark" | "light" | null;
    const initialMode =
      savedTheme === "light" || savedTheme === "dark"
        ? savedTheme
        : initialUser?.profile?.theme === "light"
        ? "light"
        : "dark";

    setThemeModeState(initialMode);
    setNextTheme(initialMode);
    applyDomTheme(initialMode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Real-Time Cross-Device Cloud Sync (PC <-> Phone on the same account!)
  useEffect(() => {
    if (!user?.email) return;

    let es: EventSource | null = null;
    const accountEmail = user.email;

    // 1. Pull last 48h of cloud-synced notes & reminders from other devices
    fetchAccountSyncHistory(accountEmail).then((packets) => {
      for (const pkt of packets) {
        if (pkt.kind !== "INSTANT_RING") {
          applyIncomingCloudPacket(pkt, setActiveAlert);
        }
      }
    });

    // 2. Open live SSE stream so any note or reminder created on PC immediately arrives on Phone!
    try {
      const topic = getAccountSyncTopic(accountEmail);
      es = new EventSource(`https://ntfy.sh/${topic}/sse`);
      es.onmessage = (evt) => {
        try {
          const envelope = JSON.parse(evt.data);
          if (typeof envelope.message === "string") {
            const pkt = JSON.parse(envelope.message) as CloudSyncPacket;
            if (pkt && pkt.kind) {
              applyIncomingCloudPacket(pkt, setActiveAlert);
            }
          }
        } catch {
          // ignore
        }
      };
    } catch {
      // ignore
    }

    return () => {
      if (es) es.close();
    };
  }, [user?.email]);

  // Background Scheduled Note Reminder Watcher (checks every 10s on ALL synced devices)
  useEffect(() => {
    const checkReminders = () => {
      try {
        const raw = localStorage.getItem("nexora_scheduled_reminders");
        if (!raw) return;
        const list: SyncReminderPayload[] = JSON.parse(raw);
        if (!Array.isArray(list)) return;

        const nowMs = Date.now();
        let changed = false;

        for (const item of list) {
          if (!item.fired && item.reminderAt) {
            const targetMs = new Date(item.reminderAt).getTime();
            if (!Number.isNaN(targetMs) && targetMs <= nowMs) {
              item.fired = true;
              changed = true;
              setActiveAlert(item);
              triggerDeviceAlarmAndNotification(item);
            }
          }
        }

        if (changed) {
          localStorage.setItem(
            "nexora_scheduled_reminders",
            JSON.stringify(list)
          );
        }
      } catch {
        // ignore
      }
    };

    checkReminders();
    const timer = setInterval(checkReminders, 10000);
    return () => clearInterval(timer);
  }, []);

  const setLang = (newLang: Language) => {
    setLangState(newLang);
    localStorage.setItem("nexora_lang", newLang);
    if (user) {
      fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: newLang }),
      }).catch(() => {});
    }
  };

  const setThemeMode = (mode: "dark" | "light") => {
    setThemeModeState(mode);
    localStorage.setItem("nexora_theme", mode);
    setNextTheme(mode);
    applyDomTheme(mode);
    if (user) {
      fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme: mode }),
      }).catch(() => {});
    }
  };

  const toggleThemeMode = () => {
    setThemeMode(themeMode === "dark" ? "light" : "dark");
  };

  const refreshUser = async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch {
      // ignore network error
    }
  };

  const t = getDictionary(lang) as typeof translations.ru;

  return (
    <AppContext.Provider
      value={{
        user,
        setUser,
        refreshUser,
        lang,
        setLang,
        themeMode,
        setThemeMode,
        toggleThemeMode,
        t,
      }}
    >
      {children}

      {/* Floating Scheduled Note Alarm Toast (Works on Phone & PC) */}
      {activeAlert && (
        <div className="fixed bottom-6 right-6 left-6 sm:left-auto z-50 max-w-md w-auto p-5 rounded-2xl bg-slate-950 border-2 border-emerald-400 text-white shadow-2xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
              🔔 Сработало напоминание NEXORA!
            </span>
            <button
              type="button"
              onClick={() => setActiveAlert(null)}
              className="text-slate-400 hover:text-white text-sm font-bold px-2"
            >
              ✕
            </button>
          </div>
          <h4 className="font-black text-base">{activeAlert.title}</h4>
          {activeAlert.content && (
            <p className="text-xs text-slate-300 line-clamp-3">
              {activeAlert.content}
            </p>
          )}
          <div className="pt-2 flex flex-wrap items-center gap-2">
            <a
              href="/notes"
              onClick={() => setActiveAlert(null)}
              className="px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs"
            >
              Открыть заметку
            </a>
            <button
              type="button"
              onClick={() => {
                if ("speechSynthesis" in window) {
                  const u = new SpeechSynthesisUtterance(
                    `Напоминание NEXORA: ${activeAlert.title}. ${activeAlert.content}`
                  );
                  u.lang = "ru-RU";
                  window.speechSynthesis.speak(u);
                }
              }}
              className="px-3.5 py-2 rounded-xl bg-white/10 text-white font-bold text-xs cursor-pointer"
            >
              🔊 Озвучить
            </button>
            {activeAlert.phoneNumber && (
              <a
                href={`sms:${activeAlert.phoneNumber}?body=${encodeURIComponent(
                  `NEXORA: ${activeAlert.title} - ${activeAlert.content}`
                )}`}
                className="px-3.5 py-2 rounded-xl bg-blue-600 text-white font-bold text-xs"
              >
                💬 Открыть в SMS
              </a>
            )}
          </div>
        </div>
      )}
    </AppContext.Provider>
  );
}

export function AppProviders({
  children,
  initialUser = null,
}: {
  children: React.ReactNode;
  initialUser?: SessionUser | null;
}) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem={false}
      storageKey="nexora_theme"
    >
      <InnerProvider initialUser={initialUser}>{children}</InnerProvider>
    </NextThemesProvider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used within AppProviders");
  }
  return ctx;
}
