"use client";

import React, { useEffect, useState } from "react";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Edit3,
  Clock,
  Bell,
  Link2,
  X,
} from "lucide-react";
import { useApp } from "@/components/providers";

interface CalendarEvent {
  id: string;
  title: string;
  description: string;
  startTime: string;
  endTime: string;
  allDay: boolean;
  reminderMinutes: number | null;
  color: string;
  taskId: string | null;
}

interface TaskRef {
  id: string;
  title: string;
  dueDate: string | null;
}

export default function CalendarPage() {
  const { t } = useApp();
  const [view, setView] = useState<"month" | "week" | "day">("month");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [tasks, setTasks] = useState<TaskRef[]>([]);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [reminderMinutes, setReminderMinutes] = useState(30);
  const [color, setColor] = useState("#8b5cf6");
  const [taskId, setTaskId] = useState<string>("");

  const loadCalendar = async () => {
    const [eRes, tRes] = await Promise.all([
      fetch("/api/calendar"),
      fetch("/api/tasks"),
    ]);
    if (eRes.ok) {
      const eData = await eRes.json();
      setEvents(eData.events || []);
    }
    if (tRes.ok) {
      const tData = await tRes.json();
      setTasks(tData.tasks || []);
    }
  };

  useEffect(() => {
    loadCalendar();
  }, []);

  const navigatePeriod = (dir: -1 | 1) => {
    const next = new Date(currentDate);
    if (view === "month") next.setMonth(next.getMonth() + dir);
    else if (view === "week") next.setDate(next.getDate() + dir * 7);
    else next.setDate(next.getDate() + dir);
    setCurrentDate(next);
  };

  const openCreateModal = (presetDate?: Date) => {
    const base = presetDate || currentDate;
    const startIso = new Date(
      base.getFullYear(),
      base.getMonth(),
      base.getDate(),
      10,
      0
    )
      .toISOString()
      .slice(0, 16);
    const endIso = new Date(
      base.getFullYear(),
      base.getMonth(),
      base.getDate(),
      11,
      0
    )
      .toISOString()
      .slice(0, 16);

    setEditingEvent(null);
    setTitle("");
    setDescription("");
    setStartTime(startIso);
    setEndTime(endIso);
    setReminderMinutes(30);
    setColor("#8b5cf6");
    setTaskId("");
    setModalOpen(true);
  };

  const openEditModal = (ev: CalendarEvent) => {
    setEditingEvent(ev);
    setTitle(ev.title);
    setDescription(ev.description);
    setStartTime(new Date(ev.startTime).toISOString().slice(0, 16));
    setEndTime(new Date(ev.endTime).toISOString().slice(0, 16));
    setReminderMinutes(ev.reminderMinutes ?? 30);
    setColor(ev.color);
    setTaskId(ev.taskId || "");
    setModalOpen(true);
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      title,
      description,
      startTime: new Date(startTime).toISOString(),
      endTime: new Date(endTime).toISOString(),
      reminderMinutes,
      color,
      taskId: taskId || null,
    };

    const res = editingEvent
      ? await fetch(`/api/calendar/${editingEvent.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
      : await fetch("/api/calendar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

    if (res.ok) {
      setModalOpen(false);
      await loadCalendar();
    }
  };

  const handleDeleteEvent = async (id: string) => {
    const res = await fetch(`/api/calendar/${id}`, { method: "DELETE" });
    if (res.ok) {
      setModalOpen(false);
      await loadCalendar();
    }
  };

  // Generate Month Grid days
  const getMonthDays = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDayOfMonth = new Date(year, month, 1);
    const startOffset = (firstDayOfMonth.getDay() + 6) % 7; // Monday = 0
    const startDate = new Date(year, month, 1 - startOffset);

    const days: Date[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      days.push(d);
    }
    return days;
  };

  // Generate Week days
  const getWeekDays = () => {
    const startOffset = (currentDate.getDay() + 6) % 7;
    const monday = new Date(currentDate);
    monday.setDate(currentDate.getDate() - startOffset);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return d;
    });
  };

  const eventsOnDate = (d: Date) => {
    const key = d.toISOString().slice(0, 10);
    return events.filter(
      (ev) => new Date(ev.startTime).toISOString().slice(0, 10) === key
    );
  };

  const tasksOnDate = (d: Date) => {
    const key = d.toISOString().slice(0, 10);
    return tasks.filter(
      (tk) => tk.dueDate && new Date(tk.dueDate).toISOString().slice(0, 10) === key
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black flex items-center gap-3">
            <CalendarIcon className="w-8 h-8 text-violet-500" />
            <span>{t.calendar.title}</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t.calendar.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => openCreateModal()}
          className="px-4 py-2.5 rounded-xl nexora-gradient-bg text-white text-xs font-bold shadow-lg shadow-violet-600/25 flex items-center gap-2 self-start"
        >
          <Plus className="w-4 h-4" />
          <span>{t.calendar.newEvent}</span>
        </button>
      </div>

      {/* Controls Bar */}
      <div className="nexora-card p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigatePeriod(-1)}
            className="p-2 rounded-xl bg-slate-100 dark:bg-white/5 hover:border-violet-500 border border-transparent"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setCurrentDate(new Date())}
            className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/5 text-xs font-bold"
          >
            {t.calendar.today}
          </button>
          <button
            type="button"
            onClick={() => navigatePeriod(1)}
            className="p-2 rounded-xl bg-slate-100 dark:bg-white/5 hover:border-violet-500 border border-transparent"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <h2 className="text-base sm:text-lg font-black capitalize ml-2">
            {currentDate.toLocaleDateString("ru-RU", {
              month: "long",
              year: "numeric",
              ...(view === "day" ? { day: "numeric" } : {}),
            })}
          </h2>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10">
          {(["day", "week", "month"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setView(mode)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                view === mode
                  ? "nexora-gradient-bg text-white"
                  : "text-slate-500"
              }`}
            >
              {mode === "day"
                ? t.calendar.day
                : mode === "week"
                ? t.calendar.week
                : t.calendar.month}
            </button>
          ))}
        </div>
      </div>

      {/* Calendar Views */}
      {view === "month" && (
        <div className="nexora-card overflow-hidden">
          <div className="grid grid-cols-7 border-b border-slate-200 dark:border-white/10 bg-slate-100/50 dark:bg-white/[0.02]">
            {["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map((dayName) => (
              <div
                key={dayName}
                className="py-3 text-center text-xs font-bold uppercase text-slate-400"
              >
                {dayName}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7">
            {getMonthDays().map((d, idx) => {
              const isCurrentMonth = d.getMonth() === currentDate.getMonth();
              const isToday =
                d.toISOString().slice(0, 10) ===
                new Date().toISOString().slice(0, 10);
              const dayEvents = eventsOnDate(d);
              const dayTasks = tasksOnDate(d);

              return (
                <div
                  key={idx}
                  onClick={() => openCreateModal(d)}
                  className={`min-h-[110px] p-2 border-b border-r border-slate-200/70 dark:border-white/5 cursor-pointer hover:bg-violet-500/5 transition ${
                    !isCurrentMonth ? "opacity-40" : ""
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span
                      className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center ${
                        isToday ? "nexora-gradient-bg text-white" : ""
                      }`}
                    >
                      {d.getDate()}
                    </span>
                  </div>

                  <div className="space-y-1">
                    {dayEvents.map((ev) => (
                      <div
                        key={ev.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditModal(ev);
                        }}
                        className="px-2 py-1 rounded-md text-[10px] font-bold text-white truncate"
                        style={{ backgroundColor: ev.color }}
                      >
                        {ev.title}
                      </div>
                    ))}
                    {dayTasks.map((tk) => (
                      <div
                        key={tk.id}
                        className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-500/15 text-emerald-400 truncate"
                      >
                        ✓ {tk.title}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {view === "week" && (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
          {getWeekDays().map((d) => {
            const dayEvents = eventsOnDate(d);
            const dayTasks = tasksOnDate(d);
            return (
              <div key={d.toISOString()} className="nexora-card p-4 min-h-[320px]">
                <div className="pb-3 mb-3 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-400">
                    {d.toLocaleDateString("ru-RU", { weekday: "short" })}
                  </span>
                  <span className="text-sm font-black">{d.getDate()}</span>
                </div>
                <div className="space-y-2">
                  {dayEvents.map((ev) => (
                    <div
                      key={ev.id}
                      onClick={() => openEditModal(ev)}
                      className="p-2.5 rounded-xl text-xs text-white cursor-pointer"
                      style={{ backgroundColor: ev.color }}
                    >
                      <p className="font-bold">{ev.title}</p>
                      <span className="text-[10px] opacity-80">
                        {new Date(ev.startTime).toLocaleTimeString("ru-RU", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  ))}
                  {dayTasks.map((tk) => (
                    <div
                      key={tk.id}
                      className="p-2 rounded-xl text-xs bg-emerald-500/15 text-emerald-400 font-semibold"
                    >
                      Задача: {tk.title}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {view === "day" && (
        <div className="nexora-card p-6 space-y-4">
          <h3 className="text-lg font-bold">
            Расписание на{" "}
            {currentDate.toLocaleDateString("ru-RU", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </h3>

          {eventsOnDate(currentDate).length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              На этот день событий нет. Нажмите «Новое событие», чтобы запланировать встречу.
            </p>
          ) : (
            <div className="space-y-3">
              {eventsOnDate(currentDate).map((ev) => (
                <div
                  key={ev.id}
                  className="p-4 rounded-xl bg-slate-100 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 flex items-center justify-between"
                >
                  <div className="flex items-start gap-3">
                    <span
                      className="w-3 h-10 rounded-full shrink-0"
                      style={{ backgroundColor: ev.color }}
                    />
                    <div>
                      <h4 className="font-bold text-sm">{ev.title}</h4>
                      <p className="text-xs text-slate-500">{ev.description}</p>
                      <div className="flex items-center gap-4 text-[11px] text-slate-400 mt-1">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(ev.startTime).toLocaleTimeString("ru-RU", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}{" "}
                          —{" "}
                          {new Date(ev.endTime).toLocaleTimeString("ru-RU", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                        {ev.reminderMinutes && (
                          <span className="flex items-center gap-1 text-violet-400">
                            <Bell className="w-3 h-3" />
                            Напоминание за {ev.reminderMinutes} мин
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(ev)}
                      className="p-2 rounded-lg hover:bg-white/10"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteEvent(ev.id)}
                      className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Event Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="nexora-card w-full max-w-lg p-6 sm:p-8 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold">
                {editingEvent ? "Редактировать событие" : "Новое событие календаря"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEvent} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">
                  Название события
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Демонстрация релиза..."
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">
                  Описание
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 text-sm resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">
                    Начало
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">
                    Окончание
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">
                    Напоминание (мин)
                  </label>
                  <select
                    value={reminderMinutes}
                    onChange={(e) => setReminderMinutes(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 text-xs"
                  >
                    <option value={10}>За 10 минут</option>
                    <option value={15}>За 15 минут</option>
                    <option value={30}>За 30 минут</option>
                    <option value={60}>За 1 час</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">
                    Привязка к задаче
                  </label>
                  <div className="relative">
                    <Link2 className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <select
                      value={taskId}
                      onChange={(e) => setTaskId(e.target.value)}
                      className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 text-xs"
                    >
                      <option value="">Без привязки</option>
                      {tasks.map((tk) => (
                        <option key={tk.id} value={tk.id}>
                          {tk.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-4">
                {editingEvent ? (
                  <button
                    type="button"
                    onClick={() => handleDeleteEvent(editingEvent.id)}
                    className="px-4 py-2 rounded-xl bg-rose-500/15 text-rose-500 text-xs font-bold"
                  >
                    Удалить
                  </button>
                ) : (
                  <div />
                )}

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-white/10 text-xs font-bold"
                  >
                    Отмена
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl nexora-gradient-bg text-white text-xs font-bold"
                  >
                    Сохранить
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
