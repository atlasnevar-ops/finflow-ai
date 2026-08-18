import React from "react";
import { PeriodFilter } from "../../types";

interface PeriodSelectorProps {
  currentPeriod: PeriodFilter;
  onSelectPeriod: (period: PeriodFilter) => void;
}

export const PeriodSelector: React.FC<PeriodSelectorProps> = ({
  currentPeriod,
  onSelectPeriod,
}) => {
  const periods: { id: PeriodFilter; label: string }[] = [
    { id: "day", label: "День" },
    { id: "week", label: "Неделя" },
    { id: "month", label: "Месяц" },
    { id: "year", label: "Год" },
  ];

  return (
    <div className="flex items-center p-1 rounded-2xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 w-fit max-w-full">
      {periods.map((p) => {
        const isActive = currentPeriod === p.id;
        return (
          <button
            key={p.id}
            id={`period-btn-${p.id}`}
            onClick={() => onSelectPeriod(p.id)}
            className={`px-3.5 sm:px-5 py-1.5 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer ${
              isActive
                ? "bg-slate-900 text-white dark:bg-gradient-to-r dark:from-[#00F2FE]/20 dark:to-[#6366F1]/20 dark:border dark:border-[#00F2FE]/40 dark:text-white shadow-sm"
                : "text-slate-600 dark:text-white/60 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/[0.04]"
            }`}
          >
            {p.label}
          </button>
        );
      })}
    </div>
  );
};
