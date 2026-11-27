"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Settings,
  User,
  Lock,
  Globe,
  Bell,
  ShieldAlert,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sun,
  Moon,
} from "lucide-react";
import { useApp } from "@/components/providers";
import { Language } from "@/lib/i18n";

export default function SettingsPage() {
  const router = useRouter();
  const { user, setUser, lang, setLang, themeMode, setThemeMode, t } = useApp();

  // Profile fields
  const [name, setName] = useState(user?.name || "");
  const [jobTitle, setJobTitle] = useState(user?.profile?.jobTitle || "");
  const [company, setCompany] = useState(user?.profile?.company || "");
  const [bio, setBio] = useState(user?.profile?.bio || "");

  // Notification fields
  const [emailNotifications, setEmailNotifications] = useState(
    user?.profile?.emailNotifications ?? true
  );
  const [pushNotifications, setPushNotifications] = useState(
    user?.profile?.pushNotifications ?? true
  );
  const [taskReminders, setTaskReminders] = useState(
    user?.profile?.taskReminders ?? true
  );

  // Password change fields
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          jobTitle,
          company,
          bio,
          language: lang,
          theme: themeMode,
          emailNotifications,
          pushNotifications,
          taskReminders,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "Ошибка сохранения" });
      } else {
        setUser(data.user);
        setFeedback({ type: "success", text: t.settings.savedSuccess });
      }
    } catch {
      setFeedback({ type: "error", text: "Сетевая ошибка" });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPassword(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "Ошибка смены пароля" });
      } else {
        setCurrentPassword("");
        setNewPassword("");
        setFeedback({ type: "success", text: data.message });
      }
    } catch {
      setFeedback({ type: "error", text: "Сетевая ошибка" });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleDeleteAccount = async () => {
    const confirmed = window.confirm(
      "Вы уверены, что хотите безвозвратно удалить аккаунт и все данные NEXORA?"
    );
    if (!confirmed) return;

    const res = await fetch("/api/settings", { method: "DELETE" });
    if (res.ok) {
      setUser(null);
      router.push("/");
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black flex items-center gap-3">
          <Settings className="w-8 h-8 text-violet-500" />
          <span>{t.settings.title}</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          {t.settings.subtitle}
        </p>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl border text-sm flex items-center gap-3 ${
            feedback.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-500"
              : "bg-rose-500/10 border-rose-500/30 text-rose-500"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Profile, Language, Theme & Notifications Form */}
      <form onSubmit={handleSaveProfile} className="space-y-6">
        {/* Personal Profile */}
        <div className="nexora-card p-6 space-y-4">
          <h2 className="text-base font-bold flex items-center gap-2">
            <User className="w-4 h-4 text-violet-500" />
            <span>{t.settings.profile}</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                Имя / Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                Email
              </label>
              <input
                type="email"
                disabled
                value={user?.email || ""}
                className="w-full px-4 py-2.5 rounded-xl border text-sm opacity-70"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                Role / Job Title
              </label>
              <input
                type="text"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="Product Architect"
                className="w-full px-4 py-2.5 rounded-xl border text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                Company / Team
              </label>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="NEXORA Labs"
                className="w-full px-4 py-2.5 rounded-xl border text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
              Bio
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border text-sm resize-none"
            />
          </div>
        </div>

        {/* Language & Theme */}
        <div className="nexora-card p-6 space-y-4">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Globe className="w-4 h-4 text-blue-500" />
            <span>{t.settings.appearance}</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-2">
                RU / EN / UZ
              </label>
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as Language)}
                className="w-full px-4 py-2.5 rounded-xl border text-sm font-semibold cursor-pointer"
              >
                <option value="ru">🇷🇺 Русский (Russian)</option>
                <option value="en">🇬🇧 English (Английский)</option>
                <option value="uz">🇺🇿 O‘zbekcha (Узбекский)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-2">
                Theme
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setThemeMode("dark")}
                  className={`py-2.5 px-4 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer ${
                    themeMode === "dark"
                      ? "nexora-gradient-bg text-white border-transparent"
                      : "bg-slate-200 dark:bg-white/10 border-slate-300 dark:border-white/10"
                  }`}
                >
                  <Moon className="w-4 h-4" />
                  <span>{t.settings.darkTheme}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setThemeMode("light")}
                  className={`py-2.5 px-4 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer ${
                    themeMode === "light"
                      ? "nexora-gradient-bg text-white border-transparent"
                      : "bg-slate-200 dark:bg-white/10 border-slate-300 dark:border-white/10"
                  }`}
                >
                  <Sun className="w-4 h-4" />
                  <span>{t.settings.lightTheme}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Notifications */}
        <div className="nexora-card p-6 space-y-4">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Bell className="w-4 h-4 text-purple-500" />
            <span>{t.settings.notifications}</span>
          </h2>

          <div className="space-y-3 text-sm">
            <label className="flex items-center justify-between cursor-pointer">
              <span>Email notifications</span>
              <input
                type="checkbox"
                checked={emailNotifications}
                onChange={(e) => setEmailNotifications(e.target.checked)}
                className="w-4 h-4 accent-violet-600"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer">
              <span>Push notifications</span>
              <input
                type="checkbox"
                checked={pushNotifications}
                onChange={(e) => setPushNotifications(e.target.checked)}
                className="w-4 h-4 accent-violet-600"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer">
              <span>Task & Calendar reminders</span>
              <input
                type="checkbox"
                checked={taskReminders}
                onChange={(e) => setTaskReminders(e.target.checked)}
                className="w-4 h-4 accent-violet-600"
              />
            </label>
          </div>
        </div>

        <button
          type="submit"
          disabled={savingProfile}
          className="px-6 py-3 rounded-xl nexora-gradient-bg text-white text-xs font-bold shadow-lg shadow-violet-600/25 flex items-center gap-2 cursor-pointer"
        >
          {savingProfile && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{t.settings.saveChanges}</span>
        </button>
      </form>

      {/* Security / Password Change */}
      <form onSubmit={handleChangePassword} className="nexora-card p-6 space-y-4">
        <h2 className="text-base font-bold flex items-center gap-2">
          <Lock className="w-4 h-4 text-emerald-500" />
          <span>{t.settings.security}</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
              New Password (min 8 chars)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={savingPassword}
          className="px-5 py-2.5 rounded-xl bg-slate-200 dark:bg-white/10 hover:bg-slate-300 dark:hover:bg-white/15 text-xs font-bold flex items-center gap-2 cursor-pointer"
        >
          {savingPassword && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{t.settings.updatePasswordBtn}</span>
        </button>
      </form>

      {/* Account Danger Zone */}
      <div className="nexora-card p-6 border-rose-500/30 space-y-3">
        <h2 className="text-base font-bold text-rose-500 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4" />
          <span>{t.settings.account}</span>
        </h2>
        <button
          type="button"
          onClick={handleDeleteAccount}
          className="px-4 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-500 border border-rose-500/30 text-xs font-bold transition cursor-pointer"
        >
          {t.settings.deleteAccountBtn}
        </button>
      </div>
    </div>
  );
}
