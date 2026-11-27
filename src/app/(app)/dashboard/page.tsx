"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  FolderKanban,
  CheckCircle2,
  ListTodo,
  FileText,
  Calendar,
  BrainCircuit,
  FolderOpen,
  BarChart3,
  ArrowRight,
  Plus,
  Clock,
  Sparkles,
  Send,
  Loader2,
} from "lucide-react";
import { useApp } from "@/components/providers";

interface ProjectItem {
  id: string;
  name: string;
  description: string;
  status: string;
  priority: string;
  color: string;
  progress: number;
  totalTasks: number;
  completedTasks: number;
}

interface NoteItem {
  id: string;
  title: string;
  content: string;
  tags: string[];
  updatedAt: string;
}

interface EventItem {
  id: string;
  title: string;
  startTime: string;
  color: string;
}

export default function DashboardPage() {
  const { user, t } = useApp();
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [taskSummary, setTaskSummary] = useState({
    totalTasks: 0,
    completedTasks: 0,
    inProgressTasks: 0,
    completionRate: 0,
  });

  // Mini AI Quick Assistant state
  const [quickPrompt, setQuickPrompt] = useState("");
  const [quickReply, setQuickReply] = useState("");
  const [quickError, setQuickError] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    async function loadDashboard() {
      setLoading(true);
      try {
        const [projRes, notesRes, calRes, anaRes] = await Promise.all([
          fetch("/api/projects"),
          fetch("/api/notes"),
          fetch("/api/calendar"),
          fetch("/api/analytics"),
        ]);

        if (projRes.ok) {
          const d = await projRes.json();
          setProjects(d.projects || []);
        }
        if (notesRes.ok) {
          const d = await notesRes.json();
          setNotes(d.notes || []);
        }
        if (calRes.ok) {
          const d = await calRes.json();
          setEvents(d.events || []);
        }
        if (anaRes.ok) {
          const d = await anaRes.json();
          if (d.summary) {
            setTaskSummary({
              totalTasks: d.summary.totalTasks,
              completedTasks: d.summary.completedTasks,
              inProgressTasks: d.summary.inProgressTasks,
              completionRate: d.summary.completionRate,
            });
          }
        }
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
  }, []);

  const handleQuickAiAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickPrompt.trim()) return;
    setAiLoading(true);
    setQuickReply("");
    setQuickError("");

    try {
      const res = await fetch("/api/ai/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: quickPrompt }),
      });
      const data = await res.json();
      if (!res.ok) {
        setQuickError(data.error || "Ошибка обращения к AI");
      } else {
        setQuickReply(data.summary);
      }
    } catch {
      setQuickError("Ошибка соединения с сервером AI");
    } finally {
      setAiLoading(false);
    }
  };

  const quickTools = [
    {
      href: "/projects",
      title: t.nav.projects,
      desc: t.projects.subtitle,
      icon: FolderKanban,
      color: "text-violet-500",
    },
    {
      href: "/notes",
      title: t.nav.notes,
      desc: t.notes.subtitle,
      icon: FileText,
      color: "text-blue-500",
    },
    {
      href: "/calendar",
      title: t.nav.calendar,
      desc: t.calendar.subtitle,
      icon: Calendar,
      color: "text-purple-500",
    },
    {
      href: "/files",
      title: t.nav.files,
      desc: t.files.subtitle,
      icon: FolderOpen,
      color: "text-sky-500",
    },
    {
      href: "/analytics",
      title: t.nav.analytics,
      desc: t.analytics.subtitle,
      icon: BarChart3,
      color: "text-emerald-500",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Greeting Banner */}
      <div className="nexora-card p-6 sm:p-8 relative overflow-hidden">
        <div className="pointer-events-none absolute -right-20 -top-20 w-72 h-72 rounded-full bg-violet-600/20 blur-3xl" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-violet-500 mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>NEXORA Command Center</span>
            </span>
            <h1 className="text-2xl sm:text-4xl font-black">
              {t.dashboard.welcome}, {user?.name || "Architect"}!
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              {t.dashboard.subtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/projects"
              className="px-4 py-2.5 rounded-xl nexora-gradient-bg text-white text-xs font-bold shadow-lg shadow-violet-600/25 flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>{t.dashboard.createTaskBtn}</span>
            </Link>
            <Link
              href="/ai"
              className="px-4 py-2.5 rounded-xl bg-slate-200 dark:bg-white/10 hover:bg-slate-300 dark:hover:bg-white/15 text-xs font-bold flex items-center gap-2 transition"
            >
              <BrainCircuit className="w-4 h-4 text-violet-500" />
              <span>{t.dashboard.openAi}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Statistics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="nexora-card p-6">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
              {t.dashboard.activeProjects}
            </span>
            <FolderKanban className="w-5 h-5 text-violet-500" />
          </div>
          <div className="text-3xl font-black">{projects.length}</div>
        </div>

        <div className="nexora-card p-6">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
              {t.dashboard.totalTasks}
            </span>
            <ListTodo className="w-5 h-5 text-blue-500" />
          </div>
          <div className="text-3xl font-black">{taskSummary.totalTasks}</div>
        </div>

        <div className="nexora-card p-6">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
              {t.dashboard.completedTasks}
            </span>
            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
          </div>
          <div className="text-3xl font-black">{taskSummary.completedTasks}</div>
          <div className="text-xs text-emerald-500 mt-1 font-bold">
            {taskSummary.completionRate}%
          </div>
        </div>

        <div className="nexora-card p-6">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
              {t.dashboard.savedNotes}
            </span>
            <FileText className="w-5 h-5 text-purple-500" />
          </div>
          <div className="text-3xl font-black">{notes.length}</div>
        </div>
      </div>

      {/* Main Grid: Active Projects + Embedded AI Assistant */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active Projects List */}
        <div className="lg:col-span-2 nexora-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <FolderKanban className="w-5 h-5 text-violet-500" />
                <span>{t.dashboard.activeProjects}</span>
              </h2>
              <Link
                href="/projects"
                className="text-xs font-bold text-violet-500 hover:underline flex items-center gap-1"
              >
                <span>{t.dashboard.allProjectsLink}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {loading ? (
              <div className="py-12 flex justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-violet-500" />
              </div>
            ) : projects.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500">
                {t.dashboard.noProjects}
              </div>
            ) : (
              <div className="space-y-4">
                {projects.slice(0, 4).map((p) => (
                  <div
                    key={p.id}
                    className="p-4 rounded-xl bg-slate-100 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: p.color }}
                        />
                        <h3 className="font-bold text-sm">{p.name}</h3>
                      </div>
                      <span className="text-xs font-bold text-violet-500">
                        {p.progress}%
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-1 mb-3">
                      {p.description}
                    </p>
                    <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full nexora-gradient-bg rounded-full transition-all"
                        style={{ width: `${p.progress}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* AI Assistant Quick Widget */}
        <div className="nexora-card p-6 flex flex-col justify-between border-violet-500/30">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl nexora-gradient-bg flex items-center justify-center text-white">
                  <BrainCircuit className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold">{t.dashboard.aiWidgetTitle}</h2>
                  <span className="text-[11px] text-emerald-500 font-bold">
                    {t.ai.engineActive}
                  </span>
                </div>
              </div>
              <Link
                href="/ai"
                className="text-xs font-bold text-violet-500 hover:underline"
              >
                {t.dashboard.openAi} &rarr;
              </Link>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 mb-4">
              {t.dashboard.aiWidgetSubtitle}
            </p>

            <form onSubmit={handleQuickAiAsk} className="space-y-3">
              <textarea
                rows={3}
                value={quickPrompt}
                onChange={(e) => setQuickPrompt(e.target.value)}
                placeholder={t.dashboard.aiPlaceholder}
                className="w-full p-3 rounded-xl border text-xs focus:outline-none focus:border-violet-500 resize-none"
              />
              <button
                type="submit"
                disabled={aiLoading}
                className="w-full py-2.5 rounded-xl nexora-gradient-bg text-white text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {aiLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>{t.dashboard.runAiBtn}</span>
                  </>
                )}
              </button>
            </form>

            {quickError && (
              <div className="mt-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-500 text-xs">
                {quickError}
              </div>
            )}

            {quickReply && (
              <div className="mt-4 p-3 rounded-xl bg-violet-500/10 border border-violet-500/30 text-xs leading-relaxed max-h-48 overflow-y-auto whitespace-pre-wrap">
                {quickReply}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Grid: Recent Notes, Upcoming Events, Quick Access Tools */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Notes */}
        <div className="nexora-card p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-bold flex items-center gap-2">
              <FileText className="w-4 h-4 text-purple-500" />
              <span>{t.dashboard.recentNotes}</span>
            </h2>
            <Link href="/notes" className="text-xs font-bold text-violet-500 hover:underline">
              {t.dashboard.openEditorLink}
            </Link>
          </div>
          {notes.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">{t.dashboard.noNotes}</p>
          ) : (
            <div className="space-y-3">
              {notes.slice(0, 3).map((n) => (
                <Link
                  key={n.id}
                  href="/notes"
                  className="block p-3.5 rounded-xl bg-slate-100 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 hover:border-violet-500/40 transition"
                >
                  <h3 className="text-xs font-bold mb-1 truncate">{n.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                    {n.content}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Events */}
        <div className="nexora-card p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-bold flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-500" />
              <span>{t.dashboard.upcomingEvents}</span>
            </h2>
            <Link href="/calendar" className="text-xs font-bold text-violet-500 hover:underline">
              {t.nav.calendar}
            </Link>
          </div>
          {events.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">{t.dashboard.noEvents}</p>
          ) : (
            <div className="space-y-3">
              {events.slice(0, 3).map((ev) => (
                <div
                  key={ev.id}
                  className="p-3.5 rounded-xl bg-slate-100 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 flex items-start gap-3"
                >
                  <div
                    className="w-2.5 h-8 rounded-full shrink-0 mt-0.5"
                    style={{ backgroundColor: ev.color }}
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-xs font-bold truncate">{ev.title}</h3>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-1">
                      <Clock className="w-3 h-3" />
                      <span>
                        {new Date(ev.startTime).toLocaleString("ru-RU", {
                          day: "2-digit",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Access Tools */}
        <div className="nexora-card p-6">
          <h2 className="text-base font-bold mb-5">{t.dashboard.quickTools}</h2>
          <div className="space-y-2.5">
            {quickTools.map((tool) => {
              const Icon = tool.icon;
              return (
                <Link
                  key={tool.href}
                  href={tool.href}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-100 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 hover:border-violet-500/40 transition group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${tool.color}`} />
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{tool.title}</p>
                      <p className="text-[11px] text-slate-500 truncate">{tool.desc}</p>
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
