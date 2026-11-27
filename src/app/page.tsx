"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  Layers,
  BrainCircuit,
  Calendar,
  FileText,
  FolderKanban,
  BarChart3,
  ShieldCheck,
  Zap,
  Check,
  ChevronDown,
  ArrowRight,
  Globe,
  Moon,
  Sun,
  Menu,
  X,
  Lock,
  Cpu,
  Terminal,
} from "lucide-react";
import { useApp } from "@/components/providers";
import { Language } from "@/lib/i18n";

const LANDING_CONTENT = {
  ru: {
    features: [
      {
        icon: BrainCircuit,
        title: "NEXORA AI Studio",
        desc: "Полноценный AI-копилот с историей диалогов, прикреплением документов, генерацией текстов, суммаризацией и декомпозицией проектов.",
        badge: "AI Core",
        gradient: "from-violet-600/20 to-indigo-600/20",
      },
      {
        icon: FolderKanban,
        title: "Управление проектами и Kanban",
        desc: "Интерактивная доска с Drag & Drop, приоритетами, дедлайнами, фильтрацией и автоматическим расчётом прогресса выполнения.",
        badge: "Projects",
        gradient: "from-blue-600/20 to-cyan-600/20",
      },
      {
        icon: FileText,
        title: "Умные заметки с автосохранением",
        desc: "Мгновенная синхронизация текста в реальном времени, организация по папкам и тегам, избранное и выжимка сути в один клик через AI.",
        badge: "Smart Notes",
        gradient: "from-purple-600/20 to-pink-600/20",
      },
      {
        icon: Calendar,
        title: "Интерактивный календарь (День / Неделя / Месяц)",
        desc: "Планирование событий, привязка задач к конкретным слотам времени, настраиваемые напоминания и цветовая индикация.",
        badge: "Timeline",
        gradient: "from-indigo-600/20 to-violet-600/20",
      },
      {
        icon: Layers,
        title: "Защищённый файловый менеджер",
        desc: "Облачная архитектура хранения с проверкой прав доступа на сервере, папками, сортировкой и привязкой файлов к проектам.",
        badge: "Cloud Vault",
        gradient: "from-sky-600/20 to-blue-600/20",
      },
      {
        icon: BarChart3,
        title: "Аналитика в реальном времени",
        desc: "Профессиональные графики Recharts: индекс продуктивности, динамика закрытия задач за неделю и месяц, распределение нагрузки.",
        badge: "Telemetry",
        gradient: "from-emerald-600/20 to-teal-600/20",
      },
    ],
    advantages: [
      {
        icon: ShieldCheck,
        title: "100% Изоляция данных пользователей",
        text: "Каждый запрос проходит серверную верификацию сессии и строгую фильтрацию по владельцу в PostgreSQL.",
      },
      {
        icon: Lock,
        title: "Нулевая утечка секретных ключей",
        text: "Все обращения к AI-ядру и файловому хранилищу выполняются исключительно на защищённом серверном слое.",
      },
      {
        icon: Zap,
        title: "Мгновенный отклик и реактивность",
        text: "Современный стек Next.js App Router + TypeScript + Zod обеспечивает молниеносную работу без перезагрузок.",
      },
      {
        icon: Globe,
        title: "Мультиязычность (RU / EN / UZ)",
        text: "Полная поддержка русского, английского и узбекского языков интерфейса, а также адаптивной тёмной и светлой темы.",
      },
    ],
    plans: [
      {
        name: "Starter",
        desc: "Для индивидуальных разработчиков, дизайнеров и исследователей",
        priceMonthly: "0",
        priceYearly: "0",
        popular: false,
        features: [
          "До 5 активных проектов и Kanban-доска",
          "Безлимитные умные заметки с автосохранением",
          "Интерактивный календарь (День, Неделя, Месяц)",
          "Встроенный AI-ассистент и суммаризатор",
          "Защищённое хранилище файлов до 1 ГБ",
        ],
        cta: "Начать бесплатно",
      },
      {
        name: "Pro Quantum",
        desc: "Для продуктовых команд, стартапов и архитекторов сложных систем",
        priceMonthly: "19",
        priceYearly: "15",
        popular: true,
        features: [
          "Безлимитные проекты, задачи и папки",
          "Полный доступ к AI Studio и анализу документов",
          "AI-суммаризация заметок и декомпозиция ТЗ",
          "Расширенная аналитика продуктивности за 30 дней",
          "Облачное хранилище файлов до 50 ГБ",
          "Приоритетная поддержка 24/7",
        ],
        cta: "Выбрать Pro Quantum",
      },
      {
        name: "Enterprise Core",
        desc: "Для технологических корпораций с повышенными требованиями безопасности",
        priceMonthly: "49",
        priceYearly: "39",
        popular: false,
        features: [
          "Выделенный кластер Neon PostgreSQL",
          "Кастомные S3 / Cloudflare R2 бакеты организации",
          "Мульти-провайдер AI (Gemini + OpenAI + Anthropic)",
          "Аудит безопасности и SLA 99.99%",
          "Персональный инженер внедрения",
        ],
        cta: "Подключить Enterprise",
      },
    ],
    faqs: [
      {
        q: "Чем NEXORA отличается от обычных таск-трекеров?",
        a: "NEXORA объединяет сразу 6 ключевых продуктов в едином интерфейсе с общим контекстом: проекты с Kanban-доской, умные заметки, календарь, облачный файловый менеджер, глубокую аналитику и настоящего AI-ассистента.",
      },
      {
        q: "Как обеспечивается безопасность моих данных и файлов?",
        a: "Пароли хешируются через криптостойкий алгоритм bcrypt, сессии защищены подписанными HttpOnly JWT-токенами, а все пользовательские файлы хранятся вне публичной директории и отдаются только после серверной проверки владельца.",
      },
      {
        q: "Работает ли AI-помощник сразу после регистрации?",
        a: "Да! В платформу встроен серверный AI-движок NEXORA Neural Engine, который сразу выполняет генерацию текстов, выжимку заметок и декомпозицию проектов. При желании вы также можете подключить внешний GEMINI_API_KEY.",
      },
      {
        q: "Можно ли переключать тему и язык интерфейса?",
        a: "Да! Вы можете в один клик переключиться между графитовой тёмной и светлой темой (кнопка Солнце/Луна) и выбрать русский, английский или узбекский язык.",
      },
    ],
  },
  en: {
    features: [
      {
        icon: BrainCircuit,
        title: "NEXORA AI Studio",
        desc: "Full-featured AI copilot with conversation history, file attachments, text generation, document summarization, and project task decomposition.",
        badge: "AI Core",
        gradient: "from-violet-600/20 to-indigo-600/20",
      },
      {
        icon: FolderKanban,
        title: "Project Management & Kanban",
        desc: "Interactive Drag & Drop Kanban board with priorities, due dates, filtering, and automatic completion progress calculation.",
        badge: "Projects",
        gradient: "from-blue-600/20 to-cyan-600/20",
      },
      {
        icon: FileText,
        title: "Auto-Saving Smart Notes",
        desc: "Real-time text synchronization, folders, tags, favorites, and one-click AI key takeaways.",
        badge: "Smart Notes",
        gradient: "from-purple-600/20 to-pink-600/20",
      },
      {
        icon: Calendar,
        title: "Interactive Calendar (Day / Week / Month)",
        desc: "Schedule meetings, bind tasks to specific dates, configure custom reminders, and color-code your timeline.",
        badge: "Timeline",
        gradient: "from-indigo-600/20 to-violet-600/20",
      },
      {
        icon: Layers,
        title: "Secure Cloud File Manager",
        desc: "Protected cloud storage architecture with server-side access verification, folders, sorting, and project binding.",
        badge: "Cloud Vault",
        gradient: "from-sky-600/20 to-blue-600/20",
      },
      {
        icon: BarChart3,
        title: "Real-Time Telemetry & Analytics",
        desc: "Professional Recharts visualizations: productivity velocity, 7-day and 30-day task completion trends, and status breakdown.",
        badge: "Telemetry",
        gradient: "from-emerald-600/20 to-teal-600/20",
      },
    ],
    advantages: [
      {
        icon: ShieldCheck,
        title: "100% Multi-Tenant Data Isolation",
        text: "Every request undergoes server-side session verification and strict owner filtering in PostgreSQL.",
      },
      {
        icon: Lock,
        title: "Zero Secret Key Leakage",
        text: "All AI operations and file storage transactions execute exclusively on the protected server layer.",
      },
      {
        icon: Zap,
        title: "Instant Response & Reactivity",
        text: "Built on Next.js App Router + TypeScript + Zod for lightning-fast navigation without page reloads.",
      },
      {
        icon: Globe,
        title: "Multilingual Interface (RU / EN / UZ)",
        text: "Full support for Russian, English, and Uzbek languages alongside adaptive Dark and Light themes.",
      },
    ],
    plans: [
      {
        name: "Starter",
        desc: "For solo developers, designers, and researchers",
        priceMonthly: "0",
        priceYearly: "0",
        popular: false,
        features: [
          "Up to 5 active projects & Kanban board",
          "Unlimited auto-saving smart notes",
          "Interactive calendar (Day, Week, Month)",
          "Built-in AI assistant & summarizer",
          "Secure file storage up to 1 GB",
        ],
        cta: "Start for Free",
      },
      {
        name: "Pro Quantum",
        desc: "For product teams, startups, and system architects",
        priceMonthly: "19",
        priceYearly: "15",
        popular: true,
        features: [
          "Unlimited projects, tasks, and folders",
          "Full access to AI Studio & document analysis",
          "AI note summarization & spec decomposition",
          "Extended 30-day productivity analytics",
          "Cloud file vault up to 50 GB",
          "24/7 Priority engineering support",
        ],
        cta: "Choose Pro Quantum",
      },
      {
        name: "Enterprise Core",
        desc: "For technology enterprises requiring dedicated infrastructure",
        priceMonthly: "49",
        priceYearly: "39",
        popular: false,
        features: [
          "Dedicated Neon PostgreSQL cluster",
          "Custom S3 / Cloudflare R2 buckets",
          "Multi-provider AI (Gemini + OpenAI + Anthropic)",
          "Security audit & 99.99% SLA",
          "Dedicated solutions engineer",
        ],
        cta: "Connect Enterprise",
      },
    ],
    faqs: [
      {
        q: "How is NEXORA different from standard task trackers?",
        a: "NEXORA unifies 6 core products in a single context-aware workspace: Kanban projects, smart notes, calendar, secure file manager, deep analytics, and an AI assistant.",
      },
      {
        q: "How are my data and uploaded files protected?",
        a: "Passwords are hashed with bcrypt, sessions use signed HttpOnly JWT tokens, and uploaded files are stored outside the public folder with strict server-side ownership checks.",
      },
      {
        q: "Does the AI assistant work right out of the box?",
        a: "Yes! NEXORA includes a built-in server-side Neural Engine for immediate text generation, note summarization, and project planning, plus seamless support for Google Gemini API keys.",
      },
      {
        q: "Can I switch themes and interface languages?",
        a: "Yes! Click the Sun/Moon toggle in the header to switch between Dark and Light themes, and select RU, EN, or UZ at any time.",
      },
    ],
  },
  uz: {
    features: [
      {
        icon: BrainCircuit,
        title: "NEXORA AI Studio",
        desc: "Suhbatlar tarixi, hujjat biriktirish, matn yaratish, xulosalash va loyihalarni vazifalarga ajratishga ega AI-kopilot.",
        badge: "AI Core",
        gradient: "from-violet-600/20 to-indigo-600/20",
      },
      {
        icon: FolderKanban,
        title: "Loyihalarni boshqarish va Kanban",
        desc: "Drag & Drop, ustuvorliklar, muddatlar, filtrlash va avtomatik jarayon hisobiga ega interaktiv doska.",
        badge: "Projects",
        gradient: "from-blue-600/20 to-cyan-600/20",
      },
      {
        icon: FileText,
        title: "Avtosaqlanuvchi aqlli qaydlar",
        desc: "Matnni real vaqtda sinxronlash, papkalar va teglar, sevimlilar hamda AI orqali bir tugmada qisqa xulosa.",
        badge: "Smart Notes",
        gradient: "from-purple-600/20 to-pink-600/20",
      },
      {
        icon: Calendar,
        title: "Interaktiv taqvim (Kun / Hafta / Oy)",
        desc: "Tadbirlarni rejalashtirish, vazifalarni vaqtga bog'lash, eslatmalar va rangli belgilash.",
        badge: "Timeline",
        gradient: "from-indigo-600/20 to-violet-600/20",
      },
      {
        icon: Layers,
        title: "Xavfsiz fayl menejeri",
        desc: "Serverda huquqlarni tekshirish, papkalar, saralash va fayllarni loyihalarga biriktirishga ega bulutli ombor.",
        badge: "Cloud Vault",
        gradient: "from-sky-600/20 to-blue-600/20",
      },
      {
        icon: BarChart3,
        title: "Real vaqtdagi tahlillar",
        desc: "Professional Recharts grafiklari: samaradorlik indeksi, hafta va oy davomida bajarilgan vazifalar dinamikasi.",
        badge: "Telemetry",
        gradient: "from-emerald-600/20 to-teal-600/20",
      },
    ],
    advantages: [
      {
        icon: ShieldCheck,
        title: "100% Foydalanuvchi ma'lumotlari izolyatsiyasi",
        text: "Har bir so'rov serverda sessiya tekshiruvidan va PostgreSQL-da qat'iy filtrlashdan o'tadi.",
      },
      {
        icon: Lock,
        title: "Maxfiy kalitlarning to'liq xavfsizligi",
        text: "AI va fayl omboriga barcha murojaatlar faqat himoyalangan server qatlamida bajariladi.",
      },
      {
        icon: Zap,
        title: "Tezkor javob va reaktivlik",
        text: "Zamonaviy Next.js App Router + TypeScript + Zod steki sahifani qayta yuklamasdan ishlashni ta'minlaydi.",
      },
      {
        icon: Globe,
        title: "Ko'p tillilik (RU / EN / UZ)",
        text: "Rus, ingliz va o'zbek tillari hamda tungi va kunduzgi mavzularni to'liq qo'llab-quvvatlash.",
      },
    ],
    plans: [
      {
        name: "Starter",
        desc: "Yakka dasturchilar, dizaynerlar va tadqiqotchilar uchun",
        priceMonthly: "0",
        priceYearly: "0",
        popular: false,
        features: [
          "5 tagacha faol loyiha va Kanban doskasi",
          "Cheksiz avtosaqlanuvchi aqlli qaydlar",
          "Interaktiv taqvim (Kun, Hafta, Oy)",
          "O'rnatilgan AI-yordamchi va xulosalovchi",
          "1 GB gacha xavfsiz fayllar ombori",
        ],
        cta: "Bepul boshlash",
      },
      {
        name: "Pro Quantum",
        desc: "Mahsulot jamoalari, startaplar va tizim arxitektorlari uchun",
        priceMonthly: "19",
        priceYearly: "15",
        popular: true,
        features: [
          "Cheksiz loyihalar, vazifalar va papkalar",
          "AI Studio va hujjatlar tahliliga to'liq kirish",
          "AI-xulosalash va TZ dekompozitsiyasi",
          "30 kunlik kengaytirilgan samaradorlik tahlili",
          "50 GB gacha bulutli fayllar ombori",
          "24/7 ustuvor yordam",
        ],
        cta: "Pro Quantum-ni tanlash",
      },
      {
        name: "Enterprise Core",
        desc: "Yuqori xavfsizlik talablariga ega texnologik korporatsiyalar uchun",
        priceMonthly: "49",
        priceYearly: "39",
        popular: false,
        features: [
          "Ajratilgan Neon PostgreSQL klasteri",
          "Maxsus S3 / Cloudflare R2 omborlari",
          "Multi-provayder AI (Gemini + OpenAI + Anthropic)",
          "Xavfsizlik auditi va SLA 99.99%",
          "Shaxsiy joriy etish muhandisi",
        ],
        cta: "Enterprise-ni ulash",
      },
    ],
    faqs: [
      {
        q: "NEXORA oddiy vazifa trekerlaridan nimasi bilan farq qiladi?",
        a: "NEXORA bitta interfeysda 6 ta asosiy mahsulotni birlashtiradi: Kanban loyihalar, aqlli qaydlar, taqvim, bulutli fayl menejeri, chuqur tahlil va AI-yordamchi.",
      },
      {
        q: "Ma'lumotlarim va fayllarim xavfsizligi qanday ta'minlanadi?",
        a: "Parollar bcrypt orqali xeshlanadi, sessiyalar HttpOnly JWT tokenlari bilan himoyalanadi, fayllar esa faqat egasi tekshirilgandan so'ng yuklab olinadi.",
      },
      {
        q: "AI-yordamchi ro'yxatdan o'tish bilanoq ishlaydimi?",
        a: "Ha! Platformada NEXORA Neural Engine o'rnatilgan bo'lib, u darhol matn yaratish, qaydlarni xulosalash va loyihalarni rejalashtirishni bajaradi.",
      },
      {
        q: "Mavzu va interfeys tilini o'zgartirish mumkinmi?",
        a: "Ha! Quyosh/Oy tugmasi orqali tungi va kunduzgi mavzuni hamda RU, EN yoki UZ tilini bir zumda tanlashingiz mumkin.",
      },
    ],
  },
};

export default function LandingPage() {
  const { user, lang, setLang, themeMode, toggleThemeMode, t } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");

  const localized = LANDING_CONTENT[lang] || LANDING_CONTENT.ru;

  return (
    <div className="min-h-screen flex flex-col relative selection:bg-violet-600 selection:text-white">
      {/* Ambient Background Glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-48 left-1/4 w-[600px] h-[600px] rounded-full bg-violet-600/15 blur-[140px]" />
        <div className="absolute top-1/3 right-1/4 w-[500px] h-[500px] rounded-full bg-blue-600/12 blur-[140px]" />
      </div>

      {/* Navigation Header */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-white/90 dark:bg-[#090b10]/90 border-b border-slate-200 dark:border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl nexora-gradient-bg flex items-center justify-center shadow-lg shadow-violet-600/30 group-hover:scale-105 transition-transform">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-black tracking-wider bg-gradient-to-r from-violet-600 via-indigo-500 to-sky-500 bg-clip-text text-transparent">
                NEXORA
              </span>
              <span className="text-[10px] uppercase tracking-widest text-slate-500 dark:text-slate-400 font-semibold -mt-1">
                Neural OS 2.0
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-bold text-slate-800 dark:text-slate-200">
            <a href="#features" className="hover:text-violet-500 transition-colors">
              {t.landing.featuresLink}
            </a>
            <a href="#advantages" className="hover:text-violet-500 transition-colors">
              {t.landing.advantagesLink}
            </a>
            <a href="#pricing" className="hover:text-violet-500 transition-colors">
              {t.landing.pricingLink}
            </a>
            <a href="#faq" className="hover:text-violet-500 transition-colors">
              {t.landing.faqLink}
            </a>
          </nav>

          {/* Actions: Lang, Theme, Auth Buttons */}
          <div className="hidden md:flex items-center gap-3">
            <select
              aria-label="Language"
              value={lang}
              onChange={(e) => setLang(e.target.value as Language)}
              className="rounded-lg px-2.5 py-1.5 text-xs font-bold border cursor-pointer focus:outline-none focus:border-violet-500"
            >
              <option value="ru">🇷🇺 RU</option>
              <option value="en">🇬🇧 EN</option>
              <option value="uz">🇺🇿 UZ</option>
            </select>

            <button
              type="button"
              onClick={toggleThemeMode}
              className="p-2.5 rounded-lg bg-slate-200 dark:bg-white/10 border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white hover:border-violet-500 transition-colors cursor-pointer"
              title="Переключить тему (Тёмная / Светлая)"
            >
              {themeMode === "dark" ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-900" />
              )}
            </button>

            {user ? (
              <Link
                href="/dashboard"
                className="px-5 py-2.5 rounded-xl nexora-gradient-bg text-white text-sm font-semibold shadow-lg shadow-violet-600/25 hover:opacity-95 transition flex items-center gap-2"
              >
                {t.landing.openDashboard}
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-4 py-2.5 rounded-xl text-sm font-bold text-slate-900 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-white/10 transition"
                >
                  {t.nav.login}
                </Link>
                <Link
                  href="/register"
                  className="px-5 py-2.5 rounded-xl nexora-gradient-bg text-white text-sm font-semibold shadow-lg shadow-violet-600/25 hover:opacity-95 transition flex items-center gap-2"
                >
                  {t.nav.register}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Trigger */}
          <div className="flex items-center gap-2 md:hidden">
            <select
              aria-label="Language Mobile"
              value={lang}
              onChange={(e) => setLang(e.target.value as Language)}
              className="rounded-lg px-2 py-1 text-xs font-bold border"
            >
              <option value="ru">RU</option>
              <option value="en">EN</option>
              <option value="uz">UZ</option>
            </select>
            <button
              type="button"
              onClick={toggleThemeMode}
              className="p-2 rounded-lg bg-slate-200 dark:bg-white/10 border border-slate-300 dark:border-white/15"
              aria-label="Переключить тему"
            >
              {themeMode === "dark" ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-900" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg bg-slate-200 dark:bg-white/10 border border-slate-300 dark:border-white/15"
              aria-label="Меню"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#0d1017] px-4 py-6 space-y-4"
            >
              <div className="flex flex-col space-y-3 text-sm font-bold">
                <a href="#features" onClick={() => setMobileMenuOpen(false)}>
                  {t.landing.featuresLink}
                </a>
                <a href="#advantages" onClick={() => setMobileMenuOpen(false)}>
                  {t.landing.advantagesLink}
                </a>
                <a href="#pricing" onClick={() => setMobileMenuOpen(false)}>
                  {t.landing.pricingLink}
                </a>
                <a href="#faq" onClick={() => setMobileMenuOpen(false)}>
                  {t.landing.faqLink}
                </a>
              </div>
              <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex flex-col gap-3">
                {user ? (
                  <Link
                    href="/dashboard"
                    className="w-full py-3 rounded-xl nexora-gradient-bg text-white text-center font-semibold"
                  >
                    {t.landing.openDashboard}
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/login"
                      className="w-full py-3 rounded-xl border border-slate-300 dark:border-white/15 text-center font-semibold"
                    >
                      {t.nav.login}
                    </Link>
                    <Link
                      href="/register"
                      className="w-full py-3 rounded-xl nexora-gradient-bg text-white text-center font-semibold"
                    >
                      {t.nav.register}
                    </Link>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 flex-1">
        <section className="pt-16 pb-24 sm:pt-24 sm:pb-32 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
          <div className="text-center max-w-4xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-violet-500/15 border border-violet-500/30 text-violet-700 dark:text-violet-300 text-xs font-bold mb-8"
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>{t.landing.badge}</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.05 }}
              className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight leading-[1.08] mb-6"
            >
              {t.landing.heroTitlePrefix}{" "}
              <span className="nexora-gradient-text">{t.landing.heroTitleHighlight}</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="text-lg sm:text-xl text-slate-700 dark:text-slate-300 max-w-3xl mx-auto mb-10 leading-relaxed font-medium"
            >
              {t.landing.heroSubtitle}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.15 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-4"
            >
              <Link
                href={user ? "/dashboard" : "/register"}
                className="w-full sm:w-auto px-8 py-4 rounded-2xl nexora-gradient-bg text-white font-bold text-base shadow-xl shadow-violet-600/30 hover:scale-[1.02] transition flex items-center justify-center gap-2"
              >
                <span>
                  {user ? t.landing.ctaPrimaryAuthed : t.landing.ctaPrimary}
                </span>
                <ArrowRight className="w-5 h-5" />
              </Link>
              <Link
                href={user ? "/ai" : "/login"}
                className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-slate-200 dark:bg-white/10 hover:bg-slate-300 dark:hover:bg-white/15 border border-slate-300 dark:border-white/15 font-bold text-base transition flex items-center justify-center gap-2"
              >
                <Terminal className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                <span>
                  {user ? t.landing.ctaSecondaryAuthed : t.landing.ctaSecondary}
                </span>
              </Link>
            </motion.div>
          </div>

          {/* Interactive Architecture Preview Bento */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.25 }}
            className="mt-16 rounded-3xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#11141d]/95 backdrop-blur-xl p-6 sm:p-8 shadow-2xl nexora-glow"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-6 border-b border-slate-200 dark:border-white/10">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-rose-500" />
                <span className="w-3 h-3 rounded-full bg-amber-500" />
                <span className="w-3 h-3 rounded-full bg-emerald-500" />
                <span className="ml-3 text-xs font-mono text-slate-600 dark:text-slate-400">
                  nexora://workspace/telemetry-live
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                {t.landing.dbActiveStatus}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {localized.features.slice(0, 3).map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="p-5 rounded-2xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                        {item.badge}
                      </span>
                      <Icon className="w-5 h-5 text-violet-600 dark:text-violet-400" />
                    </div>
                    <p className="text-sm font-bold mb-2">{item.title}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </section>

        {/* Features Grid */}
        <section id="features" className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="text-xs font-bold uppercase tracking-widest text-violet-600 dark:text-violet-400">
              {t.landing.featuresBadge}
            </span>
            <h2 className="text-3xl sm:text-5xl font-black mt-2 mb-4">
              {t.landing.featuresHeading}
            </h2>
            <p className="text-slate-700 dark:text-slate-300">{t.landing.featuresSub}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {localized.features.map((feat, i) => {
              const Icon = feat.icon;
              return (
                <motion.div
                  key={feat.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.06 }}
                  className="nexora-card p-7 flex flex-col justify-between group hover:-translate-y-1"
                >
                  <div>
                    <div className="flex items-center justify-between mb-6">
                      <div
                        className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${feat.gradient} border border-violet-500/30 flex items-center justify-center`}
                      >
                        <Icon className="w-6 h-6 text-violet-600 dark:text-violet-400" />
                      </div>
                      <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-slate-200 dark:bg-white/10 text-slate-800 dark:text-slate-200">
                        {feat.badge}
                      </span>
                    </div>
                    <h3 className="text-xl font-bold mb-3 group-hover:text-violet-500 transition-colors">
                      {feat.title}
                    </h3>
                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {feat.desc}
                    </p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-slate-200 dark:border-white/10 flex items-center justify-between text-xs font-bold text-violet-600 dark:text-violet-400">
                    <span>{t.landing.availableNow}</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Advantages Section */}
        <section
          id="advantages"
          className="py-24 bg-slate-100 dark:bg-white/[0.02] border-y border-slate-200 dark:border-white/10"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <span className="text-xs font-bold uppercase tracking-widest text-blue-600 dark:text-blue-400">
                {t.landing.advBadge}
              </span>
              <h2 className="text-3xl sm:text-5xl font-black mt-2 mb-4">
                {t.landing.advHeading}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {localized.advantages.map((adv) => {
                const Icon = adv.icon;
                return (
                  <div key={adv.title} className="nexora-card p-6">
                    <div className="w-11 h-11 rounded-xl nexora-gradient-bg flex items-center justify-center mb-4 text-white">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-lg font-bold mb-2">{adv.title}</h3>
                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {adv.text}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section id="pricing" className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-violet-600 dark:text-violet-400">
              {t.landing.pricingBadge}
            </span>
            <h2 className="text-3xl sm:text-5xl font-black mt-2 mb-4">
              {t.landing.pricingHeading}
            </h2>

            <div className="inline-flex items-center p-1 rounded-xl bg-slate-200 dark:bg-white/10 border border-slate-300 dark:border-white/15 mt-4">
              <button
                type="button"
                onClick={() => setBillingCycle("monthly")}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
                  billingCycle === "monthly"
                    ? "nexora-gradient-bg text-white shadow"
                    : "text-slate-700 dark:text-slate-300"
                }`}
              >
                {t.landing.monthly}
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle("yearly")}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
                  billingCycle === "yearly"
                    ? "nexora-gradient-bg text-white shadow"
                    : "text-slate-700 dark:text-slate-300"
                }`}
              >
                {t.landing.yearly}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {localized.plans.map((plan) => (
              <div
                key={plan.name}
                className={`nexora-card p-8 flex flex-col justify-between relative ${
                  plan.popular
                    ? "ring-2 ring-violet-500 shadow-2xl shadow-violet-600/20"
                    : ""
                }`}
              >
                {plan.popular && (
                  <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full nexora-gradient-bg text-white text-xs font-bold uppercase tracking-wider">
                    {t.landing.popularBadge}
                  </span>
                )}
                <div>
                  <h3 className="text-2xl font-black mb-2">{plan.name}</h3>
                  <p className="text-sm text-slate-700 dark:text-slate-300 mb-6">
                    {plan.desc}
                  </p>
                  <div className="flex items-baseline gap-1 mb-8">
                    <span className="text-4xl sm:text-5xl font-black">
                      ${billingCycle === "monthly" ? plan.priceMonthly : plan.priceYearly}
                    </span>
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                      {t.landing.perMonth}
                    </span>
                  </div>
                  <ul className="space-y-3.5 mb-8">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-3 text-sm">
                        <Check className="w-4 h-4 text-violet-500 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  href={user ? "/dashboard" : "/register"}
                  className={`w-full py-3.5 rounded-xl font-bold text-sm text-center transition ${
                    plan.popular
                      ? "nexora-gradient-bg text-white shadow-lg shadow-violet-600/30 hover:opacity-95"
                      : "bg-slate-200 dark:bg-white/10 hover:bg-slate-300 dark:hover:bg-white/15"
                  }`}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ Section */}
        <section id="faq" className="py-24 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
          <div className="text-center mb-14">
            <span className="text-xs font-bold uppercase tracking-widest text-violet-600 dark:text-violet-400">
              {t.landing.faqBadge}
            </span>
            <h2 className="text-3xl sm:text-4xl font-black mt-2">
              {t.landing.faqHeading}
            </h2>
          </div>

          <div className="space-y-4">
            {localized.faqs.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="nexora-card overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full p-6 text-left flex items-center justify-between gap-4 font-bold text-base sm:text-lg"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-5 h-5 text-violet-500 shrink-0 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="px-6 pb-6 text-sm text-slate-700 dark:text-slate-300 leading-relaxed border-t border-slate-200 dark:border-white/10 pt-4"
                      >
                        {item.a}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-white/10 py-12 px-4 sm:px-6 lg:px-8 bg-white dark:bg-[#07090e]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg nexora-gradient-bg flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="font-black tracking-wider">NEXORA</span>
            <span className="text-xs text-slate-600 dark:text-slate-400">
              © {new Date().getFullYear()} NEXORA Technologies Inc. {t.landing.footerRights}
            </span>
          </div>
          <div className="flex items-center gap-6 text-xs font-bold text-slate-700 dark:text-slate-300">
            <Link href="/login" className="hover:text-violet-500">
              {t.nav.login}
            </Link>
            <Link href="/register" className="hover:text-violet-500">
              {t.nav.register}
            </Link>
            <Link href="/forgot-password" className="hover:text-violet-500">
              {t.landing.forgotPassword}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
