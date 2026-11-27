"use client";

import React, { useEffect, useState, useRef } from "react";
import {
  FileText,
  FolderPlus,
  Plus,
  Trash2,
  Star,
  Search,
  Tag,
  Sparkles,
  CheckCircle2,
  Folder,
  Loader2,
  AlertTriangle,
  X,
  BellRing,
  Smartphone,
  CalendarClock,
  Volume2,
  VolumeX,
  Copy,
  Check,
  Mic,
  MicOff,
  Download,
  Send,
} from "lucide-react";
import { useApp } from "@/components/providers";
import { publishAccountSyncEvent, getPhonePushTopic } from "@/lib/cloud-sync";

interface NoteFolder {
  id: string;
  name: string;
  color: string;
}

interface NoteItem {
  id: string;
  folderId: string | null;
  title: string;
  content: string;
  summary: string | null;
  tags: string[];
  isFavorite: boolean;
  updatedAt: string;
}

export default function SmartNotesPage() {
  const { t, lang, user } = useApp();
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [folders, setFolders] = useState<NoteFolder[]>([]);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);

  const [selectedFolder, setSelectedFolder] = useState<string>("all");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  // Active editor fields
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [summary, setSummary] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [newTagInput, setNewTagInput] = useState("");
  const [folderId, setFolderId] = useState<string | null>(null);
  const [isFavorite, setIsFavorite] = useState(false);

  // Phone Reminder & Date scheduling fields
  const [reminderDate, setReminderDate] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [telegramChatId, setTelegramChatId] = useState("");
  const [schedulingPhone, setSchedulingPhone] = useState(false);
  const [phoneStatusMsg, setPhoneStatusMsg] = useState<string | null>(null);
  const [phoneLinks, setPhoneLinks] = useState<{
    whatsappUrl: string;
    smsUrl: string;
  } | null>(null);

  // Audio & Voice & Copy conveniences
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isDictating, setIsDictating] = useState(false);
  const [copiedNote, setCopiedNote] = useState(false);

  const [saveState, setSaveState] = useState<"saved" | "saving">("saved");
  const [aiSummarizing, setAiSummarizing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // New folder modal
  const [newFolderName, setNewFolderName] = useState("");
  const [showFolderForm, setShowFolderForm] = useState(false);

  const debounceTimer = useRef<NodeJS.Timeout | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);

  const saveNotesToLocalVault = (list: NoteItem[]) => {
    try {
      localStorage.setItem("nexora_synced_notes_v3", JSON.stringify(list));
    } catch {
      // ignore
    }
  };

  const loadAll = async () => {
    let localNotes: NoteItem[] = [];
    try {
      const raw = localStorage.getItem("nexora_synced_notes_v3");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) localNotes = parsed;
      }
    } catch {
      // ignore
    }

    const [nRes, fRes] = await Promise.all([
      fetch("/api/notes"),
      fetch("/api/folders?kind=notes"),
    ]);
    if (nRes.ok) {
      const nData = await nRes.json();
      const serverNotes: NoteItem[] = nData.notes || [];
      const mergedMap = new Map<string, NoteItem>();
      for (const ln of localNotes) mergedMap.set(ln.id, ln);
      for (const sn of serverNotes) {
        if (!mergedMap.has(sn.id)) mergedMap.set(sn.id, sn);
      }
      const finalNotes = Array.from(mergedMap.values());
      setNotes(finalNotes);
      saveNotesToLocalVault(finalNotes);
      if (finalNotes.length > 0 && !activeNoteId) {
        selectNote(finalNotes[0]);
      }
    } else if (localNotes.length > 0) {
      setNotes(localNotes);
      if (!activeNoteId) selectNote(localNotes[0]);
    }
    if (fRes.ok) {
      const fData = await fRes.json();
      setFolders(fData.folders || []);
    }
  };

  useEffect(() => {
    loadAll();
    try {
      const savedPhone = localStorage.getItem("nexora_user_phone");
      if (savedPhone) setPhoneNumber(savedPhone);
      const savedTg = localStorage.getItem("nexora_user_tg_chat");
      if (savedTg) setTelegramChatId(savedTg);
    } catch {
      // ignore
    }

    const onCloudSync = () => {
      try {
        const raw = localStorage.getItem("nexora_synced_notes_v3");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setNotes(parsed);
        }
      } catch {
        // ignore
      }
    };
    window.addEventListener("nexora-cloud-sync", onCloudSync);
    return () => window.removeEventListener("nexora-cloud-sync", onCloudSync);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectNote = (note: NoteItem) => {
    setActiveNoteId(note.id);
    setTitle(note.title);
    setContent(note.content);
    setSummary(note.summary || "");
    setTags(note.tags || []);
    setFolderId(note.folderId);
    setIsFavorite(note.isFavorite);
    setAiError(null);
    setPhoneStatusMsg(null);
    setPhoneLinks(null);

    // Extract existing reminder tag if present
    const remTag = (note.tags || []).find((tg) => tg.startsWith("⏰ "));
    if (remTag) {
      const rawDate = remTag.replace("⏰ ", "").trim().replace(" ", "T");
      setReminderDate(rawDate.slice(0, 16));
    } else {
      setReminderDate("");
    }
  };

  const triggerAutoSave = (
    noteId: string,
    patch: {
      title?: string;
      content?: string;
      tags?: string[];
      folderId?: string | null;
      isFavorite?: boolean;
      summary?: string;
    }
  ) => {
    setSaveState("saving");
    if (debounceTimer.current) clearTimeout(debounceTimer.current);

    debounceTimer.current = setTimeout(async () => {
      setNotes((prev) => {
        const next = prev.map((n) =>
          n.id === noteId
            ? {
                ...n,
                ...patch,
                updatedAt: new Date().toISOString(),
              }
            : n
        );
        saveNotesToLocalVault(next);
        return next;
      });
      const res = await fetch(`/api/notes/${noteId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        const data = await res.json();
        setNotes((prev) => {
          const next = prev.map((n) => (n.id === noteId ? data.note : n));
          saveNotesToLocalVault(next);
          return next;
        });
        if (user?.email && data.note) {
          publishAccountSyncEvent(user.email, {
            kind: "NOTE_UPSERT",
            ts: Date.now(),
            note: data.note,
          });
        }
      }
      setSaveState("saved");
    }, 450);
  };

  const handleSendInstantPhoneSignal = async () => {
    if (!activeNoteId) return;
    setSchedulingPhone(true);
    try {
      if (typeof window !== "undefined" && "Notification" in window) {
        if (Notification.permission === "default") {
          await Notification.requestPermission();
        }
      }
      const res = await fetch("/api/notify-phone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          noteId: activeNoteId,
          title: title || "Заметка NEXORA",
          content,
          reminderAt: new Date().toISOString(),
          phoneNumber: phoneNumber.trim(),
          instantTest: true,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setPhoneStatusMsg(
          `🔔 Сигнал мгновенно отправлен на все устройства вашего аккаунта (${
            user?.email || ""
          }) и в Push/SMS шлюз телефона!`
        );
        setPhoneLinks({
          whatsappUrl: data.whatsappUrl,
          smsUrl: data.smsUrl,
        });
      }
    } finally {
      setSchedulingPhone(false);
    }
  };

  const handleSchedulePhoneReminder = async () => {
    if (!activeNoteId || !reminderDate) return;
    setSchedulingPhone(true);
    setPhoneStatusMsg(null);

    try {
      if (phoneNumber.trim()) {
        localStorage.setItem("nexora_user_phone", phoneNumber.trim());
      }
      if (telegramChatId.trim()) {
        localStorage.setItem("nexora_user_tg_chat", telegramChatId.trim());
      }

      // Request browser/phone Push Notification permission
      if (typeof window !== "undefined" && "Notification" in window) {
        if (Notification.permission === "default") {
          await Notification.requestPermission();
        }
      }

      const formattedTag = `⏰ ${reminderDate.replace("T", " ")}`;
      const cleanTags = tags.filter(
        (tg) => !tg.startsWith("⏰ ") && !tg.startsWith("📱 ")
      );
      const updatedTags = [
        ...cleanTags,
        formattedTag,
        ...(phoneNumber.trim() ? [`📱 ${phoneNumber.trim()}`] : []),
      ];

      setTags(updatedTags);
      triggerAutoSave(activeNoteId, { tags: updatedTags });

      // Save to local reminder scheduler for instant phone/browser push trigger
      try {
        const rawList = localStorage.getItem("nexora_scheduled_reminders");
        const list = rawList ? JSON.parse(rawList) : [];
        const filtered = Array.isArray(list)
          ? list.filter((item: { noteId?: string }) => item.noteId !== activeNoteId)
          : [];
        filtered.push({
          noteId: activeNoteId,
          title: title || "Заметка NEXORA",
          content: content.slice(0, 200),
          reminderAt: new Date(reminderDate).toISOString(),
          phoneNumber: phoneNumber.trim(),
          fired: false,
        });
        localStorage.setItem(
          "nexora_scheduled_reminders",
          JSON.stringify(filtered)
        );
      } catch {
        // ignore
      }

      const res = await fetch("/api/notify-phone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          content,
          reminderAt: new Date(reminderDate).toISOString(),
          phoneNumber: phoneNumber.trim(),
          telegramChatId: telegramChatId.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setPhoneStatusMsg(
          `✅ Напоминание на телефон активно на ${data.scheduledFor}! В эту дату сработает Push-уведомление и звуковой сигнал.`
        );
        setPhoneLinks({
          whatsappUrl: data.whatsappUrl,
          smsUrl: data.smsUrl,
        });
      }
    } finally {
      setSchedulingPhone(false);
    }
  };

  const handleDownloadPhoneCalendarIcs = () => {
    const start = reminderDate ? new Date(reminderDate) : new Date();
    const end = new Date(start.getTime() + 30 * 60 * 1000);
    const fmt = (d: Date) =>
      d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//NEXORA Workspace//Phone Reminder//RU",
      "BEGIN:VEVENT",
      `DTSTART:${fmt(start)}`,
      `DTEND:${fmt(end)}`,
      `SUMMARY:📱 NEXORA: ${title}`,
      `DESCRIPTION:${content.replace(/\r?\n/g, "\\n")}`,
      "BEGIN:VALARM",
      "TRIGGER:-PT5M",
      "ACTION:DISPLAY",
      "DESCRIPTION:Напоминание NEXORA",
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nexora-reminder-${Date.now()}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleSpeakNote = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const textToRead = `${title}. ${content}`.trim();
    if (!textToRead) return;
    const utterance = new SpeechSynthesisUtterance(textToRead);
    utterance.lang =
      lang === "uz" ? "uz-UZ" : lang === "en" ? "en-US" : "ru-RU";
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const toggleVoiceDictation = () => {
    if (typeof window === "undefined") return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) return;

    if (isDictating && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsDictating(false);
      return;
    }

    const rec = new SpeechRec();
    rec.lang = lang === "uz" ? "uz-UZ" : lang === "en" ? "en-US" : "ru-RU";
    rec.interimResults = false;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rec.onresult = (event: any) => {
      const spoken = event.results?.[0]?.[0]?.transcript || "";
      if (spoken && activeNoteId) {
        const updated = content ? `${content}\n${spoken}` : spoken;
        setContent(updated);
        triggerAutoSave(activeNoteId, { content: updated });
      }
    };
    rec.onend = () => setIsDictating(false);
    rec.onerror = () => setIsDictating(false);
    recognitionRef.current = rec;
    setIsDictating(true);
    rec.start();
  };

  const handleCopyNote = async () => {
    await navigator.clipboard.writeText(`${title}\n\n${content}`);
    setCopiedNote(true);
    setTimeout(() => setCopiedNote(false), 2000);
  };

  const handleCreateNote = async () => {
    const res = await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Новая заметка",
        content: "",
        folderId: selectedFolder !== "all" ? selectedFolder : null,
        tags: [],
        isFavorite: false,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setNotes((prev) => {
        const next = [data.note, ...prev];
        saveNotesToLocalVault(next);
        return next;
      });
      selectNote(data.note);
    }
  };

  const handleDeleteNote = async (id: string) => {
    const remaining = notes.filter((n) => n.id !== id);
    setNotes(remaining);
    saveNotesToLocalVault(remaining);
    if (activeNoteId === id) {
      if (remaining[0]) {
        selectNote(remaining[0]);
      } else {
        setActiveNoteId(null);
      }
    }
    await fetch(`/api/notes/${id}`, { method: "DELETE" }).catch(() => {});
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    const res = await fetch("/api/folders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newFolderName.trim(),
        kind: "notes",
        color: "#8b5cf6",
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setFolders((prev) => [...prev, data.folder]);
      setNewFolderName("");
      setShowFolderForm(false);
    }
  };

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newTagInput.trim();
    if (!cleaned || !activeNoteId) return;
    if (!tags.includes(cleaned)) {
      const updated = [...tags, cleaned];
      setTags(updated);
      triggerAutoSave(activeNoteId, { tags: updated });
    }
    setNewTagInput("");
  };

  const handleRemoveTag = (tagToRemove: string) => {
    if (!activeNoteId) return;
    const updated = tags.filter((tg) => tg !== tagToRemove);
    setTags(updated);
    triggerAutoSave(activeNoteId, { tags: updated });
  };

  const handleAiSummarize = async () => {
    if (!activeNoteId || !content.trim()) return;
    setAiSummarizing(true);
    setAiError(null);

    try {
      const res = await fetch("/api/ai/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          noteId: activeNoteId,
          text: content,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || "Ошибка суммаризации");
      } else {
        setSummary(data.summary);
        setNotes((prev) =>
          prev.map((n) =>
            n.id === activeNoteId ? { ...n, summary: data.summary } : n
          )
        );
      }
    } catch {
      setAiError("Ошибка соединения с сервером AI");
    } finally {
      setAiSummarizing(false);
    }
  };

  const allTags = Array.from(new Set(notes.flatMap((n) => n.tags || [])));

  const filteredNotes = notes.filter((n) => {
    const matchesSearch =
      n.title.toLowerCase().includes(search.toLowerCase()) ||
      n.content.toLowerCase().includes(search.toLowerCase());
    const matchesFolder =
      selectedFolder === "all" || n.folderId === selectedFolder;
    const matchesFav = !onlyFavorites || n.isFavorite;
    const matchesTag = !selectedTag || (n.tags && n.tags.includes(selectedTag));
    return matchesSearch && matchesFolder && matchesFav && matchesTag;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black flex items-center gap-3">
            <FileText className="w-8 h-8 text-violet-500" />
            <span>{t.notes.title}</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Умные заметки с автосохранением, голосовым вводом, озвучкой и уведомлениями на телефон по дате
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowFolderForm(!showFolderForm)}
            className="px-4 py-2.5 rounded-xl bg-slate-200 dark:bg-white/10 text-xs font-bold flex items-center gap-2 cursor-pointer"
          >
            <FolderPlus className="w-4 h-4 text-violet-500" />
            <span>{t.notes.newFolder}</span>
          </button>
          <button
            type="button"
            onClick={handleCreateNote}
            className="px-4 py-2.5 rounded-xl nexora-gradient-bg text-white text-xs font-bold shadow-lg shadow-violet-600/25 flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.notes.newNote}</span>
          </button>
        </div>
      </div>

      {/* Optional New Folder Bar */}
      {showFolderForm && (
        <form
          onSubmit={handleCreateFolder}
          className="nexora-card p-4 flex items-center gap-3"
        >
          <input
            type="text"
            required
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            placeholder="Введите название новой папки для заметок..."
            className="flex-1 px-4 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 text-xs"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl nexora-gradient-bg text-white text-xs font-bold"
          >
            Создать
          </button>
        </form>
      )}

      {/* 3-Column Notes Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 min-h-[650px]">
        {/* Left Sidebar */}
        <div className="nexora-card p-4 flex flex-col gap-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск по заметкам..."
              className="w-full pl-10 pr-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 text-xs focus:outline-none focus:border-violet-500"
            />
          </div>

          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => {
                setSelectedFolder("all");
                setOnlyFavorites(false);
                setSelectedTag(null);
              }}
              className={`w-full px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between cursor-pointer ${
                selectedFolder === "all" && !onlyFavorites
                  ? "nexora-gradient-bg text-white"
                  : "hover:bg-slate-100 dark:hover:bg-white/5"
              }`}
            >
              <span>{t.notes.allNotes}</span>
              <span>{notes.length}</span>
            </button>

            <button
              type="button"
              onClick={() => setOnlyFavorites(!onlyFavorites)}
              className={`w-full px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between cursor-pointer ${
                onlyFavorites
                  ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                  : "hover:bg-slate-100 dark:hover:bg-white/5"
              }`}
            >
              <span className="flex items-center gap-2">
                <Star className="w-3.5 h-3.5 text-amber-400" />
                {t.notes.favorites}
              </span>
              <span>{notes.filter((n) => n.isFavorite).length}</span>
            </button>
          </div>

          {/* Folders List */}
          <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2">
              Папки
            </span>
            {folders.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() =>
                  setSelectedFolder(selectedFolder === f.id ? "all" : f.id)
                }
                className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer ${
                  selectedFolder === f.id
                    ? "bg-violet-500/15 text-violet-400 border border-violet-500/30"
                    : "hover:bg-slate-100 dark:hover:bg-white/5"
                }`}
              >
                <Folder className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                <span className="truncate">{f.name}</span>
              </button>
            ))}
          </div>

          {/* Tags Filter */}
          {allTags.length > 0 && (
            <div className="pt-2 border-t border-slate-200 dark:border-white/10">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 block mb-2">
                Теги и Напоминания
              </span>
              <div className="flex flex-wrap gap-1.5">
                {allTags.map((tg) => (
                  <button
                    key={tg}
                    type="button"
                    onClick={() =>
                      setSelectedTag(selectedTag === tg ? null : tg)
                    }
                    className={`px-2 py-0.5 rounded-md text-[11px] font-semibold cursor-pointer ${
                      selectedTag === tg
                        ? "nexora-gradient-bg text-white"
                        : "bg-slate-200 dark:bg-white/10 text-slate-500"
                    }`}
                  >
                    #{tg}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Notes List */}
          <div className="pt-2 border-t border-slate-200 dark:border-white/10 flex-1 overflow-y-auto space-y-2 max-h-80">
            {filteredNotes.map((n) => {
              const hasRem = (n.tags || []).some((tg) => tg.startsWith("⏰ "));
              return (
                <div
                  key={n.id}
                  onClick={() => selectNote(n)}
                  className={`p-3 rounded-xl border cursor-pointer transition group ${
                    activeNoteId === n.id
                      ? "bg-violet-600/15 border-violet-500/40"
                      : "bg-slate-100/70 dark:bg-white/[0.02] border-transparent hover:border-slate-300 dark:hover:border-white/10"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h4 className="text-xs font-bold truncate">{n.title}</h4>
                    <div className="flex items-center gap-1">
                      {hasRem && (
                        <span title="Установлено напоминание на телефон">
                          <BellRing className="w-3.5 h-3.5 text-emerald-400" />
                        </span>
                      )}
                      {n.isFavorite && (
                        <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteNote(n.id);
                        }}
                        className="opacity-70 group-hover:opacity-100 text-slate-400 hover:text-rose-500"
                        title="Удалить заметку"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500 line-clamp-2">
                    {n.content || "Пустая заметка..."}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Editor Area */}
        <div className="lg:col-span-3 nexora-card p-6 flex flex-col justify-between">
          {!activeNoteId ? (
            <div className="h-96 flex flex-col items-center justify-center text-center">
              <FileText className="w-10 h-10 text-violet-500 mb-3" />
              <p className="text-sm font-bold">Выберите заметку или создайте новую</p>
            </div>
          ) : (
            <div className="space-y-4 flex-1 flex flex-col">
              {/* Editor Top Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-white/10">
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Папка заметки"
                    value={folderId || ""}
                    onChange={(e) => {
                      const val = e.target.value || null;
                      setFolderId(val);
                      triggerAutoSave(activeNoteId, { folderId: val });
                    }}
                    className="bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-xl px-3 py-1.5 text-xs font-semibold"
                  >
                    <option value="">Без папки</option>
                    {folders.map((f) => (
                      <option key={f.id} value={f.id}>
                        📁 {f.name}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => {
                      const nextFav = !isFavorite;
                      setIsFavorite(nextFav);
                      triggerAutoSave(activeNoteId, { isFavorite: nextFav });
                    }}
                    className={`p-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                      isFavorite
                        ? "bg-amber-500/15 border-amber-500/40 text-amber-400"
                        : "bg-slate-100 dark:bg-white/5 border-slate-300 dark:border-white/10 text-slate-400"
                    }`}
                  >
                    <Star
                      className={`w-3.5 h-3.5 ${
                        isFavorite ? "fill-amber-400" : ""
                      }`}
                    />
                    <span>Избранное</span>
                  </button>

                  {/* Voice Dictation Button */}
                  <button
                    type="button"
                    onClick={toggleVoiceDictation}
                    className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                      isDictating
                        ? "bg-rose-500 text-white border-rose-400 animate-pulse"
                        : "bg-slate-100 dark:bg-white/5 border-slate-300 dark:border-white/10 text-violet-400"
                    }`}
                    title="Надиктовать заметку голосом"
                  >
                    {isDictating ? (
                      <MicOff className="w-3.5 h-3.5" />
                    ) : (
                      <Mic className="w-3.5 h-3.5" />
                    )}
                    <span>{isDictating ? "Слушаю..." : "Диктовка"}</span>
                  </button>

                  {/* Audio Readout Button */}
                  <button
                    type="button"
                    onClick={toggleSpeakNote}
                    className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                      isSpeaking
                        ? "bg-violet-600 text-white border-violet-400"
                        : "bg-slate-100 dark:bg-white/5 border-slate-300 dark:border-white/10"
                    }`}
                  >
                    {isSpeaking ? (
                      <VolumeX className="w-3.5 h-3.5" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-violet-400" />
                    )}
                    <span>{isSpeaking ? "Стоп" : "Озвучить"}</span>
                  </button>

                  {/* Copy Button */}
                  <button
                    type="button"
                    onClick={handleCopyNote}
                    className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedNote ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Скопировано</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Копировать</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs text-emerald-500 flex items-center gap-1.5 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {saveState === "saving"
                      ? t.notes.saving
                      : t.notes.autoSaved}
                  </span>

                  <button
                    type="button"
                    onClick={handleAiSummarize}
                    disabled={aiSummarizing || !content.trim()}
                    className="px-3.5 py-2 rounded-xl nexora-gradient-bg text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    {aiSummarizing ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>{t.notes.aiSummarize}</span>
                  </button>
                </div>
              </div>

              {/* Phone Notification & Date Reminder Scheduler Card */}
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-black text-emerald-400">
                    <Smartphone className="w-4 h-4" />
                    <span>
                      📱 Уведомление на телефон в назначенную дату заметки
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    Push-будильник + SMS / WhatsApp / Календарь телефона
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                      Дата и время напоминания
                    </label>
                    <div className="relative">
                      <CalendarClock className="w-3.5 h-3.5 text-emerald-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="datetime-local"
                        value={reminderDate}
                        onChange={(e) => setReminderDate(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-100 dark:bg-black/30 border border-emerald-500/30 text-xs font-semibold"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                      Номер телефона (для SMS / WhatsApp)
                    </label>
                    <input
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="+998 90 123 45 67"
                      className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-black/30 border border-emerald-500/30 text-xs font-semibold"
                    />
                  </div>

                  <div className="flex items-end gap-2">
                    <button
                      type="button"
                      disabled={!reminderDate || schedulingPhone}
                      onClick={handleSchedulePhoneReminder}
                      className="flex-1 py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 transition disabled:opacity-50 cursor-pointer"
                    >
                      {schedulingPhone ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <BellRing className="w-3.5 h-3.5" />
                      )}
                      <span>Поставить на дату</span>
                    </button>
                    <button
                      type="button"
                      disabled={schedulingPhone}
                      onClick={handleSendInstantPhoneSignal}
                      className="py-2 px-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs flex items-center justify-center gap-1 transition cursor-pointer shrink-0"
                      title="Мгновенно отправить сигнал и уведомление с компьютера на телефон и все устройства аккаунта"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Тест на телефон</span>
                    </button>
                  </div>
                </div>

                <div className="pt-2 border-t border-emerald-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span>
                    🔄 <b>Облачная синхронизация активна ({user?.email}):</b> откройте сайт на телефоне под этим же аккаунтом — заметка и звонок придут туда автоматически!
                  </span>
                  <a
                    href={`https://ntfy.sh/${getPhonePushTopic(
                      phoneNumber || user?.email || "nexora"
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-emerald-400 underline font-bold shrink-0"
                  >
                    📲 Канал пуш-уведомлений телефона ({getPhonePushTopic(phoneNumber || user?.email || "nexora")})
                  </a>
                </div>

                {phoneStatusMsg && (
                  <div className="pt-2 border-t border-emerald-500/20 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-emerald-300 font-bold">
                      {phoneStatusMsg}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {phoneLinks && (
                        <>
                          <a
                            href={phoneLinks.whatsappUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold flex items-center gap-1"
                          >
                            <Send className="w-3 h-3" />
                            <span>WhatsApp</span>
                          </a>
                          <a
                            href={phoneLinks.smsUrl}
                            className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-[11px] font-bold flex items-center gap-1"
                          >
                            <Smartphone className="w-3 h-3" />
                            <span>SMS</span>
                          </a>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={handleDownloadPhoneCalendarIcs}
                        className="px-2.5 py-1 rounded-lg bg-violet-600 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="w-3 h-3" />
                        <span>Будильник в телефон (.ics)</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Title Input */}
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  triggerAutoSave(activeNoteId, { title: e.target.value });
                }}
                placeholder="Заголовок заметки..."
                className="w-full text-xl sm:text-2xl font-black bg-transparent focus:outline-none"
              />

              {/* Tags Manager */}
              <div className="flex flex-wrap items-center gap-2">
                {tags.map((tg) => (
                  <span
                    key={tg}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold ${
                      tg.startsWith("⏰") || tg.startsWith("📱")
                        ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                        : "bg-violet-500/15 text-violet-400"
                    }`}
                  >
                    <Tag className="w-3 h-3" />
                    {tg}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tg)}
                      className="hover:text-rose-400"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}

                <form onSubmit={handleAddTag} className="inline-flex items-center">
                  <input
                    type="text"
                    value={newTagInput}
                    onChange={(e) => setNewTagInput(e.target.value)}
                    placeholder="+ Добавить тег (Enter)"
                    className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 text-xs focus:outline-none focus:border-violet-500"
                  />
                </form>
              </div>

              {aiError && (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-500 text-xs flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{aiError}</span>
                </div>
              )}

              {summary && (
                <div className="p-4 rounded-xl bg-violet-500/10 border border-violet-500/30 text-xs space-y-1">
                  <div className="font-bold text-violet-400 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>AI Суммаризация заметки:</span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                    {summary}
                  </p>
                </div>
              )}

              {/* Main Content Textarea */}
              <textarea
                value={content}
                onChange={(e) => {
                  setContent(e.target.value);
                  triggerAutoSave(activeNoteId, { content: e.target.value });
                }}
                placeholder="Начните писать заметку или нажмите «Диктовка», чтобы продиктовать текст голосом..."
                className="w-full flex-1 min-h-[280px] p-4 rounded-xl bg-slate-100/60 dark:bg-white/[0.02] border border-slate-200 dark:border-white/10 text-sm leading-relaxed focus:outline-none focus:border-violet-500 resize-none"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
