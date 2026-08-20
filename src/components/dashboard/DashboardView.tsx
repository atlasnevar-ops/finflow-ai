import React, { useState, useMemo } from "react";
import { Transaction, PeriodFilter, AIInsight, UserProfile, SavingsGoal } from "../../types";
import { BalanceCard } from "./BalanceCard";
import { PeriodSelector } from "./PeriodSelector";
import { AIInsightsCarousel } from "./AIInsightsCarousel";
import { CategoryDonutChart } from "./CategoryDonutChart";
import { MiniAIChat } from "./MiniAIChat";
import { RecentTransactions } from "./RecentTransactions";
import { Plus, Mic } from "lucide-react";

interface DashboardViewProps {
  profile: UserProfile;
  transactions: Transaction[];
  goals: SavingsGoal[];
  insights: AIInsight[];
  isInsightsLoading: boolean;
  onRefreshInsights: () => void;
  currency: string;
  stealth: boolean;
  onOpenAddModal: () => void;
  onViewAllTransactions: () => void;
  onOpenFullAdvisor: () => void;
  onDeleteTransaction: (id: string) => void;
  onInsightAction: (prompt: string) => void;
  onOpenBudgets?: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  transactions,
  goals,
  insights,
  isInsightsLoading,
  onRefreshInsights,
  currency,
  stealth,
  onOpenAddModal,
  onViewAllTransactions,
  onOpenFullAdvisor,
  onDeleteTransaction,
  onInsightAction,
  onOpenBudgets,
}) => {
  const [currentPeriod, setCurrentPeriod] = useState<PeriodFilter>("month");

  // Filter transactions according to selected period
  const filteredTransactions = useMemo(() => {
    const now = new Date();
    return transactions.filter((t) => {
      const tDate = new Date(t.date);
      if (currentPeriod === "day") {
        return (
          tDate.getFullYear() === now.getFullYear() &&
          tDate.getMonth() === now.getMonth() &&
          tDate.getDate() === now.getDate()
        );
      }
      if (currentPeriod === "week") {
        const diffTime = Math.abs(now.getTime() - tDate.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return diffDays <= 7;
      }
      if (currentPeriod === "month") {
        return (
          tDate.getFullYear() === now.getFullYear() && tDate.getMonth() === now.getMonth()
        );
      }
      if (currentPeriod === "year") {
        return tDate.getFullYear() === now.getFullYear();
      }
      return true;
    });
  }, [transactions, currentPeriod]);

  // Aggregate totals
  const totalIncome = filteredTransactions
    .filter((t) => t.type === "income")
    .reduce((acc, t) => acc + t.amount, 0);

  const totalExpense = filteredTransactions
    .filter((t) => t.type === "expense")
    .reduce((acc, t) => acc + t.amount, 0);

  const balance = totalIncome - totalExpense;

  const financialContext = {
    totalIncome,
    totalExpense,
    balance,
    currency,
    period: currentPeriod,
    transactionsCount: filteredTransactions.length,
  };

  return (
    <div className="space-y-6 pb-24 lg:pb-8">
      {/* Top Welcome Bar & Period Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Привет, {profile.name || "Пользователь"} 👋
            </h1>
            {profile.isPro && (
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-600 dark:text-amber-300 border border-amber-400/40">
                PRO
              </span>
            )}
          </div>
          <p className="text-xs text-slate-600 dark:text-white/60 mt-0.5 font-medium">
            Финансовый баланс под полным контролем AI
          </p>
        </div>

        <div className="flex items-center gap-3">
          <PeriodSelector
            currentPeriod={currentPeriod}
            onSelectPeriod={setCurrentPeriod}
          />
          <button
            onClick={onOpenAddModal}
            className="hidden sm:flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-gradient-to-r from-[#00F2FE] to-[#6366F1] text-black text-xs font-bold shadow-[0_0_20px_rgba(0,242,254,0.3)] active:scale-95 transition cursor-pointer"
          >
            <Mic size={14} />
            <span>Голос / Запись</span>
          </button>
        </div>
      </div>

      {/* 1. Блок общего баланса */}
      <BalanceCard
        totalIncome={totalIncome}
        totalExpense={totalExpense}
        balance={balance}
        currency={currency}
        stealth={stealth}
      />

      {/* 2. Блок "Структура доходов и расходов" (между балансом и операциями / инсайтами) */}
      <CategoryDonutChart
        transactions={filteredTransactions}
        totalExpense={totalExpense}
        totalIncome={totalIncome}
        currency={currency}
        stealth={stealth}
        onOpenBudgets={onOpenBudgets}
      />

      {/* 3. Блок "Последние операции" (после структуры доходов/расходов) */}
      <RecentTransactions
        transactions={transactions}
        currency={currency}
        stealth={stealth}
        onViewAll={onViewAllTransactions}
        onDeleteTransaction={onDeleteTransaction}
      />

      {/* 4. Блок "AI Инсайты и Советы" */}
      <AIInsightsCarousel
        insights={insights}
        currency={currency}
        onRefreshInsights={onRefreshInsights}
        isLoading={isInsightsLoading}
        onActionClick={onInsightAction}
      />

      {/* 5. Интерактивный AI Чат с советником */}
      <MiniAIChat
        financialContext={financialContext}
        onOpenFullAdvisor={onOpenFullAdvisor}
        userId={profile.email || "user"}
      />
    </div>
  );
};
