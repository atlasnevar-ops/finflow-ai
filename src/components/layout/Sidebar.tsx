import React from "react";
import {
  LayoutDashboard,
  ArrowLeftRight,
  PieChart,
  Bot,
  Crown,
  Settings,
  HelpCircle,
  Plus,
  Sun,
  Moon,
  ShieldCheck,
} from "lucide-react";

export type NavTab =
  | "dashboard"
  | "transactions"
  | "budgets"
  | "advisor"
  | "subscription"
  | "settings"
  | "support"
  | "admin";

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenAddModal: () => void;
  onToggleTheme?: () => void;
  theme?: "dark" | "light";
  isPro: boolean;
  isAdmin?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  onOpenAddModal,
  onToggleTheme,
  theme = "dark",
  isPro,
  isAdmin = false,
}) => {
  const isLight = theme === "light";
  interface NavItemDef {
    id: NavTab;
    label: string;
    icon: any;
    isAi?: boolean;
    badge?: string;
    isAdmin?: boolean;
  }

  const baseNavItems: NavItemDef[] = [
    { id: "dashboard", label: "Дашборд", icon: LayoutDashboard },
    { id: "transactions", label: "Транзакции", icon: ArrowLeftRight },
    { id: "budgets", label: "Бюджет и цели", icon: PieChart },
    { id: "advisor", label: "AI Советник", icon: Bot, isAi: true },
    { id: "subscription", label: "Тариф PRO", icon: Crown, badge: isPro ? "PRO" : "SALE" },
    { id: "settings", label: "Настройки", icon: Settings },
    { id: "support", label: "Поддержка & FAQ", icon: HelpCircle },
  ];

  const navItems: NavItemDef[] = isAdmin
    ? [...baseNavItems, { id: "admin", label: "Админ-панель", icon: ShieldCheck, badge: "ROOT", isAdmin: true }]
    : baseNavItems;

  return (
    <aside className="hidden lg:flex flex-col w-64 glass-sidebar min-h-screen p-5 shrink-0 z-20 transition-colors bg-white/95 dark:bg-[#07090E]/80 border-r border-slate-200 dark:border-white/10">
      {/* Brand Logo */}
      <div className="flex items-center gap-3 px-2 mb-8 cursor-pointer" onClick={() => onSelectTab("dashboard")}>
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#00F2FE] via-[#6366F1] to-[#FF4B72] p-[1.5px] shadow-[0_0_20px_rgba(0,242,254,0.3)]">
          <div className="w-full h-full bg-[#07090E] rounded-2xl flex items-center justify-center">
            <span className="font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-[#00F2FE] to-[#6366F1] text-lg font-mono">
              FF
            </span>
          </div>
        </div>
        <div>
          <h1 className="text-base font-extrabold tracking-tight flex items-center gap-1.5 text-slate-900 dark:text-white">
            FinFlow <span className="text-cyan-700 dark:text-[#00F2FE] font-mono text-xs font-bold px-1.5 py-0.5 rounded bg-cyan-500/10 dark:bg-[#00F2FE]/10 border border-cyan-500/30 dark:border-[#00F2FE]/30">AI</span>
          </h1>
          <p className="text-[11px] text-slate-500 dark:text-white/50 font-medium">Умный учет финансов</p>
        </div>
      </div>

      {/* Quick Add Action Button (FAB Desktop) */}
      <button
        id="desktop-sidebar-add-btn"
        onClick={onOpenAddModal}
        className="w-full py-3 px-4 rounded-xl font-bold text-sm bg-gradient-to-r from-[#00F2FE] to-[#6366F1] text-black hover:opacity-95 shadow-[0_0_25px_rgba(0,242,254,0.35)] transition-all flex items-center justify-center gap-2 active:scale-95 mb-6 group cursor-pointer"
      >
        <div className="w-5 h-5 rounded-lg bg-black/20 flex items-center justify-center text-black group-hover:rotate-90 transition-transform">
          <Plus size={16} />
        </div>
        <span>Новая запись / Голос</span>
      </button>

      {/* Main Navigation Items */}
      <nav className="flex-1 space-y-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              id={`sidebar-nav-${item.id}`}
              onClick={() => onSelectTab(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer ${
                isActive
                  ? "bg-slate-900 text-white dark:bg-white/10 dark:text-white shadow-sm"
                  : "text-slate-600 dark:text-white/60 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.04]"
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`p-1.5 rounded-lg transition-colors ${
                    isActive
                      ? "bg-white/20 text-cyan-300 dark:text-[#00F2FE]"
                      : "text-slate-500 dark:text-white/60 group-hover:text-slate-900 dark:group-hover:text-white"
                  }`}
                >
                  <Icon size={16} />
                </div>
                <span className="tracking-wide">{item.label}</span>
              </div>

              {item.badge && (
                <span
                  className={`text-[9px] font-mono font-extrabold px-2 py-0.5 rounded-full border ${
                    item.isAdmin
                      ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30"
                      : item.badge === "PRO"
                      ? "bg-gradient-to-r from-amber-400 to-amber-600 text-black border-transparent font-bold"
                      : "bg-[#00F2FE]/10 text-cyan-700 dark:text-[#00F2FE] border-[#00F2FE]/30"
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer Info & Quick Security Status */}
      <div className="pt-4 border-t border-slate-200 dark:border-white/10 space-y-3">
        {onToggleTheme && (
          <button
            onClick={onToggleTheme}
            className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-medium bg-slate-100 dark:bg-white/[0.04] text-slate-700 dark:text-white/70 hover:bg-slate-200 dark:hover:bg-white/[0.08] transition cursor-pointer"
          >
            <div className="flex items-center gap-2">
              {isLight ? <Sun size={14} className="text-amber-500" /> : <Moon size={14} className="text-cyan-300" />}
              <span>{isLight ? "Светлая тема" : "Тёмная тема"}</span>
            </div>
            <span className="text-[10px] text-slate-400 dark:text-white/40 uppercase font-mono">Сменить</span>
          </button>
        )}

        <div className="flex items-center justify-between px-2 text-[10px] text-slate-400 dark:text-white/40 font-mono">
          <span>Версия 2.5 Pro</span>
          <span className="flex items-center gap-1 text-emerald-600 dark:text-[#10B981]">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-[#10B981] animate-pulse" />
            AI Online
          </span>
        </div>
      </div>
    </aside>
  );
};
