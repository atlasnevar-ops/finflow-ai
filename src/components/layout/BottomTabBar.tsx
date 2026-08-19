import React from "react";
import { LayoutDashboard, ArrowLeftRight, PieChart, Bot, Plus, Settings } from "lucide-react";
import { NavTab } from "./Sidebar";

interface BottomTabBarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenAddModal: () => void;
}

export const BottomTabBar: React.FC<BottomTabBarProps> = ({
  activeTab,
  onSelectTab,
  onOpenAddModal,
}) => {
  const tabs = [
    { id: "dashboard" as NavTab, label: "Дашборд", icon: LayoutDashboard },
    { id: "transactions" as NavTab, label: "История", icon: ArrowLeftRight },
    { id: "fab" as const, label: "", icon: Plus, isFab: true },
    { id: "advisor" as NavTab, label: "AI Советник", icon: Bot, isAi: true },
    { id: "settings" as NavTab, label: "Настройки", icon: Settings },
  ];

  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#07090E]/90 backdrop-blur-2xl pb-safe border-t border-slate-200 dark:border-white/10 shadow-[0_-4px_20px_rgba(0,0,0,0.08)]">
      <div className="flex items-center justify-around px-2 py-2 max-w-lg mx-auto">
        {tabs.map((item) => {
          if (item.isFab) {
            return (
              <div key="fab-btn" className="relative -top-5 flex justify-center">
                <button
                  id="mobile-bottom-fab-add"
                  type="button"
                  onClick={onOpenAddModal}
                  className="w-14 h-14 rounded-full bg-gradient-to-tr from-[#00F2FE] via-[#6366F1] to-[#FF4B72] p-[2px] shadow-[0_0_25px_rgba(0,242,254,0.5)] active:scale-90 transition-transform cursor-pointer"
                >
                  <div className="w-full h-full bg-[#07090E] rounded-full flex items-center justify-center text-[#00F2FE] hover:text-white transition-colors">
                    <Plus size={26} strokeWidth={2.5} />
                  </div>
                </button>
              </div>
            );
          }

          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              id={`tab-${item.id}`}
              type="button"
              onClick={() => onSelectTab(item.id as NavTab)}
              className={`flex flex-col items-center justify-center w-16 py-1 rounded-xl transition-all cursor-pointer ${
                isActive
                  ? "text-cyan-600 dark:text-[#00F2FE]"
                  : "text-slate-500 dark:text-white/40 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <div className="relative">
                <Icon size={20} strokeWidth={isActive ? 2.5 : 1.8} />
                {item.isAi && (
                  <span className="absolute -top-0.5 -right-1 w-1.5 h-1.5 rounded-full bg-[#00F2FE] animate-ping" />
                )}
              </div>
              <span className={`text-[10px] mt-1 font-medium ${isActive ? "font-bold text-cyan-600 dark:text-[#00F2FE]" : ""}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
