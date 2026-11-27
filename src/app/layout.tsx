import type { Metadata } from "next";
import "./globals.css";
import { AppProviders } from "@/components/providers";
import { getSessionUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "NEXORA — Интеллектуальная цифровая платформа нового поколения",
  description:
    "Единая SaaS-экосистема: AI-помощник, управление проектами и Kanban, умные заметки, интерактивный календарь, защищённый файловый менеджер и аналитика.",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let user = null;
  try {
    user = await getSessionUser();
  } catch {
    user = null;
  }

  return (
    <html lang="ru" suppressHydrationWarning>
      <body className="min-h-screen antialiased selection:bg-violet-600 selection:text-white">
        <AppProviders initialUser={user}>{children}</AppProviders>
      </body>
    </html>
  );
}
