import React, { useState, useEffect, useMemo } from "react";
import { UserProfile, Transaction, Subscription, SavingsGoal } from "../../types";
import { Eye, EyeOff, Bell, Sparkles, Shield, X, Sun, Moon } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { generateLiveNotifications, AppNotification } from "../../lib/notifications";

interface NavbarProps {
  profile?: UserProfile;
  transactions?: Transaction[];
  subscriptions?: Subscription[];
  goals?: SavingsGoal[];
  currency?: string;
  stealth?: boolean;
  onToggleStealth: () => void;
  onToggleTheme?: () => void;
  onOpenSettings: () => void;
  onOpenSubscription: () => void;
  onLock?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  profile,
  transactions = [],
  subscriptions = [],
  goals = [],
  currency = "RUB",
  stealth = false,
  onToggleStealth,
  onToggleTheme,
  onOpenSettings,
  onOpenSubscription,
  onLock,
}) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const isStealth = stealth || Boolean(profile?.stealthModeEnabled);
  const userName = profile?.name || "Пользователь";
  const isPro = Boolean(profile?.isPro);
  const isLight = profile?.theme === "light";
  const avatarUrl = profile?.avatarUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80";

  // Dynamic live notifications calculated from subscriptions, limits & goals
  const initialNotifications = useMemo(() => {
    return generateLiveNotifications(transactions, subscriptions, goals, currency);
  }, [transactions, subscriptions, goals, currency]);

  const [notifications, setNotifications] = useState<AppNotification[]>(initialNotifications);

  useEffect(() => {
    setNotifications(initialNotifications);
  }, [initialNotifications]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  return (
    <header className="sticky top-0 z-30 w-full glass-nav px-4 sm:px-8 py-3.5 transition-all bg-white/95 dark:bg-[#07090E]/80 border-b border-slate-200 dark:border-white/10">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* User Info & Greeting */}
        <div className="flex items-center gap-3">
          <div
            id="user-avatar-btn"
            onClick={onOpenSettings}
            className="relative cursor-pointer group"
          >
            <div className="w-10 h-10 rounded-full p-[1.5px] bg-gradient-to-tr from-[#00F2FE] via-[#6366F1] to-[#FF4B72]">
              <img
                src={avatarUrl}
                alt={userName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover rounded-full group-hover:scale-105 transition-transform"
              />
            </div>
            {isPro && (
              <span className="absolute -bottom-1 -right-1 bg-gradient-to-r from-amber-400 to-amber-600 text-black text-[9px] font-extrabold px-1.5 py-0.2 rounded-full border border-black shadow-lg">
                PRO
              </span>
            )}
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 dark:text-white/60 font-medium">Привет,</span>
              <span className="text-sm font-bold text-slate-900 dark:text-white tracking-tight truncate max-w-[140px] sm:max-w-[200px]">
                {userName.split(" ")[0]}
              </span>
              <button
                id="pro-badge-top"
                onClick={onOpenSubscription}
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#00F2FE]/10 text-cyan-700 dark:text-[#00F2FE] border border-[#00F2FE]/30 hover:bg-[#00F2FE]/20 transition cursor-pointer"
              >
                <Sparkles size={10} />
                {isPro ? "PRO АКТИВЕН" : "UPGRADE PRO"}
              </button>
            </div>
            <p className="text-[11px] text-cyan-600 dark:text-[#00F2FE] flex items-center gap-1 font-mono">
              <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" />
              AI Синхронизирован
            </p>
          </div>
        </div>

        {/* Right Tools: Theme Switcher, Stealth, Notifications, FaceID status */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Theme Switcher Toggle */}
          {onToggleTheme && (
            <button
              id="theme-toggle-btn"
              onClick={onToggleTheme}
              title={isLight ? "Включить темную тему" : "Включить светлую тему"}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 dark:bg-white/[0.04] bg-slate-100 hover:bg-slate-200 text-amber-600 dark:text-amber-300 transition-all active:scale-95 flex items-center justify-center cursor-pointer shadow-sm"
            >
              {isLight ? (
                <Sun size={18} className="text-amber-500" />
              ) : (
                <Moon size={18} className="text-cyan-300" />
              )}
            </button>
          )}

          {/* Stealth Mode Eye Toggle */}
          <button
            id="stealth-mode-toggle"
            onClick={onToggleStealth}
            title={isStealth ? "Показать баланс" : "Скрыть баланс (Режим скрытности)"}
            className={`p-2.5 rounded-xl border transition-all active:scale-95 flex items-center justify-center cursor-pointer ${
              isStealth
                ? "bg-[#00F2FE]/15 border-[#00F2FE]/40 text-cyan-700 dark:text-[#00F2FE] shadow-[0_0_15px_rgba(0,242,254,0.2)]"
                : "bg-slate-100 dark:bg-white/[0.04] border-slate-200 dark:border-white/10 text-slate-700 dark:text-white/70 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-white/[0.08]"
            }`}
          >
            {isStealth ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>

          {/* Notifications Bell */}
          <div className="relative">
            <button
              id="notifications-toggle"
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2.5 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-white/80 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-white/[0.08] transition-all active:scale-95 relative cursor-pointer"
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-[#FF4B72] ring-2 ring-white dark:ring-[#07090E]" />
              )}
            </button>

            {/* Notifications Popover */}
            <AnimatePresence>
              {showNotifications && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  transition={{ type: "spring", damping: 25, stiffness: 350 }}
                  className="absolute right-0 mt-3 w-80 sm:w-96 rounded-2xl bg-white dark:bg-[#0c1017] border border-slate-200 dark:border-white/15 p-4 shadow-[0_20px_50px_rgba(0,0,0,0.25)] z-50 text-left"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/10">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">Уведомления</h4>
                      {unreadCount > 0 && (
                        <span className="text-[10px] bg-[#FF4B72]/15 text-[#FF4B72] px-2 py-0.5 rounded-full font-bold">
                          {unreadCount} новых
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={markAllRead}
                        className="text-[11px] font-semibold text-cyan-600 dark:text-[#00F2FE] hover:underline cursor-pointer"
                      >
                        Прочитать все
                      </button>
                      <button
                        onClick={() => setShowNotifications(false)}
                        className="text-slate-400 hover:text-slate-900 dark:hover:text-white p-1 cursor-pointer"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-white/5 max-h-80 overflow-y-auto mt-2">
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`py-3 px-2 flex items-start gap-3 rounded-xl transition ${
                          !n.read ? "bg-slate-50 dark:bg-white/[0.04]" : "hover:bg-slate-50/60 dark:hover:bg-white/[0.02]"
                        }`}
                      >
                        <div
                          className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${
                            n.type === "subscription"
                              ? "bg-[#A55EEA] shadow-[0_0_8px_rgba(165,94,234,0.5)]"
                              : n.type === "budget"
                              ? "bg-[#FF4B72] shadow-[0_0_8px_rgba(255,75,114,0.5)]"
                              : "bg-[#00F2FE] shadow-[0_0_8px_rgba(0,242,254,0.5)]"
                          }`}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-white">{n.title}</p>
                          <p className="text-[11px] text-slate-600 dark:text-white/70 mt-0.5 leading-relaxed">{n.desc}</p>
                          <span className="text-[10px] text-slate-400 dark:text-white/40 font-mono mt-1 block">{n.time}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Biometric Shield Status Indicator */}
          <div
            title="Защита Face ID / Touch ID активна"
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-600 dark:text-white/70 text-xs font-mono"
          >
            <Shield size={14} className="text-[#10B981]" />
            <span>PIN: {profile?.pinHash ? "••••" : "НЕТ"}</span>
          </div>
        </div>
      </div>
    </header>
  );
};
