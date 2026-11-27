"use client";

import React, { useEffect, useState } from "react";
import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
  useDraggable,
} from "@dnd-kit/core";
import {
  FolderKanban,
  Plus,
  Search,
  Trash2,
  Edit3,
  Calendar,
  CheckCircle2,
  LayoutGrid,
  Columns3,
  GripVertical,
  X,
  Loader2,
} from "lucide-react";
import { useApp } from "@/components/providers";

interface Project {
  id: string;
  name: string;
  description: string;
  status: "planning" | "active" | "on_hold" | "completed";
  priority: "low" | "medium" | "high" | "urgent";
  color: string;
  dueDate: string | null;
  totalTasks: number;
  completedTasks: number;
  progress: number;
}

interface Task {
  id: string;
  projectId: string | null;
  title: string;
  description: string;
  status: "todo" | "in_progress" | "review" | "done";
  priority: "low" | "medium" | "high" | "urgent";
  dueDate: string | null;
  position: number;
}

const KANBAN_COLUMNS: {
  id: Task["status"];
  title: string;
  accent: string;
}[] = [
  { id: "todo", title: "К выполнению", accent: "border-slate-500" },
  { id: "in_progress", title: "В работе", accent: "border-blue-500" },
  { id: "review", title: "На проверке", accent: "border-purple-500" },
  { id: "done", title: "Готово", accent: "border-emerald-500" },
];

function KanbanTaskCard({
  task,
  projectName,
  onStatusChange,
  onEdit,
  onDelete,
}: {
  task: Task;
  projectName?: string;
  onStatusChange: (taskId: string, status: Task["status"]) => void;
  onEdit: (task: Task) => void;
  onDelete: (taskId: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task.id,
    data: { task },
  });

  const style = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
      }
    : undefined;

  const priorityColors: Record<Task["priority"], string> = {
    low: "bg-slate-500/15 text-slate-400",
    medium: "bg-blue-500/15 text-blue-400",
    high: "bg-violet-500/15 text-violet-400",
    urgent: "bg-rose-500/15 text-rose-400",
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`p-4 rounded-xl bg-white dark:bg-[#151926] border border-slate-200 dark:border-white/10 shadow-xs space-y-3 transition ${
        isDragging ? "opacity-60 ring-2 ring-violet-500 z-50" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2 min-w-0">
          <button
            type="button"
            {...listeners}
            {...attributes}
            className="mt-0.5 text-slate-400 hover:text-violet-500 cursor-grab active:cursor-grabbing"
            title="Перетащить задачу"
          >
            <GripVertical className="w-4 h-4" />
          </button>
          <h4 className="text-xs font-bold leading-snug break-words">{task.title}</h4>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onEdit(task)}
            className="p-1 text-slate-400 hover:text-violet-400"
            title="Редактировать задачу"
          >
            <Edit3 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(task.id)}
            className="p-1 text-slate-400 hover:text-rose-500"
            title="Удалить задачу"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {task.description && (
        <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
          {task.description}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-white/5 text-[10px]">
        <span
          className={`px-2 py-0.5 rounded-md font-bold uppercase ${
            priorityColors[task.priority]
          }`}
        >
          {task.priority}
        </span>

        {projectName && (
          <span className="text-slate-400 truncate max-w-[120px]">{projectName}</span>
        )}

        {task.dueDate && (
          <span className="flex items-center gap-1 text-slate-400">
            <Calendar className="w-3 h-3" />
            {new Date(task.dueDate).toLocaleDateString("ru-RU")}
          </span>
        )}
      </div>

      {/* Quick accessible status switcher in addition to Drag & Drop */}
      <div className="pt-1">
        <select
          aria-label="Статус задачи"
          value={task.status}
          onChange={(e) => onStatusChange(task.id, e.target.value as Task["status"])}
          className="w-full bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg px-2 py-1 text-[11px] font-semibold focus:outline-none focus:border-violet-500"
        >
          <option value="todo">К выполнению</option>
          <option value="in_progress">В работе</option>
          <option value="review">На проверке</option>
          <option value="done">Готово</option>
        </select>
      </div>
    </div>
  );
}

function KanbanColumn({
  id,
  title,
  accent,
  tasks,
  projectsMap,
  onStatusChange,
  onEditTask,
  onDeleteTask,
}: {
  id: Task["status"];
  title: string;
  accent: string;
  tasks: Task[];
  projectsMap: Record<string, string>;
  onStatusChange: (taskId: string, status: Task["status"]) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      className={`nexora-card p-4 flex flex-col min-h-[480px] border-t-4 ${accent} ${
        isOver ? "ring-2 ring-violet-500/60 bg-violet-500/5" : ""
      }`}
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xs font-black uppercase tracking-wider">{title}</h3>
        <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-slate-200 dark:bg-white/10">
          {tasks.length}
        </span>
      </div>

      <div className="space-y-3 flex-1">
        {tasks.length === 0 ? (
          <div className="h-36 rounded-xl border border-dashed border-slate-300 dark:border-white/10 flex items-center justify-center text-xs text-slate-400">
            Перетащите задачу сюда
          </div>
        ) : (
          tasks.map((task) => (
            <KanbanTaskCard
              key={task.id}
              task={task}
              projectName={task.projectId ? projectsMap[task.projectId] : undefined}
              onStatusChange={onStatusChange}
              onEdit={onEditTask}
              onDelete={onDeleteTask}
            />
          ))
        )}
      </div>
    </div>
  );
}

export default function ProjectsPage() {
  const { t } = useApp();
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  const [viewMode, setViewMode] = useState<"kanban" | "projects">("kanban");
  const [search, setSearch] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");

  // Project Modal State
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [projName, setProjName] = useState("");
  const [projDesc, setProjDesc] = useState("");
  const [projStatus, setProjStatus] = useState<Project["status"]>("active");
  const [projPriority, setProjPriority] = useState<Project["priority"]>("medium");
  const [projColor, setProjColor] = useState("#7c3aed");
  const [projDue, setProjDue] = useState("");

  // Task Modal State
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDesc, setTaskDesc] = useState("");
  const [taskStatus, setTaskStatus] = useState<Task["status"]>("todo");
  const [taskPriority, setTaskPriority] = useState<Task["priority"]>("medium");
  const [taskProjectId, setTaskProjectId] = useState<string>("");
  const [taskDue, setTaskDue] = useState("");

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  const loadData = async () => {
    setLoading(true);
    try {
      const [pRes, tRes] = await Promise.all([
        fetch("/api/projects"),
        fetch("/api/tasks"),
      ]);
      if (pRes.ok) {
        const pData = await pRes.json();
        setProjects(pData.projects || []);
      }
      if (tRes.ok) {
        const tData = await tRes.json();
        setTasks(tData.tasks || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const projectsMap = React.useMemo(() => {
    const map: Record<string, string> = {};
    for (const p of projects) {
      map[p.id] = p.name;
    }
    return map;
  }, [projects]);

  const openNewProjectModal = () => {
    setEditingProject(null);
    setProjName("");
    setProjDesc("");
    setProjStatus("active");
    setProjPriority("medium");
    setProjColor("#7c3aed");
    setProjDue("");
    setProjectModalOpen(true);
  };

  const openEditProjectModal = (proj: Project) => {
    setEditingProject(proj);
    setProjName(proj.name);
    setProjDesc(proj.description);
    setProjStatus(proj.status);
    setProjPriority(proj.priority);
    setProjColor(proj.color);
    setProjDue(proj.dueDate ? proj.dueDate.slice(0, 10) : "");
    setProjectModalOpen(true);
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: projName,
      description: projDesc,
      status: projStatus,
      priority: projPriority,
      color: projColor,
      dueDate: projDue || null,
    };

    const res = editingProject
      ? await fetch(`/api/projects/${editingProject.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
      : await fetch("/api/projects", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

    if (res.ok) {
      setProjectModalOpen(false);
      await loadData();
    }
  };

  const handleDeleteProject = async (id: string) => {
    const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
    if (res.ok) {
      await loadData();
    }
  };

  const openNewTaskModal = () => {
    setEditingTask(null);
    setTaskTitle("");
    setTaskDesc("");
    setTaskStatus("todo");
    setTaskPriority("medium");
    setTaskProjectId(
      selectedProjectId !== "all" ? selectedProjectId : projects[0]?.id || ""
    );
    setTaskDue("");
    setTaskModalOpen(true);
  };

  const openEditTaskModal = (task: Task) => {
    setEditingTask(task);
    setTaskTitle(task.title);
    setTaskDesc(task.description);
    setTaskStatus(task.status);
    setTaskPriority(task.priority);
    setTaskProjectId(task.projectId || "");
    setTaskDue(task.dueDate ? task.dueDate.slice(0, 10) : "");
    setTaskModalOpen(true);
  };

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      title: taskTitle,
      description: taskDesc,
      status: taskStatus,
      priority: taskPriority,
      projectId: taskProjectId || null,
      dueDate: taskDue || null,
    };

    const res = editingTask
      ? await fetch(`/api/tasks/${editingTask.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
      : await fetch("/api/tasks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

    if (res.ok) {
      setTaskModalOpen(false);
      await loadData();
    }
  };

  const handleStatusChange = async (taskId: string, newStatus: Task["status"]) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t))
    );
    await fetch(`/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    await loadData();
  };

  const handleDeleteTask = async (taskId: string) => {
    const res = await fetch(`/api/tasks/${taskId}`, { method: "DELETE" });
    if (res.ok) {
      await loadData();
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const taskId = String(active.id);
    const targetStatus = String(over.id) as Task["status"];

    if (["todo", "in_progress", "review", "done"].includes(targetStatus)) {
      const currentTask = tasks.find((t) => t.id === taskId);
      if (currentTask && currentTask.status !== targetStatus) {
        await handleStatusChange(taskId, targetStatus);
      }
    }
  };

  const filteredTasks = tasks.filter((t) => {
    const matchesSearch =
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.description.toLowerCase().includes(search.toLowerCase());
    const matchesProject =
      selectedProjectId === "all" || t.projectId === selectedProjectId;
    const matchesPriority =
      priorityFilter === "all" || t.priority === priorityFilter;
    return matchesSearch && matchesProject && matchesPriority;
  });

  const filteredProjects = projects.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.description.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black flex items-center gap-3">
            <FolderKanban className="w-8 h-8 text-violet-500" />
            <span>{t.projects.title}</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t.projects.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={openNewProjectModal}
            className="px-4 py-2.5 rounded-xl bg-slate-200 dark:bg-white/10 hover:bg-slate-300 dark:hover:bg-white/15 text-xs font-bold flex items-center gap-2 transition"
          >
            <Plus className="w-4 h-4 text-violet-500" />
            <span>{t.projects.newProject}</span>
          </button>
          <button
            type="button"
            onClick={openNewTaskModal}
            className="px-4 py-2.5 rounded-xl nexora-gradient-bg text-white text-xs font-bold shadow-lg shadow-violet-600/25 flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>{t.projects.newTask}</span>
          </button>
        </div>
      </div>

      {/* Filters & View Switcher Bar */}
      <div className="nexora-card p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.projects.searchPlaceholder}
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 text-xs focus:outline-none focus:border-violet-500"
            />
          </div>

          <select
            aria-label="Фильтр по проекту"
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-violet-500"
          >
            <option value="all">Все проекты ({projects.length})</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Фильтр по приоритету"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-violet-500"
          >
            <option value="all">{t.projects.allPriorities}</option>
            <option value="low">Низкий</option>
            <option value="medium">Средний</option>
            <option value="high">Высокий</option>
            <option value="urgent">Критический</option>
          </select>
        </div>

        <div className="inline-flex rounded-xl p-1 bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 self-start">
          <button
            type="button"
            onClick={() => setViewMode("kanban")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
              viewMode === "kanban"
                ? "nexora-gradient-bg text-white"
                : "text-slate-500"
            }`}
          >
            <Columns3 className="w-3.5 h-3.5" />
            <span>{t.projects.kanbanView}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("projects")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
              viewMode === "projects"
                ? "nexora-gradient-bg text-white"
                : "text-slate-500"
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>{t.projects.listView}</span>
          </button>
        </div>
      </div>

      {/* Projects Overview Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {projects.map((proj) => (
          <div
            key={proj.id}
            className={`nexora-card p-5 flex flex-col justify-between cursor-pointer transition ${
              selectedProjectId === proj.id ? "ring-2 ring-violet-500" : ""
            }`}
            onClick={() =>
              setSelectedProjectId(selectedProjectId === proj.id ? "all" : proj.id)
            }
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: proj.color }}
                  />
                  <h3 className="font-bold text-sm">{proj.name}</h3>
                </div>
                <div
                  className="flex items-center gap-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => openEditProjectModal(proj)}
                    className="p-1 text-slate-400 hover:text-violet-400"
                    title="Редактировать проект"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteProject(proj.id)}
                    className="p-1 text-slate-400 hover:text-rose-500"
                    title="Удалить проект"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mb-4">
                {proj.description}
              </p>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-500">
                  Задач: {proj.completedTasks}/{proj.totalTasks}
                </span>
                <span className="font-bold text-violet-500">{proj.progress}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full nexora-gradient-bg rounded-full transition-all"
                  style={{ width: `${proj.progress}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Main Content View: Kanban Board or Projects Detailed Grid */}
      {loading ? (
        <div className="py-16 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-violet-500" />
        </div>
      ) : viewMode === "kanban" ? (
        <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {KANBAN_COLUMNS.map((col) => (
              <KanbanColumn
                key={col.id}
                id={col.id}
                title={col.title}
                accent={col.accent}
                tasks={filteredTasks.filter((t) => t.status === col.id)}
                projectsMap={projectsMap}
                onStatusChange={handleStatusChange}
                onEditTask={openEditTaskModal}
                onDeleteTask={handleDeleteTask}
              />
            ))}
          </div>
        </DndContext>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredProjects.map((p) => (
            <div key={p.id} className="nexora-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span
                    className="w-4 h-4 rounded-full"
                    style={{ backgroundColor: p.color }}
                  />
                  <h3 className="text-lg font-bold">{p.name}</h3>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-violet-500/15 text-violet-400">
                  {p.status}
                </span>
              </div>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {p.description}
              </p>
              <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-200 dark:border-white/10">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  Выполнено: {p.completedTasks} из {p.totalTasks} ({p.progress}%)
                </span>
                {p.dueDate && (
                  <span>
                    Срок: {new Date(p.dueDate).toLocaleDateString("ru-RU")}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Project Create/Edit Modal */}
      {projectModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="nexora-card w-full max-w-lg p-6 sm:p-8 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold">
                {editingProject ? "Редактировать проект" : "Создать новый проект"}
              </h2>
              <button
                type="button"
                onClick={() => setProjectModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProject} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">
                  Название проекта
                </label>
                <input
                  type="text"
                  required
                  value={projName}
                  onChange={(e) => setProjName(e.target.value)}
                  placeholder="Например: Разработка мобильного клиента"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">
                  Описание
                </label>
                <textarea
                  rows={3}
                  value={projDesc}
                  onChange={(e) => setProjDesc(e.target.value)}
                  placeholder="Цели и ключевые результаты проекта..."
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 text-sm resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">
                    Статус
                  </label>
                  <select
                    value={projStatus}
                    onChange={(e) =>
                      setProjStatus(e.target.value as Project["status"])
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 text-sm"
                  >
                    <option value="planning">Планирование</option>
                    <option value="active">Активный</option>
                    <option value="on_hold">На паузе</option>
                    <option value="completed">Завершён</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">
                    Приоритет
                  </label>
                  <select
                    value={projPriority}
                    onChange={(e) =>
                      setProjPriority(e.target.value as Project["priority"])
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 text-sm"
                  >
                    <option value="low">Низкий</option>
                    <option value="medium">Средний</option>
                    <option value="high">Высокий</option>
                    <option value="urgent">Критический</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">
                    Срок выполнения
                  </label>
                  <input
                    type="date"
                    value={projDue}
                    onChange={(e) => setProjDue(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">
                    Цвет маркера
                  </label>
                  <input
                    type="color"
                    value={projColor}
                    onChange={(e) => setProjColor(e.target.value)}
                    className="w-full h-10 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 p-1 cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setProjectModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-200 dark:bg-white/10 text-xs font-bold"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl nexora-gradient-bg text-white text-xs font-bold"
                >
                  Сохранить проект
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Task Create/Edit Modal */}
      {taskModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="nexora-card w-full max-w-lg p-6 sm:p-8 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold">
                {editingTask ? "Редактировать задачу" : "Новая задача"}
              </h2>
              <button
                type="button"
                onClick={() => setTaskModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTask} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">
                  Название задачи
                </label>
                <input
                  type="text"
                  required
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="Например: Интегрировать платежный шлюз"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">
                  Описание
                </label>
                <textarea
                  rows={3}
                  value={taskDesc}
                  onChange={(e) => setTaskDesc(e.target.value)}
                  placeholder="Подробности выполнения..."
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 text-sm resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">
                    Проект
                  </label>
                  <select
                    value={taskProjectId}
                    onChange={(e) => setTaskProjectId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 text-sm"
                  >
                    <option value="">Без проекта</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">
                    Срок выполнения
                  </label>
                  <input
                    type="date"
                    value={taskDue}
                    onChange={(e) => setTaskDue(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">
                    Статус Kanban
                  </label>
                  <select
                    value={taskStatus}
                    onChange={(e) =>
                      setTaskStatus(e.target.value as Task["status"])
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 text-sm"
                  >
                    <option value="todo">К выполнению</option>
                    <option value="in_progress">В работе</option>
                    <option value="review">На проверке</option>
                    <option value="done">Готово</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">
                    Приоритет
                  </label>
                  <select
                    value={taskPriority}
                    onChange={(e) =>
                      setTaskPriority(e.target.value as Task["priority"])
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 text-sm"
                  >
                    <option value="low">Низкий</option>
                    <option value="medium">Средний</option>
                    <option value="high">Высокий</option>
                    <option value="urgent">Критический</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setTaskModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-200 dark:bg-white/10 text-xs font-bold"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl nexora-gradient-bg text-white text-xs font-bold"
                >
                  Сохранить задачу
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
