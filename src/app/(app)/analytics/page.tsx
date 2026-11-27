"use client";

import React, { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  BarChart3,
  CheckCircle2,
  TrendingUp,
  FolderKanban,
  Activity,
  Loader2,
} from "lucide-react";
import { useApp } from "@/components/providers";

interface AnalyticsData {
  summary: {
    totalProjects: number;
    activeProjects: number;
    completedProjects: number;
    totalTasks: number;
    completedTasks: number;
    inProgressTasks: number;
    todoTasks: number;
    reviewTasks: number;
    completionRate: number;
    totalNotes: number;
    totalFiles: number;
  };
  dailyStats: {
    date: string;
    label: string;
    completedTasks: number;
    createdTasks: number;
    notesUpdated: number;
    aiInteractions: number;
    productivityScore: number;
  }[];
  projectProgress: {
    id: string;
    name: string;
    color: string;
    status: string;
    totalTasks: number;
    completedTasks: number;
    progress: number;
  }[];
  priorityDistribution: {
    name: string;
    value: number;
    color: string;
  }[];
  statusDistribution: {
    name: string;
    value: number;
    color: string;
  }[];
}

export default function AnalyticsPage() {
  const { t } = useApp();
  const [range, setRange] = useState<"week" | "month">("week");
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/analytics?range=${range}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, [range]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black flex items-center gap-3">
            <BarChart3 className="w-8 h-8 text-violet-500" />
            <span>{t.analytics.title}</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t.analytics.subtitle}
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-slate-200 dark:bg-white/5 border border-slate-300 dark:border-white/10 self-start">
          <button
            type="button"
            onClick={() => setRange("week")}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
              range === "week"
                ? "nexora-gradient-bg text-white"
                : "text-slate-500"
            }`}
          >
            {t.analytics.week}
          </button>
          <button
            type="button"
            onClick={() => setRange("month")}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
              range === "month"
                ? "nexora-gradient-bg text-white"
                : "text-slate-500"
            }`}
          >
            {t.analytics.month}
          </button>
        </div>
      </div>

      {loading || !data ? (
        <div className="py-20 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-violet-500" />
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="nexora-card p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-slate-500 font-semibold">
                  Выполненные задачи
                </span>
                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              </div>
              <div className="text-3xl font-black">
                {data.summary.completedTasks} / {data.summary.totalTasks}
              </div>
              <div className="text-xs text-emerald-500 mt-2 font-semibold">
                Конверсия закрытия: {data.summary.completionRate}%
              </div>
            </div>

            <div className="nexora-card p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-slate-500 font-semibold">
                  Прогресс проектов
                </span>
                <FolderKanban className="w-5 h-5 text-violet-500" />
              </div>
              <div className="text-3xl font-black">
                {data.summary.activeProjects} активных
              </div>
              <div className="text-xs text-slate-400 mt-2">
                Всего проектов: {data.summary.totalProjects}
              </div>
            </div>

            <div className="nexora-card p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-slate-500 font-semibold">
                  Индекс продуктивности
                </span>
                <TrendingUp className="w-5 h-5 text-blue-500" />
              </div>
              <div className="text-3xl font-black">
                {data.dailyStats.reduce((s, d) => s + d.productivityScore, 0)} pts
              </div>
              <div className="text-xs text-blue-400 mt-2">
                На основе реальных действий в БД
              </div>
            </div>

            <div className="nexora-card p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-slate-500 font-semibold">
                  База знаний и файлы
                </span>
                <Activity className="w-5 h-5 text-purple-500" />
              </div>
              <div className="text-3xl font-black">
                {data.summary.totalNotes + data.summary.totalFiles}
              </div>
              <div className="text-xs text-slate-400 mt-2">
                Заметок: {data.summary.totalNotes} • Файлов: {data.summary.totalFiles}
              </div>
            </div>
          </div>

          {/* Charts Row 1: Productivity AreaChart + Daily Tasks BarChart */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="nexora-card p-6">
              <h2 className="text-base font-bold mb-1">
                Динамика продуктивности пользователя
              </h2>
              <p className="text-xs text-slate-500 mb-6">
                Агрегированный индекс активности (задачи, заметки и сессии AI)
              </p>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.dailyStats}>
                    <defs>
                      <linearGradient id="prodGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.5} />
                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                    <YAxis stroke="#94a3b8" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#11141d",
                        borderColor: "rgba(255,255,255,0.1)",
                        borderRadius: "12px",
                        fontSize: "12px",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="productivityScore"
                      name="Индекс продуктивности"
                      stroke="#8b5cf6"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#prodGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="nexora-card p-6">
              <h2 className="text-base font-bold mb-1">
                Созданные и выполненные задачи по дням
              </h2>
              <p className="text-xs text-slate-500 mb-6">
                Сравнение входящего потока задач и закрытых позиций
              </p>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.dailyStats}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                    <YAxis stroke="#94a3b8" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#11141d",
                        borderColor: "rgba(255,255,255,0.1)",
                        borderRadius: "12px",
                        fontSize: "12px",
                      }}
                    />
                    <Bar
                      dataKey="createdTasks"
                      name="Создано задач"
                      fill="#3b82f6"
                      radius={[6, 6, 0, 0]}
                    />
                    <Bar
                      dataKey="completedTasks"
                      name="Выполнено задач"
                      fill="#10b981"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Charts Row 2: Project Progress Breakdown + Status Pie */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 nexora-card p-6">
              <h2 className="text-base font-bold mb-4">Прогресс выполнения проектов</h2>
              {data.projectProgress.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">
                  Проектов пока нет
                </p>
              ) : (
                <div className="space-y-4">
                  {data.projectProgress.map((proj) => (
                    <div key={proj.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold">{proj.name}</span>
                        <span className="text-slate-400">
                          {proj.completedTasks}/{proj.totalTasks} задач ({proj.progress}%)
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full nexora-gradient-bg"
                          style={{ width: `${proj.progress}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="nexora-card p-6">
              <h2 className="text-base font-bold mb-2">Распределение по статусам</h2>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.statusDistribution}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={48}
                      outerRadius={76}
                      paddingAngle={4}
                    >
                      {data.statusDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#11141d",
                        borderColor: "rgba(255,255,255,0.1)",
                        borderRadius: "12px",
                        fontSize: "12px",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs mt-2">
                {data.statusDistribution.map((s) => (
                  <div key={s.name} className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: s.color }}
                    />
                    <span className="text-slate-400 truncate">
                      {s.name}: <b>{s.value}</b>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
