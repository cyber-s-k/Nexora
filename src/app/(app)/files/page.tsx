"use client";

import React, { useEffect, useState, useRef } from "react";
import {
  FolderOpen,
  Upload,
  FolderPlus,
  Trash2,
  Download,
  Search,
  File,
  ArrowUpDown,
  Folder,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { useApp } from "@/components/providers";

interface FileFolder {
  id: string;
  name: string;
  color: string;
}

interface ProjectRef {
  id: string;
  name: string;
}

interface StoredFile {
  id: string;
  folderId: string | null;
  projectId: string | null;
  name: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  storageProvider: string;
  createdAt: string;
}

export default function FileManagerPage() {
  const { t } = useApp();
  const [files, setFiles] = useState<StoredFile[]>([]);
  const [folders, setFolders] = useState<FileFolder[]>([]);
  const [projects, setProjects] = useState<ProjectRef[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const [selectedFolder, setSelectedFolder] = useState<string>("all");
  const [selectedProject, setSelectedProject] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"date" | "name" | "size">("date");

  const [newFolderName, setNewFolderName] = useState("");
  const [showFolderForm, setShowFolderForm] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadFilesData = async () => {
    setLoading(true);
    try {
      const [fRes, fldRes, pRes] = await Promise.all([
        fetch("/api/files"),
        fetch("/api/folders?kind=files"),
        fetch("/api/projects"),
      ]);
      if (fRes.ok) {
        const d = await fRes.json();
        setFiles(d.files || []);
      }
      if (fldRes.ok) {
        const d = await fldRes.json();
        setFolders(d.folders || []);
      }
      if (pRes.ok) {
        const d = await pRes.json();
        setProjects(d.projects || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFilesData();
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      if (selectedFolder !== "all") formData.append("folderId", selectedFolder);
      if (selectedProject !== "all") formData.append("projectId", selectedProject);

      const res = await fetch("/api/files", {
        method: "POST",
        body: formData,
      });
      if (res.ok) {
        const data = await res.json();
        setFiles((prev) => [data.file, ...prev]);
      }
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    const res = await fetch("/api/folders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newFolderName.trim(),
        kind: "files",
        color: "#3b82f6",
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setFolders((prev) => [...prev, data.folder]);
      setNewFolderName("");
      setShowFolderForm(false);
    }
  };

  const handleMoveOrBindFile = async (
    fileId: string,
    patch: { folderId?: string | null; projectId?: string | null }
  ) => {
    const res = await fetch(`/api/files/${fileId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      const data = await res.json();
      setFiles((prev) => prev.map((f) => (f.id === fileId ? data.file : f)));
    }
  };

  const handleDeleteFile = async (fileId: string) => {
    const res = await fetch(`/api/files/${fileId}`, { method: "DELETE" });
    if (res.ok) {
      setFiles((prev) => prev.filter((f) => f.id !== fileId));
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} Б`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} КБ`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} МБ`;
  };

  const filteredFiles = files
    .filter((f) => {
      const matchesSearch = f.name
        .toLowerCase()
        .includes(search.toLowerCase());
      const matchesFolder =
        selectedFolder === "all" || f.folderId === selectedFolder;
      const matchesProject =
        selectedProject === "all" || f.projectId === selectedProject;
      return matchesSearch && matchesFolder && matchesProject;
    })
    .sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "size") return b.sizeBytes - a.sizeBytes;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black flex items-center gap-3">
            <FolderOpen className="w-8 h-8 text-violet-500" />
            <span>{t.files.title}</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t.files.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowFolderForm(!showFolderForm)}
            className="px-4 py-2.5 rounded-xl bg-slate-200 dark:bg-white/10 text-xs font-bold flex items-center gap-2"
          >
            <FolderPlus className="w-4 h-4 text-violet-500" />
            <span>{t.files.newFolder}</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2.5 rounded-xl nexora-gradient-bg text-white text-xs font-bold shadow-lg shadow-violet-600/25 flex items-center gap-2"
          >
            {uploading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Upload className="w-4 h-4" />
            )}
            <span>{t.files.upload}</span>
          </button>
        </div>
      </div>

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
            placeholder="Название новой папки..."
            className="flex-1 px-4 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 text-xs"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl nexora-gradient-bg text-white text-xs font-bold"
          >
            Создать папку
          </button>
        </form>
      )}

      {/* Filter & Sort Controls */}
      <div className="nexora-card p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск файлов по названию..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 text-xs"
            />
          </div>

          <select
            aria-label="Папка"
            value={selectedFolder}
            onChange={(e) => setSelectedFolder(e.target.value)}
            className="bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-semibold"
          >
            <option value="all">{t.files.allFiles}</option>
            {folders.map((fld) => (
              <option key={fld.id} value={fld.id}>
                📁 {fld.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Проект"
            value={selectedProject}
            onChange={(e) => setSelectedProject(e.target.value)}
            className="bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-semibold"
          >
            <option value="all">Все проекты</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                🚀 {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <ArrowUpDown className="w-4 h-4 text-slate-400" />
          <select
            aria-label="Сортировка"
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as "date" | "name" | "size")
            }
            className="bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-semibold"
          >
            <option value="date">Сначала новые</option>
            <option value="name">По имени (А-Я)</option>
            <option value="size">По размеру</option>
          </select>
        </div>
      </div>

      {/* Folders Strip */}
      {folders.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {folders.map((fld) => (
            <button
              key={fld.id}
              type="button"
              onClick={() =>
                setSelectedFolder(selectedFolder === fld.id ? "all" : fld.id)
              }
              className={`nexora-card p-4 flex items-center gap-3 text-left ${
                selectedFolder === fld.id ? "ring-2 ring-violet-500" : ""
              }`}
            >
              <Folder className="w-6 h-6 text-blue-500 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold truncate">{fld.name}</p>
                <span className="text-[10px] text-slate-500">
                  Файлов: {files.filter((f) => f.folderId === fld.id).length}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Files Table / Cards */}
      <div className="nexora-card overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between text-xs text-slate-500">
          <span className="flex items-center gap-2 font-semibold text-emerald-500">
            <ShieldCheck className="w-4 h-4" />
            Защищённое изолированное хранилище (проверка прав на сервере)
          </span>
          <span>Найдено файлов: {filteredFiles.length}</span>
        </div>

        {loading ? (
          <div className="py-12 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-violet-500" />
          </div>
        ) : filteredFiles.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <File className="w-10 h-10 text-slate-400 mx-auto" />
            <p className="text-sm font-bold">Файлов пока нет</p>
            <p className="text-xs text-slate-500">
              Загрузите первый документ или привяжите его к вашему проекту
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-white/5">
            {filteredFiles.map((file) => (
              <div
                key={file.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-100/50 dark:hover:bg-white/[0.02]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-violet-500/15 text-violet-400 flex items-center justify-center shrink-0">
                    <File className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold truncate">{file.name}</p>
                    <div className="flex items-center gap-3 text-xs text-slate-500">
                      <span>{formatBytes(file.sizeBytes)}</span>
                      <span>•</span>
                      <span>
                        {new Date(file.createdAt).toLocaleDateString("ru-RU")}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Move to folder */}
                  <select
                    aria-label="Переместить в папку"
                    value={file.folderId || ""}
                    onChange={(e) =>
                      handleMoveOrBindFile(file.id, {
                        folderId: e.target.value || null,
                      })
                    }
                    className="bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-lg px-2.5 py-1.5 text-xs"
                  >
                    <option value="">Без папки</option>
                    {folders.map((fld) => (
                      <option key={fld.id} value={fld.id}>
                        📁 {fld.name}
                      </option>
                    ))}
                  </select>

                  {/* Bind to project */}
                  <select
                    aria-label="Привязать к проекту"
                    value={file.projectId || ""}
                    onChange={(e) =>
                      handleMoveOrBindFile(file.id, {
                        projectId: e.target.value || null,
                      })
                    }
                    className="bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-lg px-2.5 py-1.5 text-xs"
                  >
                    <option value="">Без проекта</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        🚀 {p.name}
                      </option>
                    ))}
                  </select>

                  <a
                    href={`/api/files/${file.id}`}
                    download={file.name}
                    className="p-2 rounded-lg bg-slate-100 dark:bg-white/5 hover:text-violet-400"
                    title="Скачать файл"
                  >
                    <Download className="w-4 h-4" />
                  </a>

                  <button
                    type="button"
                    onClick={() => handleDeleteFile(file.id)}
                    className="p-2 rounded-lg bg-slate-100 dark:bg-white/5 hover:text-rose-500"
                    title="Удалить файл"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
