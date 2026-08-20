import React, { useState, useMemo } from "react";
import { Transaction } from "../../types";
import { formatMoney } from "../../lib/currencies";
import { getCategoryColor } from "../../lib/categories";
import { TrendingDown, TrendingUp, Sliders } from "lucide-react";

interface CategoryStat {
  name: string;
  amount: number;
  color: string;
  percentage: number;
}

interface CategoryDonutChartProps {
  transactions: Transaction[];
  totalExpense: number;
  totalIncome: number;
  currency: string;
  stealth: boolean;
  onOpenBudgets?: () => void;
}

export const CategoryDonutChart: React.FC<CategoryDonutChartProps> = ({
  transactions,
  totalExpense,
  totalIncome,
  currency,
  stealth,
  onOpenBudgets,
}) => {
  const [chartType, setChartType] = useState<"expense" | "income">("expense");
  const [hoveredCategory, setHoveredCategory] = useState<CategoryStat | null>(null);

  const activeTotal = chartType === "expense" ? totalExpense : totalIncome;

  // Compute category stats
  const items: CategoryStat[] = useMemo(() => {
    const map: { [key: string]: number } = {};
    transactions
      .filter((t) => t.type === chartType)
      .forEach((t) => {
        map[t.category] = (map[t.category] || 0) + t.amount;
      });

    return Object.entries(map)
      .map(([name, amount]) => ({
        name,
        amount,
        color: getCategoryColor(name),
        percentage: activeTotal > 0 ? (amount / activeTotal) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [transactions, chartType, activeTotal]);

  const top5 = items.slice(0, 5);

  // Calculate SVG arc paths for donut
  let cumulativePercent = 0;
  const radius = 40;
  const strokeWidth = 14;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="p-6 rounded-3xl glass-card space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
            {chartType === "expense" ? "Структура расходов" : "Структура доходов"}
          </h3>
          <span className="text-xs font-mono text-slate-500 dark:text-white/60">
            ({stealth ? "••••••" : formatMoney(activeTotal, currency, false)})
          </span>
        </div>

        {/* Actions & Switcher */}
        <div className="flex items-center gap-2 flex-wrap">
          {onOpenBudgets && (
            <button
              onClick={onOpenBudgets}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-700 dark:text-[#00F2FE] border border-cyan-500/30 transition cursor-pointer"
              title="Настроить категории и лимиты расходов"
            >
              <Sliders size={13} />
              <span>Лимиты и категории</span>
            </button>
          )}

          {/* Expense / Income switcher */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 w-fit">
          <button
            onClick={() => {
              setChartType("expense");
              setHoveredCategory(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              chartType === "expense"
                ? "bg-slate-900 text-white dark:bg-white/15 dark:text-white shadow-sm"
                : "text-slate-500 dark:text-white/50 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <TrendingDown size={14} className={chartType === "expense" ? "text-[#FF4B72]" : ""} />
            <span>Расходы</span>
          </button>
          <button
            onClick={() => {
              setChartType("income");
              setHoveredCategory(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              chartType === "income"
                ? "bg-slate-900 text-white dark:bg-white/15 dark:text-white shadow-sm"
                : "text-slate-500 dark:text-white/50 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <TrendingUp size={14} className={chartType === "income" ? "text-[#10B981]" : ""} />
            <span>Доходы</span>
          </button>
        </div>
      </div>
    </div>

      {activeTotal === 0 || items.length === 0 ? (
        <div className="py-12 text-center text-slate-400 dark:text-white/40 text-xs">
          Нет {chartType === "expense" ? "расходов" : "доходов"} за выбранный период
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* Donut Chart Visual */}
          <div className="md:col-span-5 flex flex-col items-center justify-center relative">
            <div className="relative w-48 h-48 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                {/* Background Ring */}
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="transparent"
                  stroke="currentColor"
                  className="text-slate-200 dark:text-white/5"
                  strokeWidth={strokeWidth}
                />

                {/* Slices */}
                {items.map((item, index) => {
                  const strokeDasharray = `${(item.percentage / 100) * circumference} ${circumference}`;
                  const strokeDashoffset = -((cumulativePercent / 100) * circumference);
                  cumulativePercent += item.percentage;

                  return (
                    <circle
                      key={index}
                      cx="50"
                      cy="50"
                      r={radius}
                      fill="transparent"
                      stroke={item.color}
                      strokeWidth={strokeWidth}
                      strokeDasharray={strokeDasharray}
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                      className="transition-all duration-300 hover:opacity-80 cursor-pointer"
                      onMouseEnter={() => setHoveredCategory(item)}
                      onMouseLeave={() => setHoveredCategory(null)}
                    />
                  );
                })}
              </svg>

              {/* Center Donut Label */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
                <span className="text-[11px] text-slate-500 dark:text-white/60 font-medium truncate max-w-[100px]">
                  {hoveredCategory ? hoveredCategory.name : "Главная статья"}
                </span>
                <span className="text-sm font-extrabold font-mono text-slate-900 dark:text-white mt-0.5">
                  {hoveredCategory
                    ? `${hoveredCategory.percentage.toFixed(1)}%`
                    : top5[0]
                    ? `${top5[0].percentage.toFixed(1)}%`
                    : "0%"}
                </span>
              </div>
            </div>
          </div>

          {/* Top 5 Progress Bar Breakdown */}
          <div className="md:col-span-7 space-y-3">
            {top5.map((cat, idx) => (
              <div key={idx} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="text-slate-800 dark:text-white font-medium truncate">{cat.name}</span>
                  </div>
                  <div className="flex items-center gap-2 font-mono shrink-0">
                    <span className="text-slate-400 dark:text-white/50">{cat.percentage.toFixed(0)}%</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {stealth ? "••••••" : formatMoney(cat.amount, currency, false)}
                    </span>
                  </div>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-white/5 overflow-hidden border border-slate-200/50 dark:border-white/5">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${cat.percentage}%`,
                      backgroundColor: cat.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
