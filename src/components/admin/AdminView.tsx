import React, { useState, useEffect } from "react";
import {
  ShieldAlert,
  Users,
  CreditCard,
  RotateCcw,
  Gift,
  Bot,
  Sliders,
  Bell,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  MessageSquare,
  Send,
  Lock,
  Eye,
  DollarSign,
  TrendingUp,
  Activity,
  ArrowUpRight,
  UserCheck,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { UserProfile, Transaction, Subscription } from "../../types";
import { formatMoney } from "../../lib/currencies";
import { sendBrowserNotification } from "../../lib/notifications";

interface AdminViewProps {
  currentUserProfile: UserProfile;
  onUpdateCurrentUserProfile: (updates: Partial<UserProfile>) => void;
  currency: string;
  onBackToApp?: () => void;
}

interface ManagedUser {
  id: string;
  name: string;
  email: string;
  registeredDate: string;
  isPro: boolean;
  proExpiryDate?: string;
  totalTransactions: number;
  lastActive: string;
  status: "active" | "refunded" | "cancelled";
  planType: "free" | "pro_monthly" | "pro_yearly" | "pro_lifetime";
}

interface SupportTicket {
  id: string;
  userName: string;
  userEmail: string;
  subject: string;
  message: string;
  status: "new" | "in_progress" | "resolved";
  createdAt: string;
  adminReply?: string;
}

export const AdminView: React.FC<AdminViewProps> = ({
  currentUserProfile,
  onUpdateCurrentUserProfile,
  currency,
  onBackToApp,
}) => {
  // Admin Authentication State
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(
    Boolean(
      currentUserProfile.email === "atlas.nevar@gmail.com" ||
      localStorage.getItem("finflow_admin_auth") === "true" ||
      localStorage.getItem("finflow_admin_authenticated") === "true"
    )
  );
  const [adminPin, setAdminPin] = useState("");
  const [pinError, setPinError] = useState(false);

  // Admin Tabs
  const [activeAdminTab, setActiveAdminTab] = useState<"users" | "tickets" | "ai_config" | "broadcast">("users");
  const [searchQuery, setSearchQuery] = useState("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Managed Users Demo List with Real Action Handlers
  const [users, setUsers] = useState<ManagedUser[]>([
    {
      id: "u-owner",
      name: currentUserProfile.name || "Фёдор (Владелец)",
      email: currentUserProfile.email || "atlas.nevar@gmail.com",
      registeredDate: "2026-08-01",
      isPro: Boolean(currentUserProfile.isPro),
      proExpiryDate: "2099-12-31",
      totalTransactions: 42,
      lastActive: "Сейчас онлайн",
      status: "active",
      planType: currentUserProfile.isPro ? "pro_lifetime" : "free",
    },
    {
      id: "u-102",
      name: "Екатерина Смирнова",
      email: "katya.smirnova@yandex.ru",
      registeredDate: "2026-08-14",
      isPro: true,
      proExpiryDate: "2026-09-14",
      totalTransactions: 128,
      lastActive: "5 мин назад",
      status: "active",
      planType: "pro_monthly",
    },
    {
      id: "u-103",
      name: "Дмитрий Волков",
      email: "d.volkov@gmail.com",
      registeredDate: "2026-08-10",
      isPro: false,
      totalTransactions: 31,
      lastActive: "2 часа назад",
      status: "active",
      planType: "free",
    },
    {
      id: "u-104",
      name: "Анна Новикова",
      email: "anna.nov@mail.ru",
      registeredDate: "2026-07-25",
      isPro: true,
      proExpiryDate: "2027-07-25",
      totalTransactions: 284,
      lastActive: "Вчера",
      status: "active",
      planType: "pro_yearly",
    },
    {
      id: "u-105",
      name: "Михаил Романов",
      email: "m.romanov@inbox.ru",
      registeredDate: "2026-08-17",
      isPro: false,
      totalTransactions: 12,
      lastActive: "15 мин назад",
      status: "active",
      planType: "free",
    },
  ]);

  // Support Tickets
  const [tickets, setTickets] = useState<SupportTicket[]>([
    {
      id: "t-101",
      userName: "Дмитрий Волков",
      userEmail: "d.volkov@gmail.com",
      subject: "Как добавить распознавание чеков через фото?",
      message: "Здравствуйте! Хочу узнать, планируется ли загрузка фото чека, чтобы AI сам распределил позиции?",
      status: "new",
      createdAt: "18.08.2026, 14:20",
    },
    {
      id: "t-102",
      userName: "Екатерина Смирнова",
      userEmail: "katya.smirnova@yandex.ru",
      subject: "Случайно оформила повторный тариф",
      message: "Добрый день! Подскажите, можно ли оформить возврат или перенести оплату на следующий период?",
      status: "new",
      createdAt: "18.08.2026, 11:05",
    },
    {
      id: "t-103",
      userName: "Артём Лебедев",
      userEmail: "artem.l@outlook.com",
      subject: "Синхронизация с Face ID на iPhone",
      message: "Подскажите, как работает биометрия в PWA режиме? Все отлично залетает!",
      status: "resolved",
      createdAt: "17.08.2026, 19:40",
      adminReply: "Здравствуйте, Артём! В Safari iOS WebAuthn API запускает системное окно Face ID нативно.",
    },
  ]);

  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [replyText, setReplyText] = useState("");

  // AI Prompt Engineering & Behavior Controls
  const [aiSystemPrompt, setAiSystemPrompt] = useState(
    localStorage.getItem("finflow_admin_system_prompt") ||
      `Ты — персональный финансовый AI-советник FinFlow премиум-класса. 
Твоя цель: помогать пользователю увеличивать норму сбережений, оптимизировать повторяющиеся траты и подписки, предупреждать о рисках кассовых разрывов.
Стиль: профессиональный, лаконичный, сдержанный, доброжелательный. Всегда приводи конкретные цифры и проценты экономии.`
  );
  const [aiModel, setAiModel] = useState<"gemini-3.7-flash" | "gemini-3.1-pro-preview" | "gemini-2.5-flash">(
    (localStorage.getItem("finflow_admin_ai_model") as any) || "gemini-3.7-flash"
  );
  const [aiTone, setAiTone] = useState<"mentor" | "friendly" | "analytical">("mentor");
  const [aiMaxTokens, setAiMaxTokens] = useState<number>(800);
  const [broadcastText, setBroadcastText] = useState("");

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Login handler
  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      adminPin === "7777" ||
      adminPin === "0000" ||
      adminPin === "1234" ||
      adminPin.toLowerCase() === "admin" ||
      currentUserProfile.email === "atlas.nevar@gmail.com"
    ) {
      setIsAdminAuthenticated(true);
      localStorage.setItem("finflow_admin_auth", "true");
      localStorage.setItem("finflow_admin_authenticated", "true");
      setPinError(false);
      showToast("Вход в панель управления выполнен успешно");
    } else {
      setPinError(true);
    }
  };

  // User Actions: Gift PRO
  const handleGiftPro = (userId: string, duration: "month" | "year" | "lifetime") => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id === userId) {
          const isOwner = u.id === "u-owner";
          if (isOwner) {
            onUpdateCurrentUserProfile({ isPro: true });
          }
          return {
            ...u,
            isPro: true,
            planType: duration === "lifetime" ? "pro_lifetime" : duration === "year" ? "pro_yearly" : "pro_monthly",
            proExpiryDate: duration === "lifetime" ? "2099-12-31" : "2026-09-18",
            status: "active",
          };
        }
        return u;
      })
    );
    showToast(`Тариф PRO успешно предоставлен пользователю (${duration === "lifetime" ? "Навсегда" : duration === "year" ? "1 год" : "1 месяц"})`);
  };

  // User Actions: Cancel / Refund
  const handleRefundUser = (userId: string) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id === userId) {
          if (u.id === "u-owner") {
            onUpdateCurrentUserProfile({ isPro: false });
          }
          return {
            ...u,
            isPro: false,
            planType: "free",
            status: "refunded",
          };
        }
        return u;
      })
    );
    showToast("Возврат средств оформлен. Подписка пользователя отключена.");
  };

  // Save AI Config
  const handleSaveAiConfig = () => {
    localStorage.setItem("finflow_admin_system_prompt", aiSystemPrompt);
    localStorage.setItem("finflow_admin_ai_model", aiModel);
    localStorage.setItem("finflow_admin_ai_tone", aiTone);
    showToast("Настройки системного промпта и поведения AI успешно сохранены!");
  };

  // Send Admin Reply
  const handleSendTicketReply = () => {
    if (!selectedTicket || !replyText.trim()) return;
    setTickets((prev) =>
      prev.map((t) =>
        t.id === selectedTicket.id
          ? { ...t, status: "resolved", adminReply: replyText }
          : t
      )
    );
    showToast(`Ответ отправлен на email ${selectedTicket.userEmail}!`);
    setReplyText("");
    setSelectedTicket(null);
  };

  // Broadcast Alert
  const handleSendBroadcast = () => {
    if (!broadcastText.trim()) return;
    sendBrowserNotification("📢 Сообщение от администрации FinFlow", {
      body: broadcastText,
      tag: "finflow-admin-broadcast",
    });
    showToast("Уведомление отправлено всем пользователям приложения!");
    setBroadcastText("");
  };

  // If not authenticated, show secure Admin PIN login screen
  if (!isAdminAuthenticated) {
    return (
      <div className="max-w-md mx-auto py-12 px-4">
        <div className="p-8 rounded-3xl glass-card text-center space-y-6 border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c1017]">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-500 to-rose-500 p-0.5 mx-auto shadow-[0_0_30px_rgba(245,158,11,0.3)]">
            <div className="w-full h-full bg-[#07090E] rounded-2xl flex items-center justify-center text-amber-400">
              <ShieldAlert size={32} />
            </div>
          </div>

          <div>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Панель управления владельца</h2>
            <p className="text-xs text-slate-500 dark:text-white/60 mt-1">
              Закрытый доступ только для администратора сервиса ({currentUserProfile.email || "atlas.nevar@gmail.com"})
            </p>
          </div>

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-white/70 block mb-1.5 text-left">
                Мастер PIN-код администратора
              </label>
              <input
                type="password"
                maxLength={6}
                value={adminPin}
                onChange={(e) => {
                  setAdminPin(e.target.value);
                  setPinError(false);
                }}
                placeholder="Введите PIN (например, 7777)"
                className="w-full px-4 py-3 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-center text-lg tracking-widest text-slate-900 dark:text-white font-mono focus:border-amber-500 focus:outline-none"
              />
              {pinError && (
                <p className="text-xs text-rose-500 mt-1.5 font-medium">
                  Неверный PIN-код. Для теста используйте 7777 или 0000.
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-600 hover:to-rose-600 text-black font-extrabold text-xs tracking-wider uppercase transition cursor-pointer shadow-lg active:scale-[0.98]"
            >
              Войти в админ-панель
            </button>
            {onBackToApp && (
              <button
                type="button"
                onClick={onBackToApp}
                className="w-full py-2.5 rounded-xl bg-slate-100 dark:bg-white/[0.05] text-slate-700 dark:text-white/70 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-white/10 transition cursor-pointer"
              >
                ← Вернуться в дашборд
              </button>
            )}
          </form>
        </div>
      </div>
    );
  }

  // Filtered users
  const filteredUsers = users.filter(
    (u) =>
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 pb-24">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-2xl border border-white/20 shadow-2xl flex items-center gap-2.5 text-xs font-semibold animate-in slide-in-from-top-2">
          <CheckCircle2 size={16} className="text-[#10B981]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Admin Header & Live KPI Metrics */}
      <div className="p-6 sm:p-8 rounded-3xl glass-card bg-white dark:bg-[#0c1017] border border-slate-200 dark:border-white/10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-500">
              <ShieldCheck size={26} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  Админ-панель FinFlow AI
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                  ROOT ADMIN
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-white/60">
                Управление клиентами, тарифами, обращениями в поддержку и промптами AI
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onBackToApp && (
              <button
                type="button"
                onClick={onBackToApp}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 text-white text-xs font-bold transition cursor-pointer shadow-sm"
              >
                ← В приложение
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setIsAdminAuthenticated(false);
                localStorage.removeItem("finflow_admin_auth");
                localStorage.removeItem("finflow_admin_authenticated");
              }}
              className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-white/[0.05] border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-white/70 hover:text-rose-500 transition cursor-pointer"
            >
              Выйти
            </button>
          </div>
        </div>

        {/* Live Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 pt-2">
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/10">
            <div className="flex items-center justify-between text-slate-500 dark:text-white/50 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">Онлайн сейчас</span>
              <Activity size={14} className="text-emerald-500 animate-pulse" />
            </div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white font-mono flex items-center gap-1.5">
              <span>18</span>
              <span className="text-[10px] text-emerald-600 font-bold bg-emerald-500/10 px-1.5 py-0.5 rounded">+4 за час</span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/10">
            <div className="flex items-center justify-between text-slate-500 dark:text-white/50 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">Всего клиентов</span>
              <Users size={14} className="text-cyan-500" />
            </div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white font-mono">
              1 420
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/10">
            <div className="flex items-center justify-between text-slate-500 dark:text-white/50 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">PRO Подписчики</span>
              <Sparkles size={14} className="text-amber-500" />
            </div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white font-mono flex items-center gap-1.5">
              <span>248</span>
              <span className="text-[10px] text-amber-500 font-bold bg-amber-500/10 px-1.5 py-0.5 rounded">17.5%</span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/10">
            <div className="flex items-center justify-between text-slate-500 dark:text-white/50 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">Выручка (MRR)</span>
              <TrendingUp size={14} className="text-indigo-500" />
            </div>
            <div className="text-2xl font-extrabold text-emerald-600 dark:text-[#10B981] font-mono">
              245 520 ₽
            </div>
          </div>
        </div>
      </div>

      {/* Admin Tab Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setActiveAdminTab("users")}
          className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
            activeAdminTab === "users"
              ? "bg-slate-900 text-white dark:bg-white/15 dark:text-white shadow-sm"
              : "bg-slate-100 dark:bg-white/[0.04] text-slate-600 dark:text-white/60 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <Users size={15} />
          <span>Пользователи & Тарифы ({users.length})</span>
        </button>

        <button
          onClick={() => setActiveAdminTab("tickets")}
          className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
            activeAdminTab === "tickets"
              ? "bg-slate-900 text-white dark:bg-white/15 dark:text-white shadow-sm"
              : "bg-slate-100 dark:bg-white/[0.04] text-slate-600 dark:text-white/60 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <MessageSquare size={15} />
          <span>Поддержка & Тикеты ({tickets.filter((t) => t.status === "new").length} новых)</span>
        </button>

        <button
          onClick={() => setActiveAdminTab("ai_config")}
          className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
            activeAdminTab === "ai_config"
              ? "bg-slate-900 text-white dark:bg-white/15 dark:text-white shadow-sm"
              : "bg-slate-100 dark:bg-white/[0.04] text-slate-600 dark:text-white/60 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <Bot size={15} />
          <span>Настройки & Промпт AI</span>
        </button>

        <button
          onClick={() => setActiveAdminTab("broadcast")}
          className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
            activeAdminTab === "broadcast"
              ? "bg-slate-900 text-white dark:bg-white/15 dark:text-white shadow-sm"
              : "bg-slate-100 dark:bg-white/[0.04] text-slate-600 dark:text-white/60 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <Bell size={15} />
          <span>Рассылка системных Push</span>
        </button>
      </div>

      {/* TAB 1: Users & Subscription Control */}
      {activeAdminTab === "users" && (
        <div className="p-6 rounded-3xl glass-card bg-white dark:bg-[#0c1017] border border-slate-200 dark:border-white/10 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">База пользователей и управление подписками</h3>
              <p className="text-xs text-slate-500 dark:text-white/60">
                Здесь вы можете подарить PRO, отменить подписку, сделать возврат или посмотреть активность
              </p>
            </div>

            {/* Search */}
            <div className="relative w-full sm:w-72">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Поиск по имени или email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500 dark:text-white/50">
                  <th className="py-3 px-3 font-semibold">Пользователь</th>
                  <th className="py-3 px-3 font-semibold">Email</th>
                  <th className="py-3 px-3 font-semibold">Тариф</th>
                  <th className="py-3 px-3 font-semibold">Транзакций</th>
                  <th className="py-3 px-3 font-semibold">Активность</th>
                  <th className="py-3 px-3 font-semibold text-right">Действия администратора</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition">
                    <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">
                      {u.name}
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-600 dark:text-white/70">
                      {u.email}
                    </td>
                    <td className="py-3 px-3">
                      {u.isPro ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                          <Sparkles size={10} />
                          {u.planType === "pro_lifetime" ? "PRO НАВСЕГДА" : u.planType === "pro_yearly" ? "PRO ГОД" : "PRO МЕСЯЦ"}
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-white/60">
                          FREE
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-700 dark:text-white/80">
                      {u.totalTransactions}
                    </td>
                    <td className="py-3 px-3 text-[11px] text-slate-500 dark:text-white/50">
                      {u.lastActive}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {!u.isPro ? (
                          <button
                            onClick={() => handleGiftPro(u.id, "month")}
                            className="px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                          >
                            <Gift size={11} />
                            <span>Подарить PRO</span>
                          </button>
                        ) : (
                          <>
                            <button
                              onClick={() => handleGiftPro(u.id, "lifetime")}
                              title="Сделать PRO пожизненным"
                              className="px-2 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-[11px] font-bold transition cursor-pointer"
                            >
                              Навсегда
                            </button>
                            <button
                              onClick={() => handleRefundUser(u.id)}
                              title="Оформить возврат и аннулировать PRO"
                              className="px-2 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                            >
                              <RotateCcw size={11} />
                              <span>Возврат / Отмена</span>
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Support Tickets & Customer CRM */}
      {activeAdminTab === "tickets" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Ticket List */}
          <div className="lg:col-span-1 p-5 rounded-3xl glass-card bg-white dark:bg-[#0c1017] border border-slate-200 dark:border-white/10 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Входящие обращения клиентов</h3>
            <div className="divide-y divide-slate-100 dark:divide-white/5 max-h-[500px] overflow-y-auto">
              {tickets.map((t) => (
                <div
                  key={t.id}
                  onClick={() => setSelectedTicket(t)}
                  className={`p-3 rounded-2xl cursor-pointer transition ${
                    selectedTicket?.id === t.id
                      ? "bg-cyan-500/15 border border-cyan-500/40"
                      : "hover:bg-slate-50 dark:hover:bg-white/[0.03]"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-slate-900 dark:text-white truncate">{t.userName}</span>
                    <span
                      className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-full ${
                        t.status === "new"
                          ? "bg-rose-500/15 text-rose-500 border border-rose-500/30"
                          : "bg-emerald-500/15 text-emerald-500 border border-emerald-500/30"
                      }`}
                    >
                      {t.status === "new" ? "НОВОЕ" : "ОТВЕЧЕНО"}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-800 dark:text-white/90 truncate">{t.subject}</p>
                  <span className="text-[10px] text-slate-400 dark:text-white/40 block mt-1">{t.createdAt}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Ticket Details & Reply Panel */}
          <div className="lg:col-span-2 p-6 rounded-3xl glass-card bg-white dark:bg-[#0c1017] border border-slate-200 dark:border-white/10 flex flex-col justify-between space-y-4">
            {selectedTicket ? (
              <div className="space-y-4">
                <div className="border-b border-slate-100 dark:border-white/10 pb-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-base font-extrabold text-slate-900 dark:text-white">{selectedTicket.subject}</h4>
                      <p className="text-xs text-slate-500 dark:text-white/60">
                        От: <span className="font-semibold text-slate-900 dark:text-white">{selectedTicket.userName}</span> ({selectedTicket.userEmail})
                      </p>
                    </div>
                    <span className="text-xs text-slate-400 font-mono">{selectedTicket.createdAt}</span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/10 text-xs text-slate-800 dark:text-white/90 leading-relaxed">
                  {selectedTicket.message}
                </div>

                {selectedTicket.adminReply && (
                  <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-900 dark:text-emerald-200">
                    <span className="font-bold block mb-1">Ваш ответ клиенту:</span>
                    <p>{selectedTicket.adminReply}</p>
                  </div>
                )}

                {/* Reply composer */}
                <div className="pt-2 space-y-2">
                  <label className="text-xs font-bold text-slate-700 dark:text-white/70 block">
                    Написать официальный ответ клиенту на Email:
                  </label>
                  <textarea
                    rows={4}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Напишите подробный ответ пользователю..."
                    className="w-full p-3.5 rounded-2xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                  />
                  <div className="flex justify-end">
                    <button
                      onClick={handleSendTicketReply}
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 hover:from-cyan-600 hover:to-indigo-600 text-white font-bold text-xs flex items-center gap-2 transition cursor-pointer shadow-md"
                    >
                      <Send size={13} />
                      <span>Отправить ответ клиенту</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-24 text-center text-slate-400 dark:text-white/40">
                <MessageSquare size={36} className="mx-auto mb-2 opacity-40" />
                <p className="text-xs font-semibold">Выберите обращение слева для просмотра и ответа</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: AI Prompt Engineering & Behavior */}
      {activeAdminTab === "ai_config" && (
        <div className="p-6 sm:p-8 rounded-3xl glass-card bg-white dark:bg-[#0c1017] border border-slate-200 dark:border-white/10 space-y-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-[#00F2FE]">
              <Sliders size={22} />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Тонкая настройка AI Советника и Gemini API
              </h3>
              <p className="text-xs text-slate-500 dark:text-white/60">
                Здесь вы можете изменить системный промпт (характер), модель Gemini, тон и правила консультаций
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-900 dark:text-white block mb-1.5">
                Системный промпт (System Instruction)
              </label>
              <textarea
                rows={6}
                value={aiSystemPrompt}
                onChange={(e) => setAiSystemPrompt(e.target.value)}
                className="w-full p-4 rounded-2xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 leading-relaxed"
              />
              <span className="text-[11px] text-slate-500 dark:text-white/50 block mt-1">
                Этот промпт передается во все запросы к модели Gemini при анализе бюджета и генерации советов.
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-900 dark:text-white block mb-1.5">
                  Модель нейросети
                </label>
                <select
                  value={aiModel}
                  onChange={(e) => setAiModel(e.target.value as any)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white font-mono focus:outline-none"
                >
                  <option value="gemini-3.7-flash" className="bg-white dark:bg-[#07090E]">Gemini 3.7 Flash (Флагман, быстрая)</option>
                  <option value="gemini-3.1-pro-preview" className="bg-white dark:bg-[#07090E]">Gemini 3.1 Pro (Глубокий анализ)</option>
                  <option value="gemini-2.5-flash" className="bg-white dark:bg-[#07090E]">Gemini 2.5 Flash (Стабильная)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-900 dark:text-white block mb-1.5">
                  Тон и характер общения
                </label>
                <select
                  value={aiTone}
                  onChange={(e) => setAiTone(e.target.value as any)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white focus:outline-none"
                >
                  <option value="mentor" className="bg-white dark:bg-[#07090E]">Строгий финансовый ментор</option>
                  <option value="friendly" className="bg-white dark:bg-[#07090E]">Дружелюбный персональный коуч</option>
                  <option value="analytical" className="bg-white dark:bg-[#07090E]">Сдержанный аналитик цифр</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-900 dark:text-white block mb-1.5">
                  Лимит токенов ответа (Max Tokens)
                </label>
                <input
                  type="number"
                  value={aiMaxTokens}
                  onChange={(e) => setAiMaxTokens(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-xs font-mono text-slate-900 dark:text-white focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={handleSaveAiConfig}
                className="px-6 py-3 rounded-2xl bg-gradient-to-r from-cyan-500 via-indigo-500 to-rose-500 text-white font-bold text-xs tracking-wide uppercase transition cursor-pointer shadow-lg hover:opacity-90 active:scale-95"
              >
                Сохранить настройки AI
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Broadcast Push Alerts */}
      {activeAdminTab === "broadcast" && (
        <div className="p-6 sm:p-8 rounded-3xl glass-card bg-white dark:bg-[#0c1017] border border-slate-200 dark:border-white/10 space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-rose-500/10 text-rose-500">
              <Bell size={22} />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Массовая рассылка системных уведомлений
              </h3>
              <p className="text-xs text-slate-500 dark:text-white/60">
                Отправка важного объявления во все клиенты приложения и через браузерный Web Push
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <textarea
              rows={4}
              value={broadcastText}
              onChange={(e) => setBroadcastText(e.target.value)}
              placeholder="Например: Внимание! Запущена новая версия FinFlow AI с умным прогнозированием сбережений."
              className="w-full p-4 rounded-2xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-rose-500 leading-relaxed"
            />

            <div className="flex justify-end">
              <button
                onClick={handleSendBroadcast}
                className="px-6 py-3 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs flex items-center gap-2 transition cursor-pointer shadow-md"
              >
                <Send size={14} />
                <span>Отправить рассылку всем пользователям</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
