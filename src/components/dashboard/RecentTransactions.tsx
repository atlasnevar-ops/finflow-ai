import React from "react";
import { Transaction } from "../../types";
import { formatMoney } from "../../lib/currencies";
import { getCategoryByName } from "../../lib/categories";
import { IconRenderer } from "../common/IconRenderer";
import { ArrowUpRight, ArrowDownLeft, Mic, ChevronRight, Trash2 } from "lucide-react";

interface RecentTransactionsProps {
  transactions: Transaction[];
  currency: string;
  stealth: boolean;
  onViewAll: () => void;
  onDeleteTransaction: (id: string) => void;
}

export const RecentTransactions: React.FC<RecentTransactionsProps> = ({
  transactions,
  currency,
  stealth,
  onViewAll,
  onDeleteTransaction,
}) => {
  const recent = transactions.slice(0, 5);

  return (
    <div className="p-6 rounded-3xl glass-card space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">Последние операции</h3>
        <button
          onClick={onViewAll}
          className="text-xs text-cyan-600 dark:text-[#00F2FE] hover:underline flex items-center gap-1 font-semibold cursor-pointer"
        >
          <span>Все ({transactions.length})</span>
          <ChevronRight size={14} />
        </button>
      </div>

      {recent.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-400 dark:text-white/40">Нет транзакций</div>
      ) : (
        <div className="space-y-2.5">
          {recent.map((tx) => {
            const cat = getCategoryByName(tx.category);
            const isExpense = tx.type === "expense";

            return (
              <div
                key={tx.id}
                className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/[0.02] hover:bg-slate-100 dark:hover:bg-white/[0.05] border border-slate-200/80 dark:border-white/5 hover:border-slate-300 dark:hover:border-white/15 transition-all flex items-center justify-between group"
              >
                {/* Left: Icon & Description */}
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border border-slate-200 dark:border-white/10"
                    style={{ backgroundColor: `${cat.color}20`, color: cat.color }}
                  >
                    <IconRenderer name={cat.icon} size={18} />
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-bold text-slate-800 dark:text-white truncate">{tx.description}</p>
                      {tx.source === "voice_ai" && (
                        <span className="shrink-0 p-0.5 px-1 rounded bg-[#00F2FE]/15 text-cyan-700 dark:text-[#00F2FE] text-[9px] flex items-center gap-0.5 font-bold" title="Распознано с помощью Voice AI">
                          <Mic size={9} />
                          AI
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-white/40 mt-0.5">
                      <span>{tx.category}</span>
                      <span>•</span>
                      <span>{tx.date}</span>
                    </div>
                  </div>
                </div>

                {/* Right: Amount & Delete Button */}
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <span
                      className={`text-xs sm:text-sm font-bold font-mono ${
                        isExpense ? "text-slate-900 dark:text-white" : "text-[#10B981]"
                      }`}
                    >
                      {stealth
                        ? "••••••"
                        : `${isExpense ? "-" : "+"}${formatMoney(tx.amount, currency, false)}`}
                    </span>
                  </div>

                  <button
                    onClick={() => onDeleteTransaction(tx.id)}
                    title="Удалить операцию"
                    className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg hover:bg-rose-500/10 text-slate-400 hover:text-rose-500 dark:hover:text-[#FF4B72] transition-all cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
