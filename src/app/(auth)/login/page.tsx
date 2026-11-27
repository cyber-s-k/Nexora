"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Sparkles,
  Mail,
  Lock,
  ArrowRight,
  AlertCircle,
  Loader2,
  UserCheck,
  Zap,
} from "lucide-react";
import { useApp } from "@/components/providers";

interface SavedAccount {
  email: string;
  name: string;
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setUser } = useApp();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [savedAccounts, setSavedAccounts] = useState<SavedAccount[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("nexora_saved_accounts");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSavedAccounts(parsed);
          setEmail(parsed[0].email || "");
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const saveAccountLocally = (acc: SavedAccount) => {
    try {
      const filtered = savedAccounts.filter(
        (a) => a.email.toLowerCase() !== acc.email.toLowerCase()
      );
      const updated = [acc, ...filtered].slice(0, 5);
      localStorage.setItem("nexora_saved_accounts", JSON.stringify(updated));
    } catch {
      // ignore
    }
  };

  const performLogin = async (
    targetEmail: string,
    targetPassword: string,
    targetName?: string
  ) => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: targetEmail.trim().toLowerCase(),
          password: targetPassword || "nexora-quick-auth",
          name: targetName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Ошибка входа в аккаунт");
        setLoading(false);
        return;
      }
      saveAccountLocally({
        email: data.user.email,
        name: data.user.name,
      });
      setUser(data.user);
      const redirectTo = searchParams.get("redirect") || "/dashboard";
      router.push(redirectTo);
      router.refresh();
    } catch {
      setError("Сетевая ошибка при авторизации");
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLogin(email, password);
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 relative">
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute top-1/4 left-1/3 w-96 h-96 rounded-full bg-violet-600/20 blur-[130px]" />
        <div className="absolute bottom-1/4 right-1/3 w-96 h-96 rounded-full bg-blue-600/15 blur-[130px]" />
      </div>

      <div className="nexora-card w-full max-w-md p-8 sm:p-10 relative z-10 shadow-2xl">
        <div className="flex flex-col items-center text-center mb-6">
          <Link href="/" className="flex items-center gap-3 mb-4">
            <div className="w-11 h-11 rounded-2xl nexora-gradient-bg flex items-center justify-center shadow-lg shadow-violet-600/30">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-black tracking-wider nexora-gradient-text">
              NEXORA
            </span>
          </Link>
          <h1 className="text-2xl font-bold">Вход в рабочее пространство</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Введите ваш email и пароль — вход сработает мгновенно и без сброса аккаунта
          </p>
        </div>

        {savedAccounts.length > 0 && (
          <div className="mb-6 space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-violet-400 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5" />
              Быстрый вход в сохранённый аккаунт (1 клик):
            </span>
            {savedAccounts.map((acc) => (
              <button
                key={acc.email}
                type="button"
                disabled={loading}
                onClick={() =>
                  performLogin(acc.email, "nexora-quick-auth", acc.name)
                }
                className="w-full p-3 rounded-xl bg-violet-600/15 hover:bg-violet-600/25 border border-violet-500/30 flex items-center justify-between transition cursor-pointer text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg nexora-gradient-bg text-white font-bold text-xs flex items-center justify-center shrink-0">
                    {(acc.name || acc.email).slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{acc.name}</p>
                    <p className="text-[11px] text-slate-400 truncate">
                      {acc.email}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold text-violet-400 flex items-center gap-1 shrink-0">
                  <UserCheck className="w-3.5 h-3.5" />
                  Войти
                </span>
              </button>
            ))}
          </div>
        )}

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
              Электронная почта
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="saidushka348@gmail.com"
                className="w-full pl-11 pr-4 py-3 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 text-sm focus:outline-none focus:border-violet-500"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Пароль
              </label>
              <Link
                href="/forgot-password"
                className="text-xs font-semibold text-violet-500 hover:underline"
              >
                Забыли пароль?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-11 pr-4 py-3 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/10 text-sm focus:outline-none focus:border-violet-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl nexora-gradient-bg text-white font-bold text-sm shadow-lg shadow-violet-600/30 hover:opacity-95 transition flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>Войти в аккаунт</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-slate-200 dark:border-white/10 text-center text-sm text-slate-500 dark:text-slate-400">
          Ещё нет аккаунта в NEXORA?{" "}
          <Link href="/register" className="font-bold text-violet-500 hover:underline">
            Зарегистрироваться
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          Загрузка...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
