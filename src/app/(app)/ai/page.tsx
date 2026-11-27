"use client";

import React, { useEffect, useState, useRef } from "react";
import Link from "next/link";
import {
  BrainCircuit,
  Plus,
  Trash2,
  Edit3,
  Check,
  X,
  Paperclip,
  Send,
  Sparkles,
  FileText,
  FolderKanban,
  Wand2,
  AlertTriangle,
  Loader2,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Copy,
  Download,
  Image as ImageIcon,
  Bot,
  BarChart3,
  BookmarkPlus,
  ExternalLink,
  Maximize2,
  Zap,
} from "lucide-react";
import { useApp } from "@/components/providers";
import { publishAccountSyncEvent } from "@/lib/cloud-sync";

interface Conversation {
  id: string;
  title: string;
  model: string;
  updatedAt: string;
}

interface ExecutedAgentAction {
  type: "note" | "project" | "task" | "calendar" | "phone_reminder";
  title: string;
  details: string;
  link: string;
  createdNote?: {
    id: string;
    folderId: string | null;
    title: string;
    content: string;
    summary: string;
    tags: string[];
    isFavorite: boolean;
    updatedAt: string;
  };
}

interface GeneratedImageItem {
  url: string;
  prompt: string;
  style: string;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  attachmentName?: string | null;
  createdAt: string;
  generatedImages?: GeneratedImageItem[];
  executedActions?: ExecutedAgentAction[];
}

interface ModelOption {
  id: string;
  name: string;
  providerLabel: string;
  badge: string;
  description: string;
}

const MODELS_LIST: ModelOption[] = [
  {
    id: "gpt-5.4-omni",
    name: "ChatGPT 5.4 Omni",
    providerLabel: "OpenAI Flagship",
    badge: "TOP • NEW",
    description: "Сильнейшая версия ChatGPT для любых задач, кода и генерации",
  },
  {
    id: "claude-opus-5.5",
    name: "Claude Opus 5.5",
    providerLabel: "Anthropic Thinking",
    badge: "OPUS 5.5",
    description: "Глубокое мышление, архитектура, большие документы и код",
  },
  {
    id: "claude-sonnet-4.6",
    name: "Claude Sonnet 4.6",
    providerLabel: "Anthropic Fast",
    badge: "SONNET 4.6",
    description: "Быстрая разработка, точная аналитика и таблицы",
  },
  {
    id: "gemini-3.6-pro",
    name: "Gemini 3.6 Pro Ultra",
    providerLabel: "Google DeepMind",
    badge: "PRO 3.6",
    description: "Мультимодальный анализ данных, файлов и статистики",
  },
  {
    id: "nexora-lightning",
    name: "NEXORA Turbo Instant",
    providerLabel: "NEXORA Engine",
    badge: "0.4s ⚡",
    description: "Мгновенные ответы без ожидания и быстрые команды по сайту",
  },
];

interface LocalFilePreviewStats {
  fileName: string;
  lines: number;
  words: number;
  chars: number;
  numbersFound: number;
  sum: number;
  avg: number;
  min: number;
  max: number;
}

function computeClientQuickStats(
  fileName: string,
  text: string
): LocalFilePreviewStats {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0).length;
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const matches = text.match(/-?\d+(?:[.,]\d+)?/g) || [];
  const nums = matches
    .map((m) => Number(m.replace(",", ".")))
    .filter((n) => !Number.isNaN(n) && Number.isFinite(n));
  const sum = nums.reduce((a, b) => a + b, 0);
  const avg = nums.length > 0 ? sum / nums.length : 0;
  const min = nums.length > 0 ? Math.min(...nums) : 0;
  const max = nums.length > 0 ? Math.max(...nums) : 0;
  return {
    fileName,
    lines,
    words,
    chars: text.length,
    numbersFound: nums.length,
    sum: Number(sum.toFixed(2)),
    avg: Number(avg.toFixed(2)),
    min: Number(min.toFixed(2)),
    max: Number(max.toFixed(2)),
  };
}

function generateCanvasHdArtwork(promptText: string, variant: 1 | 2): string {
  if (typeof document === "undefined") return "";
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const hash = Array.from(promptText).reduce(
    (acc, ch, i) => acc + ch.charCodeAt(0) * (i + 3),
    variant * 199
  );
  const h1 = hash % 360;
  const h2 = (h1 + (variant === 1 ? 65 : 150)) % 360;
  const h3 = (h2 + 85) % 360;

  // Deep sky/background gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 1024, 1024);
  bgGrad.addColorStop(0, `hsl(${h1}, 82%, 10%)`);
  bgGrad.addColorStop(0.5, `hsl(${h2}, 75%, 16%)`);
  bgGrad.addColorStop(1, `hsl(${h3}, 88%, 8%)`);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Ambient nebula glows
  const glow1 = ctx.createRadialGradient(340, 340, 20, 340, 340, 480);
  glow1.addColorStop(0, `hsla(${h1}, 95%, 62%, 0.65)`);
  glow1.addColorStop(1, "transparent");
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, 1024, 1024);

  const glow2 = ctx.createRadialGradient(720, 620, 20, 720, 620, 440);
  glow2.addColorStop(0, `hsla(${h2}, 95%, 58%, 0.6)`);
  glow2.addColorStop(1, "transparent");
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, 1024, 1024);

  // Stars & particles
  for (let i = 0; i < 90; i++) {
    const sx = ((hash * (i + 11) * 37) % 980) + 20;
    const sy = ((hash * (i + 7) * 53) % 680) + 20;
    const sr = (i % 3) + 1;
    ctx.fillStyle = `rgba(255,255,255,${0.35 + (i % 6) * 0.1})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Central glowing sun/core
  const sunX = variant === 1 ? 512 : 560;
  const sunY = 410;
  const sunGrad = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 210);
  sunGrad.addColorStop(0, "#ffffff");
  sunGrad.addColorStop(0.35, `hsla(${h2}, 100%, 72%, 0.92)`);
  sunGrad.addColorStop(0.75, `hsla(${h1}, 95%, 55%, 0.4)`);
  sunGrad.addColorStop(1, "transparent");
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 210, 0, Math.PI * 2);
  ctx.fill();

  // Geometric orbital rings
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 250, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = `hsla(${h2}, 95%, 70%, 0.35)`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 315, 0.3, Math.PI * 1.4);
  ctx.stroke();

  // Futuristic skyline / mountain silhouette layers
  ctx.fillStyle = `hsl(${h3}, 60%, 12%)`;
  ctx.beginPath();
  ctx.moveTo(0, 760);
  ctx.lineTo(180, 640);
  ctx.lineTo(350, 710);
  ctx.lineTo(540, 590);
  ctx.lineTo(740, 690);
  ctx.lineTo(900, 610);
  ctx.lineTo(1024, 680);
  ctx.lineTo(1024, 1024);
  ctx.lineTo(0, 1024);
  ctx.closePath();
  ctx.fill();

  // Neon grid / water reflection
  ctx.fillStyle = `hsl(${h1}, 75%, 7%)`;
  ctx.fillRect(0, 760, 1024, 264);

  ctx.strokeStyle = `hsla(${h2}, 95%, 65%, 0.28)`;
  ctx.lineWidth = 1.5;
  for (let y = 775; y < 1024; y += 26) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  // Bottom Studio Watermark Card
  ctx.fillStyle = "rgba(8, 10, 24, 0.82)";
  ctx.fillRect(48, 860, 928, 116);
  ctx.strokeStyle = `hsla(${h2}, 90%, 65%, 0.5)`;
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 860, 928, 116);

  ctx.fillStyle = `hsl(${h2}, 95%, 75%)`;
  ctx.font = "bold 22px system-ui, sans-serif";
  ctx.fillText(
    `NEXORA AI IMAGE STUDIO • HD 1024×1024 RENDER #${variant}`,
    80,
    904
  );

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 26px system-ui, sans-serif";
  ctx.fillText(promptText.slice(0, 52), 80, 946);

  return canvas.toDataURL("image/png");
}

function extractStudioPromptFromMessage(msg: ChatMessage): string | null {
  const match = msg.content.match(/\[IMAGE_STUDIO:([^\]]+)\]/);
  if (match && match[1]) return match[1].trim();
  if (msg.generatedImages && msg.generatedImages.length > 0) {
    return msg.generatedImages[0].prompt;
  }
  return null;
}

function cleanTextForSpeech(markdown: string): string {
  return markdown
    .replace(/\[IMAGE_STUDIO:[^\]]+\]/g, "")
    .replace(/!\[[^\]]*\]\([^)]+\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[#*`_~>|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const STORAGE_MESSAGES_KEY = "nexora_persistent_messages_v3";
const STORAGE_CONVS_KEY = "nexora_persistent_convs_v3";
const STORAGE_NOTES_SYNC_KEY = "nexora_synced_notes_v3";

export default function AIAssistantPage() {
  const { t, lang, user } = useApp();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messagesByConv, setMessagesByConv] = useState<
    Record<string, ChatMessage[]>
  >({});

  const [selectedModel, setSelectedModel] = useState<string>("gpt-5.4-omni");
  const [mode, setMode] = useState<
    "chat" | "image" | "generate" | "summarize" | "project_assist"
  >("chat");
  const [autoActions, setAutoActions] = useState<boolean>(true);
  const [autoSpeakReply, setAutoSpeakReply] = useState<boolean>(false);

  const [input, setInput] = useState("");
  const [attachmentName, setAttachmentName] = useState<string | null>(null);
  const [attachmentContent, setAttachmentContent] = useState<string | null>(
    null
  );
  const [localStats, setLocalStats] = useState<LocalFilePreviewStats | null>(
    null
  );

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Voice Recognition & Speech Synthesis
  const [isListening, setIsListening] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [speechRate, setSpeechRate] = useState<number>(1.1);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [savedNoteMsgId, setSavedNoteMsgId] = useState<string | null>(null);
  const [fullscreenImg, setFullscreenImg] = useState<string | null>(null);
  const [canvasCache, setCanvasCache] = useState<Record<string, string[]>>({});

  const fileInputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);

  const activeMessages = activeId ? messagesByConv[activeId] || [] : [];

  // Save messages and conversations to localStorage whenever they change so they are NEVER auto-erased!
  const persistStateLocally = (
    nextConvs: Conversation[],
    nextMap: Record<string, ChatMessage[]>
  ) => {
    try {
      localStorage.setItem(STORAGE_CONVS_KEY, JSON.stringify(nextConvs));
      localStorage.setItem(STORAGE_MESSAGES_KEY, JSON.stringify(nextMap));
    } catch {
      // ignore quota
    }
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      let localConvs: Conversation[] = [];
      let localMsgMap: Record<string, ChatMessage[]> = {};

      try {
        const rawC = localStorage.getItem(STORAGE_CONVS_KEY);
        if (rawC) localConvs = JSON.parse(rawC);
        const rawM = localStorage.getItem(STORAGE_MESSAGES_KEY);
        if (rawM) localMsgMap = JSON.parse(rawM);
      } catch {
        // ignore
      }

      try {
        const res = await fetch("/api/ai/conversations");
        if (res.ok) {
          const data = await res.json();
          const serverConvs: Conversation[] = data.conversations || [];
          const serverMsgs: ChatMessage[] = data.messages || [];
          const serverActiveId: string | null =
            data.activeConversationId || serverConvs[0]?.id || null;

          // Merge conversations without losing local ones
          const mergedConvsMap = new Map<string, Conversation>();
          for (const c of localConvs) mergedConvsMap.set(c.id, c);
          for (const c of serverConvs) {
            if (!mergedConvsMap.has(c.id)) {
              mergedConvsMap.set(c.id, c);
            }
          }
          const finalConvs = Array.from(mergedConvsMap.values());
          const targetId =
            localConvs[0]?.id || serverActiveId || finalConvs[0]?.id || null;

          if (targetId && (!localMsgMap[targetId] || localMsgMap[targetId].length === 0)) {
            localMsgMap[targetId] = serverMsgs;
          }

          setConversations(finalConvs);
          setMessagesByConv({ ...localMsgMap });
          setActiveId(targetId);
          persistStateLocally(finalConvs, localMsgMap);
        } else if (localConvs.length > 0) {
          setConversations(localConvs);
          setMessagesByConv(localMsgMap);
          setActiveId(localConvs[0].id);
        }
      } catch {
        if (localConvs.length > 0) {
          setConversations(localConvs);
          setMessagesByConv(localMsgMap);
          setActiveId(localConvs[0].id);
        }
      } finally {
        setLoading(false);
      }
    };

    init();
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeMessages.length, activeId]);

  // Generate client-side HD Canvas renders for any message containing [IMAGE_STUDIO:...]
  useEffect(() => {
    const updates: Record<string, string[]> = {};
    for (const msg of activeMessages) {
      const studioPrompt = extractStudioPromptFromMessage(msg);
      if (studioPrompt && !canvasCache[msg.id]) {
        const art1 =
          msg.generatedImages?.[0]?.url?.startsWith("data:image/")
            ? msg.generatedImages[0].url
            : generateCanvasHdArtwork(studioPrompt, 1);
        const art2 = generateCanvasHdArtwork(studioPrompt, 2);
        updates[msg.id] = [art1, art2];
      }
    }
    if (Object.keys(updates).length > 0) {
      setCanvasCache((prev) => ({ ...prev, ...updates }));
    }
  }, [activeMessages, canvasCache]);

  const speakMessage = (msgId: string, rawText: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    if (speakingMsgId === msgId) {
      window.speechSynthesis.cancel();
      setSpeakingMsgId(null);
      return;
    }

    window.speechSynthesis.cancel();
    const cleaned = cleanTextForSpeech(rawText);
    if (!cleaned) return;

    const utterance = new SpeechSynthesisUtterance(cleaned);
    utterance.rate = speechRate;
    utterance.lang =
      lang === "uz" ? "uz-UZ" : lang === "en" ? "en-US" : "ru-RU";

    const voices = window.speechSynthesis.getVoices();
    const preferredVoice = voices.find((v) =>
      v.lang.toLowerCase().startsWith(lang === "en" ? "en" : "ru")
    );
    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    utterance.onend = () => setSpeakingMsgId(null);
    utterance.onerror = () => setSpeakingMsgId(null);

    setSpeakingMsgId(msgId);
    window.speechSynthesis.speak(utterance);
  };

  const toggleVoiceInput = () => {
    if (typeof window === "undefined") return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setErrorBanner(
        "Ваш браузер не поддерживает голосовой ввод (рекомендуется Chrome или Edge)."
      );
      return;
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const rec = new SpeechRec();
    rec.lang = lang === "uz" ? "uz-UZ" : lang === "en" ? "en-US" : "ru-RU";
    rec.interimResults = true;
    rec.continuous = false;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rec.onresult = (event: any) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      setInput(transcript);
    };

    rec.onend = () => setIsListening(false);
    rec.onerror = () => setIsListening(false);

    recognitionRef.current = rec;
    setIsListening(true);
    rec.start();
  };

  const handleCopyMessage = async (msgId: string, text: string) => {
    try {
      const clean = text.replace(/\[IMAGE_STUDIO:[^\]]+\]/g, "").trim();
      await navigator.clipboard.writeText(clean);
      setCopiedMsgId(msgId);
      setTimeout(() => setCopiedMsgId(null), 2000);
    } catch {
      // ignore
    }
  };

  const handleDownloadMessageFile = (
    text: string,
    ext: "txt" | "md" | "csv" = "md"
  ) => {
    const clean = text.replace(/\[IMAGE_STUDIO:[^\]]+\]/g, "").trim();
    const blob = new Blob([clean], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nexora-ai-report-${Date.now()}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const syncCreatedNoteLocally = (noteObj: {
    id: string;
    folderId: string | null;
    title: string;
    content: string;
    summary: string;
    tags: string[];
    isFavorite: boolean;
    updatedAt: string;
  }) => {
    try {
      const raw = localStorage.getItem(STORAGE_NOTES_SYNC_KEY);
      const list = raw ? JSON.parse(raw) : [];
      const filtered = Array.isArray(list)
        ? list.filter((n: { id?: string }) => n.id !== noteObj.id)
        : [];
      localStorage.setItem(
        STORAGE_NOTES_SYNC_KEY,
        JSON.stringify([noteObj, ...filtered])
      );
      if (user?.email) {
        publishAccountSyncEvent(user.email, {
          kind: "NOTE_UPSERT",
          ts: Date.now(),
          note: noteObj,
        });
      }
    } catch {
      // ignore
    }
  };

  const handleSaveToNotes = async (msgId: string, text: string) => {
    const clean = text.replace(/\[IMAGE_STUDIO:[^\]]+\]/g, "").trim();
    const firstLine =
      clean
        .split("\n")
        .map((l) => l.replace(/[#*]/g, "").trim())
        .find(Boolean) || "Ответ ИИ NEXORA";

    const newNoteLocal = {
      id: crypto.randomUUID(),
      folderId: null,
      title: firstLine.slice(0, 80),
      content: clean,
      summary: "Сохранено из NEXORA AI Studio",
      tags: ["AI Studio", selectedModel],
      isFavorite: true,
      updatedAt: new Date().toISOString(),
    };
    syncCreatedNoteLocally(newNoteLocal);

    await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: newNoteLocal.title,
        content: newNoteLocal.content,
        tags: newNoteLocal.tags,
        isFavorite: true,
      }),
    }).catch(() => {});

    setSavedNoteMsgId(msgId);
    setTimeout(() => setSavedNoteMsgId(null), 2500);
  };

  const handleCreateConversation = async () => {
    const newId = crypto.randomUUID();
    const newConv: Conversation = {
      id: newId,
      title: `${t.ai.newChat} (${
        MODELS_LIST.find((m) => m.id === selectedModel)?.name || "AI"
      })`,
      model: selectedModel,
      updatedAt: new Date().toISOString(),
    };
    const nextConvs = [newConv, ...conversations];
    const nextMap = { ...messagesByConv, [newId]: [] };
    setConversations(nextConvs);
    setMessagesByConv(nextMap);
    setActiveId(newId);
    persistStateLocally(nextConvs, nextMap);
    setErrorBanner(null);

    fetch("/api/ai/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: newConv.title }),
    }).catch(() => {});
  };

  const handleRenameConversation = async (id: string) => {
    if (!editTitle.trim()) return;
    const nextConvs = conversations.map((c) =>
      c.id === id ? { ...c, title: editTitle.trim() } : c
    );
    setConversations(nextConvs);
    persistStateLocally(nextConvs, messagesByConv);
    setEditingId(null);

    fetch(`/api/ai/conversations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: editTitle.trim() }),
    }).catch(() => {});
  };

  const handleDeleteConversation = async (id: string) => {
    const remaining = conversations.filter((c) => c.id !== id);
    const nextMap = { ...messagesByConv };
    delete nextMap[id];
    setConversations(remaining);
    setMessagesByConv(nextMap);
    if (activeId === id) {
      setActiveId(remaining[0]?.id || null);
    }
    persistStateLocally(remaining, nextMap);

    fetch(`/api/ai/conversations/${id}`, {
      method: "DELETE",
    }).catch(() => {});
  };

  const handleFileAttach = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAttachmentName(file.name);
    try {
      const text = await file.text();
      const sliced = text.slice(0, 60000);
      setAttachmentContent(sliced);
      setLocalStats(computeClientQuickStats(file.name, sliced));
    } catch {
      const fallback = `[Файл ${file.name} (${file.size} байт)]`;
      setAttachmentContent(fallback);
      setLocalStats(null);
    }
  };

  const sendPromptInternal = async (
    customPrompt?: string,
    customMode?: "chat" | "image" | "generate" | "summarize" | "project_assist"
  ) => {
    const promptText = (customPrompt ?? input).trim();
    if (!promptText || sending) return;

    setErrorBanner(null);
    setSending(true);

    const activeMode = customMode || mode;
    if (!customPrompt) setInput("");

    let convId = activeId;
    let currentConvs = [...conversations];
    if (!convId) {
      convId = crypto.randomUUID();
      const createdConv: Conversation = {
        id: convId,
        title: promptText.slice(0, 48),
        model: selectedModel,
        updatedAt: new Date().toISOString(),
      };
      currentConvs = [createdConv, ...currentConvs];
      setConversations(currentConvs);
      setActiveId(convId);
    }

    const userMsgObj: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: promptText,
      attachmentName,
      createdAt: new Date().toISOString(),
    };

    const existingList = messagesByConv[convId] || [];
    const updatedWithUser = [...existingList, userMsgObj];
    const nextMapWithUser = {
      ...messagesByConv,
      [convId]: updatedWithUser,
    };
    setMessagesByConv(nextMapWithUser);
    persistStateLocally(currentConvs, nextMapWithUser);

    const sentAttachmentName = attachmentName;
    const sentAttachmentContent = attachmentContent;
    setAttachmentName(null);
    setAttachmentContent(null);
    setLocalStats(null);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: convId,
          content: promptText,
          mode: activeMode,
          lang,
          selectedModel,
          autoActions,
          attachmentName: sentAttachmentName,
          attachmentContent: sentAttachmentContent,
          clientHistory: existingList.slice(-10).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorBanner(data.error || "Ошибка обращения к AI");
      } else if (data.assistantMessage) {
        const enrichedAssistant: ChatMessage = {
          ...data.assistantMessage,
          id: data.assistantMessage.id || `ai-${Date.now()}`,
          generatedImages: data.generatedImages || [],
          executedActions: data.executedActions || [],
        };

        // Sync any AI-created notes to localStorage so /notes always shows them immediately!
        if (Array.isArray(data.executedActions)) {
          for (const act of data.executedActions as ExecutedAgentAction[]) {
            if (act.createdNote) {
              syncCreatedNoteLocally(act.createdNote);
            }
          }
        }

        const finalMsgs = [...updatedWithUser, enrichedAssistant];
        const finalMap = {
          ...nextMapWithUser,
          [convId]: finalMsgs,
        };
        setMessagesByConv(finalMap);
        persistStateLocally(currentConvs, finalMap);

        if (autoSpeakReply) {
          speakMessage(enrichedAssistant.id, enrichedAssistant.content);
        }
      }
    } catch {
      setErrorBanner("Сетевая ошибка при отправке запроса к AI");
    } finally {
      setSending(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendPromptInternal();
  };

  const currentModelObj =
    MODELS_LIST.find((m) => m.id === selectedModel) || MODELS_LIST[0];

  return (
    <div className="space-y-5">
      {/* Top Header with Antigravity-style Model Selector */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black flex items-center gap-3">
            <BrainCircuit className="w-8 h-8 text-violet-500" />
            <span>{t.ai.title}</span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-violet-500/15 text-violet-400 border border-violet-500/30">
              ULTRA STUDIO
            </span>
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Мультимодельный ИИ • Голосовое управление • Генерация фото HD • Авто-статистика и управление сайтом
          </p>
        </div>

        {/* Model Selector + Agent Toggle + New Chat */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex items-center bg-slate-100 dark:bg-white/[0.06] border border-violet-500/40 rounded-xl px-3 py-2 shadow-sm">
            <Sparkles className="w-4 h-4 text-violet-400 mr-2 shrink-0" />
            <div className="flex flex-col mr-2">
              <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400">
                Выбор модели ИИ
              </span>
              <select
                aria-label="Выбор модели ИИ"
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="bg-transparent text-xs font-black text-slate-900 dark:text-white focus:outline-none cursor-pointer pr-2"
              >
                {MODELS_LIST.map((m) => (
                  <option
                    key={m.id}
                    value={m.id}
                    className="bg-slate-900 text-white"
                  >
                    {m.name} — [{m.badge}]
                  </option>
                ))}
              </select>
            </div>
            <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-violet-600 text-white">
              {currentModelObj.badge}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setAutoActions(!autoActions)}
            className={`px-3 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
              autoActions
                ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-500"
                : "bg-slate-200 dark:bg-white/5 border-transparent text-slate-500"
            }`}
            title="Разрешить ИИ самому создавать заметки, проекты, задачи и напоминания на сайте"
          >
            <Bot className="w-4 h-4" />
            <span>Агент сайта: {autoActions ? "ВКЛ" : "ВЫКЛ"}</span>
          </button>

          <button
            type="button"
            onClick={handleCreateConversation}
            className="px-4 py-2.5 rounded-xl nexora-gradient-bg text-white text-xs font-bold shadow-lg shadow-violet-600/25 flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.ai.newChat}</span>
          </button>
        </div>
      </div>

      {/* Main Chat Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 min-h-[680px]">
        {/* Left Sidebar: Conversations & Instant Studio Triggers */}
        <div className="nexora-card p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200 dark:border-white/10">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {t.ai.history} ({conversations.length})
              </span>
            </div>

            {loading ? (
              <div className="py-8 flex justify-center">
                <Loader2 className="w-5 h-5 animate-spin text-violet-500" />
              </div>
            ) : conversations.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                {t.ai.noDialogs}
              </p>
            ) : (
              <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                {conversations.map((conv) => {
                  const isSelected = conv.id === activeId;
                  const isEditing = conv.id === editingId;

                  return (
                    <div
                      key={conv.id}
                      className={`p-3 rounded-xl border transition group flex items-center justify-between gap-2 ${
                        isSelected
                          ? "bg-violet-600/15 border-violet-500/40 text-violet-700 dark:text-violet-300"
                          : "bg-slate-100 dark:bg-white/[0.03] border-transparent hover:border-slate-300 dark:hover:border-white/10"
                      }`}
                    >
                      {isEditing ? (
                        <div className="flex items-center gap-1.5 w-full">
                          <input
                            type="text"
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            className="flex-1 rounded-lg px-2 py-1 text-xs border"
                          />
                          <button
                            type="button"
                            onClick={() => handleRenameConversation(conv.id)}
                            className="p-1 text-emerald-500"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="p-1 text-slate-400"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setActiveId(conv.id)}
                            className="text-left flex-1 min-w-0 cursor-pointer"
                          >
                            <p className="text-xs font-bold truncate">
                              {conv.title}
                            </p>
                            <span className="text-[10px] text-slate-500">
                              Сообщений: {(messagesByConv[conv.id] || []).length}
                            </span>
                          </button>
                          <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(conv.id);
                                setEditTitle(conv.title);
                              }}
                              className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-violet-400"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteConversation(conv.id)}
                              className="p-1 rounded hover:bg-rose-500/10 text-slate-400 hover:text-rose-500"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 1-Click Instant Studio Actions */}
          <div className="pt-4 mt-4 border-t border-slate-200 dark:border-white/10 space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              ⚡ Быстрые команды (в 1 клик)
            </span>
            <button
              type="button"
              onClick={() => {
                setMode("image");
                sendPromptInternal(
                  "Создай картинку: футуристический неоновый мегаполис будущего на закате, 8k Studio",
                  "image"
                );
              }}
              className="w-full p-2.5 rounded-xl bg-pink-500/10 hover:bg-pink-500/20 border border-pink-500/30 text-left text-xs font-bold text-pink-400 flex items-center gap-2 transition cursor-pointer"
            >
              <ImageIcon className="w-4 h-4 shrink-0" />
              <span>🎨 Сгенерировать HD картинку</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMode("chat");
                sendPromptInternal(
                  "Создай заметку на завтра: Позвонить ключевому клиенту и обсудить запуск проекта",
                  "chat"
                );
              }}
              className="w-full p-2.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-left text-xs font-bold text-emerald-400 flex items-center gap-2 transition cursor-pointer"
            >
              <Bot className="w-4 h-4 shrink-0" />
              <span>📱 Создать заметку с напоминанием</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMode("project_assist");
                sendPromptInternal(
                  "Создай проект Масштабирование бизнеса 2026 и добавь в него главные задачи",
                  "project_assist"
                );
              }}
              className="w-full p-2.5 rounded-xl bg-slate-100 dark:bg-white/[0.04] hover:border-violet-500/40 border border-transparent text-left text-xs font-semibold flex items-center gap-2 transition cursor-pointer"
            >
              <FolderKanban className="w-3.5 h-3.5 text-violet-400 shrink-0" />
              <span>🚀 Авто-создание проекта в Канбане</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full p-2.5 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 text-left text-xs font-bold text-blue-400 flex items-center gap-2 transition cursor-pointer"
            >
              <BarChart3 className="w-4 h-4 shrink-0" />
              <span>📊 Загрузить файл для авто-статистики</span>
            </button>
          </div>
        </div>

        {/* Main Chat Stream Window */}
        <div className="lg:col-span-3 nexora-card p-5 sm:p-6 flex flex-col justify-between">
          {/* Mode Bar + Voice Settings */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-200 dark:border-white/10">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "chat", label: "💬 Умный Чат", icon: Sparkles },
                  { id: "image", label: "🎨 Создать картинку", icon: ImageIcon },
                  { id: "generate", label: "✨ Генератор кода и ТЗ", icon: Wand2 },
                  { id: "summarize", label: "📊 Статистика и Выжимка", icon: FileText },
                  { id: "project_assist", label: "🏗️ Авто-Агент Сайта", icon: Bot },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                    mode === m.id
                      ? m.id === "image"
                        ? "bg-gradient-to-r from-pink-600 to-violet-600 text-white shadow-md shadow-pink-600/20"
                        : "nexora-gradient-bg text-white shadow-md shadow-violet-600/20"
                      : "bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-white/15"
                  }`}
                >
                  <span>{m.label}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAutoSpeakReply(!autoSpeakReply)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 border cursor-pointer transition ${
                  autoSpeakReply
                    ? "bg-violet-500/20 border-violet-500/40 text-violet-300"
                    : "bg-slate-100 dark:bg-white/5 border-transparent text-slate-400"
                }`}
              >
                {autoSpeakReply ? (
                  <Volume2 className="w-3.5 h-3.5 text-violet-400" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" />
                )}
                <span>Авто-озвучка</span>
              </button>

              <select
                aria-label="Скорость озвучки"
                value={speechRate}
                onChange={(e) => setSpeechRate(Number(e.target.value))}
                className="bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-lg px-2 py-1 text-[11px] font-bold"
              >
                <option value={1}>1.0x</option>
                <option value={1.1}>1.1x</option>
                <option value={1.25}>1.25x</option>
                <option value={1.5}>1.5x</option>
              </select>
            </div>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto space-y-5 pr-2 max-h-[460px]">
            {activeMessages.length === 0 ? (
              <div className="h-72 flex flex-col items-center justify-center text-center px-4">
                <div className="w-14 h-14 rounded-2xl nexora-gradient-bg flex items-center justify-center text-white mb-3 shadow-lg shadow-violet-600/30">
                  <Sparkles className="w-7 h-7" />
                </div>
                <h3 className="font-black text-lg mb-1">
                  {currentModelObj.name} готов к работе
                </h3>
                <p className="text-xs text-slate-500 max-w-lg mb-4">
                  {currentModelObj.description}. Все ваши сообщения автоматически сохраняются и никогда не стираются.
                </p>
                <div className="flex flex-wrap justify-center gap-2 max-w-xl">
                  <button
                    type="button"
                    onClick={() =>
                      sendPromptInternal(
                        "Создай картинку: космическая станция будущего над Землёй на закате, 8k photorealistic",
                        "image"
                      )
                    }
                    className="px-3 py-2 rounded-xl bg-pink-500/15 border border-pink-500/30 text-pink-400 text-xs font-bold cursor-pointer hover:bg-pink-500/25"
                  >
                    🎨 Создать 8K картинку
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      sendPromptInternal(
                        "Создай заметку на завтра: Провести встречу с командой и проверить отчёт",
                        "chat"
                      )
                    }
                    className="px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-bold cursor-pointer hover:bg-emerald-500/25"
                  >
                    📱 Создать заметку с уведомлением
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      sendPromptInternal("Привет! Покажи, что ты умеешь.", "chat")
                    }
                    className="px-3 py-2 rounded-xl bg-violet-500/15 border border-violet-500/30 text-violet-400 text-xs font-bold cursor-pointer hover:bg-violet-500/25"
                  >
                    ⚡ Быстрый тест (0.1 сек)
                  </button>
                </div>
              </div>
            ) : (
              activeMessages.map((msg) => {
                const isUser = msg.role === "user";
                const studioPrompt = !isUser
                  ? extractStudioPromptFromMessage(msg)
                  : null;
                const renderedArts = studioPrompt
                  ? canvasCache[msg.id] || []
                  : [];
                const displayText = !isUser
                  ? msg.content
                      .replace(/\[IMAGE_STUDIO:[^\]]+\]/g, "")
                      .replace(/!\[[^\]]*\]\((https?:\/\/[^)]+)\)/g, "")
                      .trim()
                  : msg.content;
                const isSpeakingThis = speakingMsgId === msg.id;
                const isCopied = copiedMsgId === msg.id;
                const isSavedNote = savedNoteMsgId === msg.id;

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      isUser ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-3xl rounded-2xl p-4 text-sm leading-relaxed whitespace-pre-wrap ${
                        isUser
                          ? "nexora-gradient-bg text-white shadow-md shadow-violet-600/20"
                          : "bg-slate-100 dark:bg-white/[0.05] border border-slate-200 dark:border-white/10"
                      }`}
                    >
                      {!isUser && (
                        <div className="flex items-center justify-between gap-2 mb-2 pb-1.5 border-b border-slate-200/70 dark:border-white/10 text-[11px] font-bold text-violet-400">
                          <span className="flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5" />
                            {currentModelObj.name}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            NEXORA AI
                          </span>
                        </div>
                      )}

                      {msg.attachmentName && (
                        <div className="mb-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-black/20 text-xs font-semibold">
                          <Paperclip className="w-3 h-3" />
                          <span>{msg.attachmentName}</span>
                        </div>
                      )}

                      <div>{displayText}</div>

                      {/* Rendered AI Studio HD Images */}
                      {renderedArts.length > 0 && (
                        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {renderedArts.map((artDataUrl, idx) => (
                            <div
                              key={idx}
                              className="rounded-xl overflow-hidden border border-violet-500/40 bg-slate-950 relative group shadow-lg"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={artDataUrl}
                                alt={`AI Render ${idx + 1}`}
                                className="w-full h-64 object-cover"
                              />
                              <div className="p-2.5 flex items-center justify-between bg-black/80 text-white text-xs">
                                <span className="font-bold text-[11px] text-pink-300">
                                  🎨 HD 1024×1024 Вариант #{idx + 1}
                                </span>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setFullscreenImg(artDataUrl)}
                                    className="px-2.5 py-1 rounded bg-white/15 hover:bg-white/25 flex items-center gap-1 cursor-pointer font-semibold"
                                  >
                                    <Maximize2 className="w-3 h-3" />
                                    <span>Открыть</span>
                                  </button>
                                  <a
                                    href={artDataUrl}
                                    download={`nexora-hd-art-${idx + 1}.png`}
                                    className="px-2.5 py-1 rounded nexora-gradient-bg font-bold flex items-center gap-1"
                                  >
                                    <Download className="w-3 h-3" />
                                    <span>Скачать HD</span>
                                  </a>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Executed Agent Actions Badges */}
                      {msg.executedActions && msg.executedActions.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-emerald-500/30 space-y-2">
                          {msg.executedActions.map((act, i) => (
                            <div
                              key={i}
                              className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-between gap-3 text-xs"
                            >
                              <div>
                                <p className="font-bold text-emerald-400">
                                  ⚡ {act.title}
                                </p>
                                <p className="text-[11px] text-slate-400 dark:text-slate-300">
                                  {act.details}
                                </p>
                              </div>
                              <Link
                                href={act.link}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-[11px] flex items-center gap-1 shrink-0"
                              >
                                <span>Открыть</span>
                                <ExternalLink className="w-3 h-3" />
                              </Link>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* ChatGPT-style Action Bar Below Assistant Response */}
                    {!isUser && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 px-1">
                        <button
                          type="button"
                          onClick={() => speakMessage(msg.id, msg.content)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer ${
                            isSpeakingThis
                              ? "bg-violet-600 text-white animate-pulse"
                              : "bg-slate-200/80 dark:bg-white/[0.06] hover:bg-violet-500/20 text-slate-600 dark:text-slate-300"
                          }`}
                        >
                          {isSpeakingThis ? (
                            <>
                              <VolumeX className="w-3.5 h-3.5" />
                              <span>Остановить озвучку</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3.5 h-3.5 text-violet-400" />
                              <span>🔊 Прослушать ответ</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopyMessage(msg.id, msg.content)}
                          className="px-2.5 py-1 rounded-lg bg-slate-200/80 dark:bg-white/[0.06] hover:bg-violet-500/20 text-slate-600 dark:text-slate-300 text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span className="text-emerald-400">Скопировано!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Копировать</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleSaveToNotes(msg.id, msg.content)}
                          className="px-2.5 py-1 rounded-lg bg-slate-200/80 dark:bg-white/[0.06] hover:bg-emerald-500/20 text-slate-600 dark:text-slate-300 text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer"
                        >
                          {isSavedNote ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span className="text-emerald-400">В заметках!</span>
                            </>
                          ) : (
                            <>
                              <BookmarkPlus className="w-3.5 h-3.5 text-emerald-400" />
                              <span>В заметки</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDownloadMessageFile(msg.content, "md")}
                          className="px-2.5 py-1 rounded-lg bg-slate-200/80 dark:bg-white/[0.06] hover:bg-blue-500/20 text-slate-600 dark:text-slate-300 text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5 text-blue-400" />
                          <span>Скачать файл</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {sending && (
              <div className="flex items-center gap-2 text-xs font-bold text-violet-400 px-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{currentModelObj.name} выполняет задачу...</span>
              </div>
            )}

            {errorBanner && (
              <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-500 text-xs flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{errorBanner}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setErrorBanner(null)}
                  className="p-1"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Interactive File Statistics Panel when user attaches a file */}
          {attachmentName && (
            <div className="mt-3 p-3.5 rounded-2xl bg-violet-600/10 border border-violet-500/30 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-violet-400">
                  <BarChart3 className="w-4 h-4" />
                  <span>Прикреплён файл: {attachmentName}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      sendPromptInternal(
                        `Проанализируй прикреплённый файл ${attachmentName}, построй полную статистику, выдели главные выводы и сам сохрани отчёт в заметки!`,
                        "summarize"
                      )
                    }
                    className="px-3 py-1.5 rounded-xl nexora-gradient-bg text-white text-xs font-bold flex items-center gap-1.5 shadow-md cursor-pointer"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>🤖 Пусть ИИ сам сделает статистику и заметку (1 клик)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAttachmentName(null);
                      setAttachmentContent(null);
                      setLocalStats(null);
                    }}
                    className="p-1 text-slate-400 hover:text-rose-400"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {localStats && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1 text-[11px]">
                  <div className="p-2 rounded-lg bg-black/20">
                    <span className="text-slate-400 block">Строк / Записей</span>
                    <span className="font-black text-sm">{localStats.lines}</span>
                  </div>
                  <div className="p-2 rounded-lg bg-black/20">
                    <span className="text-slate-400 block">Слов</span>
                    <span className="font-black text-sm">{localStats.words}</span>
                  </div>
                  <div className="p-2 rounded-lg bg-black/20">
                    <span className="text-slate-400 block">Чисел найдено</span>
                    <span className="font-black text-sm text-violet-400">
                      {localStats.numbersFound}
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-black/20">
                    <span className="text-slate-400 block">Сумма чисел</span>
                    <span className="font-black text-sm text-emerald-400">
                      {localStats.sum}
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-black/20">
                    <span className="text-slate-400 block">Среднее (Мин/Макс)</span>
                    <span className="font-black text-xs">
                      {localStats.avg} ({localStats.min}..{localStats.max})
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Input Composer */}
          <form
            onSubmit={handleSendMessage}
            className="mt-4 pt-4 border-t border-slate-200 dark:border-white/10"
          >
            <div className="flex items-end gap-2.5">
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,.json,.csv,.tsv,.ts,.js,.py,.html,.log,.xml"
                onChange={handleFileAttach}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-3 rounded-xl bg-slate-200 dark:bg-white/10 border border-slate-300 dark:border-white/15 hover:border-violet-500 transition shrink-0 cursor-pointer"
                title="Прикрепить файл для автоматической статистики и анализа"
              >
                <Paperclip className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={toggleVoiceInput}
                className={`p-3 rounded-xl border transition shrink-0 cursor-pointer flex items-center gap-1.5 ${
                  isListening
                    ? "bg-rose-500 text-white border-rose-400 animate-pulse shadow-lg shadow-rose-500/30"
                    : "bg-slate-200 dark:bg-white/10 border-slate-300 dark:border-white/15 hover:border-violet-500"
                }`}
                title="Голосовое управление и голосовой ввод"
              >
                {isListening ? (
                  <MicOff className="w-4 h-4" />
                ) : (
                  <Mic className="w-4 h-4 text-violet-400" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setMode(mode === "image" ? "chat" : "image")}
                className={`p-3 rounded-xl border transition shrink-0 cursor-pointer ${
                  mode === "image"
                    ? "bg-pink-600 text-white border-pink-400 shadow-lg shadow-pink-600/30"
                    : "bg-slate-200 dark:bg-white/10 border-slate-300 dark:border-white/15 hover:border-pink-500"
                }`}
                title="Режим генерации картинок HD"
              >
                <ImageIcon className="w-4 h-4" />
              </button>

              <textarea
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendPromptInternal();
                  }
                }}
                placeholder={
                  isListening
                    ? "🎙️ Говорите... Голосовое управление активно"
                    : mode === "image"
                    ? "Опишите картинку или фото, которое нужно сгенерировать в HD..."
                    : `${currentModelObj.name}: задайте вопрос, прикрепите файл или поручите создать заметку/проект...`
                }
                className="flex-1 p-3 rounded-xl border text-sm focus:outline-none focus:border-violet-500 resize-none"
              />

              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="px-5 py-3 rounded-xl nexora-gradient-bg text-white font-bold text-sm shadow-lg shadow-violet-600/25 hover:opacity-95 transition flex items-center gap-2 disabled:opacity-60 shrink-0 cursor-pointer"
              >
                {sending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span className="hidden sm:inline">{t.ai.sendBtn}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Fullscreen Image Lightbox Modal */}
      {fullscreenImg && (
        <div
          onClick={() => setFullscreenImg(null)}
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-4xl w-full bg-slate-900 rounded-2xl overflow-hidden border border-white/15 shadow-2xl"
          >
            <div className="p-3 flex items-center justify-between border-b border-white/10">
              <span className="text-xs font-bold text-white">
                🎨 Просмотр сгенерированного изображения HD (1024×1024)
              </span>
              <div className="flex items-center gap-2">
                <a
                  href={fullscreenImg}
                  download="nexora-hd-image.png"
                  className="px-3 py-1 rounded-lg nexora-gradient-bg text-white text-xs font-bold"
                >
                  Скачать PNG (1024×1024)
                </a>
                <button
                  type="button"
                  onClick={() => setFullscreenImg(null)}
                  className="p-1 text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={fullscreenImg}
              alt="Fullscreen AI Render"
              className="w-full max-h-[80vh] object-contain bg-black"
            />
          </div>
        </div>
      )}
    </div>
  );
}
