import React from "react";
import { ArrowDownLeft, ArrowUpRight, TrendingUp, Wallet } from "lucide-react";
import { AnimatedCounter } from "../common/AnimatedCounter";
import { formatMoney } from "../../lib/currencies";

interface BalanceCardProps {
  totalIncome: number;
  totalExpense: number;
  balance: number;
  currency: string;
  stealth: boolean;
  savingsProgressPercent?: number;
}

export const BalanceCard: React.FC<BalanceCardProps> = ({
  totalIncome,
  totalExpense,
  balance,
  currency,
  stealth,
}) => {
  const savingsRate = totalIncome > 0 ? Math.max(0, Math.round(((totalIncome - totalExpense) / totalIncome) * 100)) : 0;

  return (
    <div className="relative overflow-hidden rounded-3xl glass-card p-6 sm:p-8 border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.035]">
      {/* Dynamic multi-layer radial aura background */}
      <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-cyan-500/10 dark:bg-[#00F2FE]/15 filter blur-[60px] pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-indigo-500/10 dark:bg-[#6366F1]/15 filter blur-[60px] pointer-events-none" />

      <div className="relative z-10">
        {/* Top Header Label */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-slate-100 dark:bg-white/[0.05] border border-slate-200 dark:border-white/10 text-cyan-600 dark:text-[#00F2FE]">
              <Wallet size={16} />
            </div>
            <span className="text-xs font-bold text-slate-600 dark:text-white/70 tracking-wider uppercase">
              Общий баланс
            </span>
          </div>

          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#10B981]/15 border border-[#10B981]/30 text-emerald-700 dark:text-[#10B981] text-[11px] font-mono font-bold">
            <TrendingUp size={12} />
            <span>Норма сбережений: {savingsRate}%</span>
          </div>
        </div>

        {/* Large Main Balance Figure */}
        <div className="mb-6">
          <div className="text-3xl sm:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight font-sans">
            <AnimatedCounter value={balance} currency={currency} stealth={stealth} />
          </div>
          <p className="text-xs text-slate-600 dark:text-white/50 mt-1 font-mono">
            {balance >= 0 ? "Положительный свободный денежный поток" : "Внимание: дефицит бюджета"}
          </p>
        </div>

        {/* Income vs Expense Dual Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-slate-200 dark:border-white/10">
          {/* Income Box */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-[#10B981] shrink-0">
                <ArrowDownLeft size={20} />
              </div>
              <div>
                <span className="text-[11px] font-semibold text-slate-600 dark:text-white/60 block">Доходы за период</span>
                <span className="text-sm sm:text-base font-bold text-emerald-600 dark:text-[#10B981] font-mono">
                  {stealth ? "••••••" : `+${formatMoney(totalIncome, currency, false)}`}
                </span>
              </div>
            </div>
          </div>

          {/* Expense Box */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-600 dark:text-[#FF4B72] shrink-0">
                <ArrowUpRight size={20} />
              </div>
              <div>
                <span className="text-[11px] font-semibold text-slate-600 dark:text-white/60 block">Расходы за период</span>
                <span className="text-sm sm:text-base font-bold text-rose-600 dark:text-[#FF4B72] font-mono">
                  {stealth ? "••••••" : `-${formatMoney(totalExpense, currency, false)}`}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
