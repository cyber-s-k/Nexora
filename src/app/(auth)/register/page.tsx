"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Sparkles, User, Mail, Lock, ArrowRight, AlertCircle, Loader2 } from "lucide-react";
import { useApp } from "@/components/providers";

export default function RegisterPage() {
  const router = useRouter();
  const { setUser } = useApp();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Ошибка при регистрации");
        setLoading(false);
        return;
      }
      try {
        const raw = localStorage.getItem("nexora_saved_accounts");
        const list = raw ? JSON.parse(raw) : [];
        const filtered = Array.isArray(list)
          ? list.filter(
              (a: { email?: string }) =>
                a.email?.toLowerCase() !== data.user.email.toLowerCase()
            )
          : [];
        localStorage.setItem(
          "nexora_saved_accounts",
          JSON.stringify(
            [{ email: data.user.email, name: data.user.name }, ...filtered].slice(
              0,
              5
            )
          )
        );
      } catch {
        // ignore
      }
      setUser(data.user);
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Сетевая ошибка при создании аккаунта");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 relative">
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute top-1/4 right-1/3 w-96 h-96 rounded-full bg-violet-600/20 blur-[130px]" />
        <div className="absolute bottom-1/4 left-1/3 w-96 h-96 rounded-full bg-blue-600/15 blur-[130px]" />
      </div>

      <div className="nexora-card w-full max-w-md p-8 sm:p-10 relative z-10 shadow-2xl">
        <div className="flex flex-col items-center text-center mb-8">
          <Link href="/" className="flex items-center gap-3 mb-4">
            <div className="w-11 h-11 rounded-2xl nexora-gradient-bg flex items-center justify-center shadow-lg shadow-violet-600/30">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-black tracking-wider nexora-gradient-text">
              NEXORA
            </span>
          </Link>
          <h1 className="text-2xl font-bold">Создание аккаунта NEXORA</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Получите изолированное рабочее пространство со всеми модулями
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-sm flex items-start gap-3"
          >
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              Ваше имя
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Александр Волков"
                className="w-full pl-11 pr-4 py-3 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 text-sm focus:outline-none focus:border-violet-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              Электронная почта
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="founder@nexora.app"
                className="w-full pl-11 pr-4 py-3 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 text-sm focus:outline-none focus:border-violet-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              Пароль (минимум 8 символов)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Минимум 8 символов"
                className="w-full pl-11 pr-4 py-3 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 text-sm focus:outline-none focus:border-violet-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl nexora-gradient-bg text-white font-bold text-sm shadow-lg shadow-violet-600/30 hover:opacity-95 transition flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>Создать рабочее пространство</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-slate-200 dark:border-white/10 text-center text-sm text-slate-500 dark:text-slate-400">
          Уже зарегистрированы?{" "}
          <Link href="/login" className="font-bold text-violet-500 hover:underline">
            Войти в аккаунт
          </Link>
        </div>
      </div>
    </div>
  );
}
