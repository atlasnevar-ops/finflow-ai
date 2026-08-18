import React, { useState } from "react";
import { Category, SavingsGoal, Subscription, Transaction, TransactionType } from "../../types";
import { loadCategories, saveCategories, DEFAULT_CATEGORIES } from "../../lib/categories";
import { formatMoney } from "../../lib/currencies";
import { IconRenderer } from "../common/IconRenderer";
import {
  Target,
  Sparkles,
  Plus,
  AlertCircle,
  CheckCircle,
  X,
  CreditCard,
  Zap,
  Edit2,
  Trash2,
  Sliders,
  Tag,
  Check,
} from "lucide-react";
import confetti from "canvas-confetti";

interface BudgetsViewProps {
  transactions: Transaction[];
  goals: SavingsGoal[];
  subscriptions: Subscription[];
  currency: string;
  stealth: boolean;
  onUpdateGoals: (goals: SavingsGoal[]) => void;
  onUpdateSubscriptions: (subs: Subscription[]) => void;
}

export const BudgetsView: React.FC<BudgetsViewProps> = ({
  transactions,
  goals,
  subscriptions,
  currency,
  stealth,
  onUpdateGoals,
  onUpdateSubscriptions,
}) => {
  const [activeSection, setActiveSection] = useState<"budgets" | "goals" | "subs">("budgets");
  const [categories, setCategories] = useState<Category[]>(() => loadCategories());

  // Category Limit Modal
  const [editingCategoryLimit, setEditingCategoryLimit] = useState<Category | null>(null);
  const [limitInput, setLimitInput] = useState<number>(0);

  // New Category Modal
  const [showNewCategoryModal, setShowNewCategoryModal] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatType, setNewCatType] = useState<TransactionType>("expense");
  const [newCatLimit, setNewCatLimit] = useState<number>(20000);
  const [newCatColor, setNewCatColor] = useState("#00F2FE");
  const [newCatIcon, setNewCatIcon] = useState("Tag");

  // Savings Goal Modals
  const [showNewGoalModal, setShowNewGoalModal] = useState(false);
  const [showDepositModal, setShowDepositModal] = useState<SavingsGoal | null>(null);
  const [depositAmount, setDepositAmount] = useState<number>(5000);
  const [newGoalTitle, setNewGoalTitle] = useState("");
  const [newGoalTarget, setNewGoalTarget] = useState(100000);
  const [newGoalDeadline, setNewGoalDeadline] = useState("2026-12-31");

  // Subscriptions Modal
  const [showSubModal, setShowSubModal] = useState(false);
  const [editingSub, setEditingSub] = useState<Subscription | null>(null);
  const [subName, setSubName] = useState("");
  const [subAmount, setSubAmount] = useState<number>(990);
  const [subCycle, setSubCycle] = useState<"monthly" | "yearly">("monthly");
  const [subDate, setSubDate] = useState("2026-09-01");
  const [subCategory, setSubCategory] = useState("Развлечения и подписки");
  const [subColor, setSubColor] = useState("#A55EEA");

  // Calculate spent per category for current month
  const categoryExpenses = transactions
    .filter((t) => t.type === "expense")
    .reduce((acc: { [key: string]: number }, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
      return acc;
    }, {});

  const totalMonthlySubscriptions = subscriptions
    .filter((s) => s.active)
    .reduce((acc, s) => acc + (s.billingCycle === "monthly" ? s.amount : s.amount / 12), 0);

  // 1. Category Limit Update
  const handleSaveCategoryLimit = () => {
    if (!editingCategoryLimit) return;
    const updated = categories.map((c) =>
      c.id === editingCategoryLimit.id ? { ...c, budgetLimit: limitInput > 0 ? limitInput : undefined } : c
    );
    setCategories(updated);
    saveCategories(updated);
    setEditingCategoryLimit(null);
  };

  // 2. Add New Custom Category
  const handleCreateCategory = () => {
    if (!newCatName.trim()) return;
    const newCat: Category = {
      id: `cat-custom-${Date.now()}`,
      name: newCatName.trim(),
      type: newCatType,
      icon: newCatIcon,
      color: newCatColor,
      budgetLimit: newCatType === "expense" && newCatLimit > 0 ? newCatLimit : undefined,
    };
    const updated = [...categories, newCat];
    setCategories(updated);
    saveCategories(updated);
    setShowNewCategoryModal(false);
    setNewCatName("");
  };

  const handleDeleteCategory = (catId: string) => {
    const updated = categories.filter((c) => c.id !== catId);
    setCategories(updated);
    saveCategories(updated);
  };

  // 3. Goal Handlers
  const handleDeposit = () => {
    if (!showDepositModal || depositAmount <= 0) return;
    const updated = goals.map((g) => {
      if (g.id === showDepositModal.id) {
        const nextAmt = g.currentAmount + depositAmount;
        if (nextAmt >= g.targetAmount) {
          confetti({
            particleCount: 100,
            spread: 80,
            origin: { y: 0.5 },
            colors: ["#00F2FE", "#6366F1", "#10B981", "#FFD700"],
          });
        }
        return { ...g, currentAmount: nextAmt };
      }
      return g;
    });
    onUpdateGoals(updated);
    setShowDepositModal(null);
  };

  const handleCreateGoal = () => {
    if (!newGoalTitle.trim() || newGoalTarget <= 0) return;
    const newGoal: SavingsGoal = {
      id: `goal-${Date.now()}`,
      title: newGoalTitle.trim(),
      targetAmount: newGoalTarget,
      currentAmount: 0,
      deadline: newGoalDeadline,
      color: "#00F2FE",
      icon: "Target",
    };
    onUpdateGoals([...goals, newGoal]);
    setShowNewGoalModal(false);
    setNewGoalTitle("");
  };

  const handleDeleteGoal = (id: string) => {
    onUpdateGoals(goals.filter((g) => g.id !== id));
  };

  // 4. Subscriptions Handlers
  const handleToggleSub = (id: string) => {
    const updated = subscriptions.map((s) => (s.id === id ? { ...s, active: !s.active } : s));
    onUpdateSubscriptions(updated);
  };

  const handleOpenAddSub = () => {
    setEditingSub(null);
    setSubName("");
    setSubAmount(990);
    setSubCycle("monthly");
    setSubDate(new Date().toISOString().split("T")[0]);
    setSubCategory("Развлечения и подписки");
    setSubColor("#A55EEA");
    setShowSubModal(true);
  };

  const handleOpenEditSub = (sub: Subscription) => {
    setEditingSub(sub);
    setSubName(sub.name);
    setSubAmount(sub.amount);
    setSubCycle(sub.billingCycle);
    setSubDate(sub.nextBillingDate);
    setSubCategory(sub.category);
    setSubColor(sub.color);
    setShowSubModal(true);
  };

  const handleSaveSub = () => {
    if (!subName.trim() || subAmount <= 0) return;
    if (editingSub) {
      const updated = subscriptions.map((s) =>
        s.id === editingSub.id
          ? {
              ...s,
              name: subName.trim(),
              amount: subAmount,
              billingCycle: subCycle,
              nextBillingDate: subDate,
              category: subCategory,
              color: subColor,
            }
          : s
      );
      onUpdateSubscriptions(updated);
    } else {
      const newSub: Subscription = {
        id: `sub-${Date.now()}`,
        name: subName.trim(),
        amount: subAmount,
        billingCycle: subCycle,
        nextBillingDate: subDate,
        category: subCategory,
        icon: "Repeat",
        color: subColor,
        active: true,
      };
      onUpdateSubscriptions([...subscriptions, newSub]);
    }
    setShowSubModal(false);
  };

  const handleDeleteSub = (id: string) => {
    onUpdateSubscriptions(subscriptions.filter((s) => s.id !== id));
    setShowSubModal(false);
  };

  return (
    <div className="space-y-6 pb-24 lg:pb-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Лимиты, Цели и Подписки
          </h2>
          <p className="text-xs text-slate-500 dark:text-white/50 mt-0.5">
            Контроль перерасходов, накопления и регулярные сервисы
          </p>
        </div>

        {/* Section Tabs */}
        <div className="flex items-center gap-1 p-1 rounded-2xl glass-card w-fit">
          <button
            onClick={() => setActiveSection("budgets")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeSection === "budgets"
                ? "bg-slate-900 text-white dark:bg-white/15 dark:text-white shadow-sm"
                : "text-slate-500 dark:text-white/40 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Лимиты категорий
          </button>
          <button
            onClick={() => setActiveSection("goals")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeSection === "goals"
                ? "bg-slate-900 text-white dark:bg-white/15 dark:text-white shadow-sm"
                : "text-slate-500 dark:text-white/40 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Цели ({goals.length})
          </button>
          <button
            onClick={() => setActiveSection("subs")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeSection === "subs"
                ? "bg-slate-900 text-white dark:bg-white/15 dark:text-white shadow-sm"
                : "text-slate-500 dark:text-white/40 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Подписки ({subscriptions.length})
          </button>
        </div>
      </div>

      {/* SECTION 1: Category Budget Limits */}
      {activeSection === "budgets" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-white/50">
              Нажмите на карандаш, чтобы настроить индивидуальный лимит любой категории:
            </span>
            <button
              onClick={() => setShowNewCategoryModal(true)}
              className="px-3.5 py-1.5 rounded-xl bg-slate-900 text-white dark:bg-white/10 dark:hover:bg-white/15 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-sm"
            >
              <Plus size={14} />
              <span>Создать категорию</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {categories.filter((c) => c.type === "expense").map((cat) => {
              const spent = categoryExpenses[cat.name] || 0;
              const limit = cat.budgetLimit;
              const hasLimit = typeof limit === "number" && limit > 0;
              const percent = hasLimit ? Math.min(100, Math.round((spent / limit) * 100)) : 0;
              const isOver = hasLimit && spent > limit;
              const isWarning = hasLimit && percent >= 80 && !isOver;

              return (
                <div
                  key={cat.id}
                  className="p-5 rounded-3xl glass-card hover:border-slate-300 dark:hover:border-white/20 transition-all space-y-3 relative group"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center border border-slate-200 dark:border-white/10"
                        style={{ backgroundColor: `${cat.color}20`, color: cat.color }}
                      >
                        <IconRenderer name={cat.icon} size={18} />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white">{cat.name}</h4>
                        <span className="text-[11px] text-slate-500 dark:text-white/40 font-mono">
                          {hasLimit ? `Лимит: ${formatMoney(limit, currency, false)}` : "Лимит не установлен"}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setEditingCategoryLimit(cat);
                          setLimitInput(cat.budgetLimit || 20000);
                        }}
                        title="Настроить лимит категории"
                        className="p-1.5 rounded-lg bg-slate-100 dark:bg-white/[0.04] hover:bg-slate-200 dark:hover:bg-white/10 text-slate-600 dark:text-white/60 hover:text-slate-900 dark:hover:text-white transition cursor-pointer"
                      >
                        <Edit2 size={13} />
                      </button>

                      {cat.id.startsWith("cat-custom-") && (
                        <button
                          onClick={() => handleDeleteCategory(cat.id)}
                          title="Удалить пользовательскую категорию"
                          className="p-1.5 rounded-lg hover:bg-rose-500/10 text-slate-400 hover:text-rose-500 transition cursor-pointer"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}

                      {hasLimit && (
                        <div className="text-right font-mono ml-1">
                          <span
                            className={`text-xs font-bold ${
                              isOver ? "text-[#FF4B72]" : isWarning ? "text-amber-500" : "text-[#10B981]"
                            }`}
                          >
                            {percent}%
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Progress bar if limit exists */}
                  {hasLimit ? (
                    <>
                      <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-white/5 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            isOver
                              ? "bg-[#FF4B72]"
                              : isWarning
                              ? "bg-amber-400"
                              : "bg-cyan-500 dark:bg-[#00F2FE]"
                          }`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-white/60 font-mono">
                        <span>Потрачено: {stealth ? "••••••" : formatMoney(spent, currency, false)}</span>
                        <span>
                          Осталось:{" "}
                          {stealth
                            ? "••••••"
                            : formatMoney(Math.max(0, limit - spent), currency, false)}
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="text-[11px] text-slate-400 dark:text-white/40 font-mono pt-1">
                      Потрачено в этом месяце: {stealth ? "••••••" : formatMoney(spent, currency, false)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 2: Savings Goals */}
      {activeSection === "goals" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => setShowNewGoalModal(true)}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#00F2FE] to-[#6366F1] text-black text-xs font-bold flex items-center gap-1.5 shadow-[0_0_20px_rgba(0,242,254,0.3)] active:scale-95 transition cursor-pointer"
            >
              <Plus size={14} />
              <span>Создать цель</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {goals.map((goal) => {
              const progress = Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100));
              const isDone = goal.currentAmount >= goal.targetAmount;

              return (
                <div
                  key={goal.id}
                  className="p-5 rounded-3xl glass-card hover:border-slate-300 dark:hover:border-white/20 transition-all flex flex-col justify-between space-y-4 relative overflow-hidden group"
                >
                  {isDone && (
                    <div className="absolute -top-3 -right-3 bg-[#10B981] text-black text-[10px] font-extrabold px-3 py-1 rounded-bl-xl shadow-lg">
                      ДОСТИГНУТА 🎉
                    </div>
                  )}

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-600 dark:text-[#00F2FE]">
                        <Target size={20} />
                      </div>
                      <button
                        onClick={() => handleDeleteGoal(goal.id)}
                        className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-slate-400 hover:text-rose-500 transition cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">{goal.title}</h4>
                    <p className="text-[11px] text-slate-500 dark:text-white/40 font-mono">Срок: {goal.deadline}</p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-slate-900 dark:text-white font-bold">
                        {stealth ? "••••••" : formatMoney(goal.currentAmount, currency, false)}
                      </span>
                      <span className="text-slate-400 dark:text-white/40">
                        {formatMoney(goal.targetAmount, currency, false)}
                      </span>
                    </div>

                    <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-white/5 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#00F2FE] to-[#10B981] transition-all duration-500"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-right block font-mono text-cyan-600 dark:text-[#00F2FE] font-bold">
                      {progress}% собрано
                    </span>
                  </div>

                  <button
                    onClick={() => setShowDepositModal(goal)}
                    className="w-full py-2.5 rounded-xl border border-slate-200 dark:border-white/15 hover:bg-slate-100 dark:hover:bg-white/10 text-xs font-bold text-slate-800 dark:text-white flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Plus size={14} />
                    <span>Пополнить копилку</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 3: Subscriptions Manager */}
      {activeSection === "subs" && (
        <div className="space-y-4">
          {/* Subscriptions summary card */}
          <div className="p-6 rounded-3xl glass-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#A55EEA]/20 border border-[#A55EEA]/40 flex items-center justify-center text-[#A55EEA] shrink-0">
                <CreditCard size={24} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Регулярные подписки</h3>
                <p className="text-xs text-slate-500 dark:text-white/50">
                  Активно сервисов: {subscriptions.filter((s) => s.active).length} из {subscriptions.length}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-left sm:text-right font-mono">
                <span className="text-xs text-slate-500 dark:text-white/50 block">Расход в месяц:</span>
                <span className="text-xl font-bold text-[#A55EEA]">
                  {stealth ? "••••••" : formatMoney(totalMonthlySubscriptions, currency, false)}
                </span>
              </div>

              <button
                onClick={handleOpenAddSub}
                className="px-3.5 py-2 rounded-xl bg-[#A55EEA] text-white text-xs font-bold flex items-center gap-1.5 shadow-md active:scale-95 transition cursor-pointer"
              >
                <Plus size={14} />
                <span>Добавить</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {subscriptions.map((sub) => (
              <div
                key={sub.id}
                className={`p-4 rounded-2xl border transition-all flex items-center justify-between group ${
                  sub.active
                    ? "glass-card border-slate-200 dark:border-white/10"
                    : "bg-slate-100/50 dark:bg-white/[0.01] border-slate-200/50 dark:border-white/5 opacity-60"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center border border-slate-200 dark:border-white/10 shrink-0"
                    style={{ backgroundColor: `${sub.color}20`, color: sub.color }}
                  >
                    <Zap size={18} />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">{sub.name}</h4>
                    <span className="text-[11px] text-slate-500 dark:text-white/40 font-mono">
                      Списание: {sub.nextBillingDate}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-xs font-mono font-bold text-slate-900 dark:text-white">
                    {formatMoney(sub.amount, currency, stealth)}/{sub.billingCycle === "monthly" ? "мес" : "год"}
                  </span>

                  <button
                    onClick={() => handleOpenEditSub(sub)}
                    className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500 transition cursor-pointer"
                  >
                    <Edit2 size={13} />
                  </button>

                  <button
                    onClick={() => handleDeleteSub(sub.id)}
                    className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg hover:bg-rose-500/10 text-slate-400 hover:text-rose-500 transition cursor-pointer"
                  >
                    <Trash2 size={13} />
                  </button>

                  <button
                    onClick={() => handleToggleSub(sub.id)}
                    className={`w-9 h-5 rounded-full p-0.5 transition-colors cursor-pointer ${
                      sub.active ? "bg-[#10B981]" : "bg-slate-300 dark:bg-white/20"
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full bg-white dark:bg-black transition-transform ${
                        sub.active ? "translate-x-4" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL 1: Edit Category Limit */}
      {editingCategoryLimit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-sm glass-card rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-white/10">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Лимит: {editingCategoryLimit.name}
              </h3>
              <button onClick={() => setEditingCategoryLimit(null)} className="text-slate-400 hover:text-slate-900 dark:hover:text-white">
                <X size={16} />
              </button>
            </div>

            <div>
              <label className="text-xs text-slate-600 dark:text-white/60 font-semibold mb-1 block">
                Лимит бюджета в месяц ({currency})
              </label>
              <input
                type="number"
                value={limitInput}
                onChange={(e) => setLimitInput(Number(e.target.value))}
                placeholder="0 для отключения лимита"
                className="w-full px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white font-mono text-base focus:border-[#00F2FE] focus:outline-none"
              />
              <p className="text-[11px] text-slate-400 dark:text-white/40 mt-1">
                Укажите 0, чтобы убрать лимит с этой категории.
              </p>
            </div>

            <div className="flex gap-2">
              {[5000, 15000, 30000, 50000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setLimitInput(amt)}
                  className="flex-1 py-1.5 rounded-lg bg-slate-100 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 text-[11px] font-mono text-slate-700 dark:text-white/70 hover:bg-slate-200 dark:hover:bg-white/[0.08]"
                >
                  {amt / 1000}k
                </button>
              ))}
            </div>

            <button
              onClick={handleSaveCategoryLimit}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#00F2FE] to-[#10B981] text-black font-bold text-xs shadow-md"
            >
              Сохранить лимит
            </button>
          </div>
        </div>
      )}

      {/* MODAL 2: Create Custom Category */}
      {showNewCategoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-sm glass-card rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-white/10">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Новая категория</h3>
              <button onClick={() => setShowNewCategoryModal(false)} className="text-slate-400 hover:text-slate-900 dark:hover:text-white">
                <X size={16} />
              </button>
            </div>

            <div>
              <label className="text-xs text-slate-600 dark:text-white/60 font-semibold mb-1 block">Название категории</label>
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="Например: Питомцы или Хобби"
                className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-xs focus:border-[#00F2FE] focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs text-slate-600 dark:text-white/60 font-semibold mb-1 block">Тип категории</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setNewCatType("expense")}
                  className={`py-2 rounded-xl text-xs font-bold transition ${
                    newCatType === "expense"
                      ? "bg-rose-500 text-white"
                      : "bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-white/40"
                  }`}
                >
                  Расход
                </button>
                <button
                  type="button"
                  onClick={() => setNewCatType("income")}
                  className={`py-2 rounded-xl text-xs font-bold transition ${
                    newCatType === "income"
                      ? "bg-emerald-500 text-white"
                      : "bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-white/40"
                  }`}
                >
                  Доход
                </button>
              </div>
            </div>

            {newCatType === "expense" && (
              <div>
                <label className="text-xs text-slate-600 dark:text-white/60 font-semibold mb-1 block">
                  Месячный лимит ({currency})
                </label>
                <input
                  type="number"
                  value={newCatLimit}
                  onChange={(e) => setNewCatLimit(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white font-mono text-xs focus:border-[#00F2FE] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="text-xs text-slate-600 dark:text-white/60 font-semibold mb-1 block">Цветовой акцент</label>
              <div className="flex items-center gap-2">
                {["#00F2FE", "#6366F1", "#EC4899", "#10B981", "#F59E0B", "#8B5CF6", "#FF6B6B"].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setNewCatColor(c)}
                    className={`w-7 h-7 rounded-full border-2 transition ${
                      newCatColor === c ? "border-slate-900 dark:border-white scale-110" : "border-transparent"
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            <button
              onClick={handleCreateCategory}
              disabled={!newCatName.trim()}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#00F2FE] to-[#6366F1] text-black font-bold text-xs disabled:opacity-40"
            >
              Создать категорию
            </button>
          </div>
        </div>
      )}

      {/* MODAL 3: Subscriptions Add / Edit */}
      {showSubModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-sm glass-card rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-white/10">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {editingSub ? "Редактировать подписку" : "Добавить подписку"}
              </h3>
              <button onClick={() => setShowSubModal(false)} className="text-slate-400 hover:text-slate-900 dark:hover:text-white">
                <X size={16} />
              </button>
            </div>

            <div>
              <label className="text-xs text-slate-600 dark:text-white/60 font-semibold mb-1 block">Название сервиса</label>
              <input
                type="text"
                value={subName}
                onChange={(e) => setSubName(e.target.value)}
                placeholder="Например: Яндекс Плюс, YouTube Premium..."
                className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-xs focus:border-[#00F2FE] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs text-slate-600 dark:text-white/60 font-semibold mb-1 block">Стоимость ({currency})</label>
                <input
                  type="number"
                  value={subAmount}
                  onChange={(e) => setSubAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white font-mono text-xs focus:border-[#00F2FE] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-slate-600 dark:text-white/60 font-semibold mb-1 block">Период</label>
                <select
                  value={subCycle}
                  onChange={(e) => setSubCycle(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-xs focus:border-[#00F2FE] focus:outline-none"
                >
                  <option value="monthly" className="bg-slate-900 text-white">В месяц</option>
                  <option value="yearly" className="bg-slate-900 text-white">В год</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs text-slate-600 dark:text-white/60 font-semibold mb-1 block">Следующее списание</label>
              <input
                type="date"
                value={subDate}
                onChange={(e) => setSubDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white font-mono text-xs focus:border-[#00F2FE] focus:outline-none"
              />
            </div>

            <div className="flex gap-2">
              {editingSub && (
                <button
                  type="button"
                  onClick={() => handleDeleteSub(editingSub.id)}
                  className="px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 font-bold text-xs hover:bg-rose-500/20 transition cursor-pointer"
                >
                  Удалить
                </button>
              )}
              <button
                onClick={handleSaveSub}
                disabled={!subName.trim() || subAmount <= 0}
                className="flex-1 py-3 rounded-xl bg-gradient-to-r from-[#A55EEA] to-[#6366F1] text-white font-bold text-xs disabled:opacity-40 shadow-md active:scale-95 transition cursor-pointer"
              >
                {editingSub ? "Сохранить изменения" : "Добавить подписку"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: Goal Deposit */}
      {showDepositModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-sm glass-card rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-white/10">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Пополнение: {showDepositModal.title}</h3>
              <button onClick={() => setShowDepositModal(null)} className="text-slate-400 hover:text-slate-900 dark:hover:text-white">
                <X size={16} />
              </button>
            </div>

            <div>
              <label className="text-xs text-slate-600 dark:text-white/60 font-semibold mb-1 block">Сумма ({currency})</label>
              <input
                type="number"
                value={depositAmount}
                onChange={(e) => setDepositAmount(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white font-mono text-base focus:border-[#00F2FE] focus:outline-none"
              />
            </div>

            <div className="flex gap-2">
              {[1000, 5000, 10000, 25000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setDepositAmount(amt)}
                  className="flex-1 py-1.5 rounded-lg bg-slate-100 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 text-[11px] font-mono text-slate-700 dark:text-white/70 hover:bg-slate-200 dark:hover:bg-white/[0.08]"
                >
                  +{amt >= 1000 ? `${amt / 1000}k` : amt}
                </button>
              ))}
            </div>

            <button
              onClick={handleDeposit}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#00F2FE] to-[#10B981] text-black font-bold text-xs"
            >
              Внести средства
            </button>
          </div>
        </div>
      )}

      {/* MODAL 5: New Goal Modal */}
      {showNewGoalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-sm glass-card rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-white/10">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Новая цель накоплений</h3>
              <button onClick={() => setShowNewGoalModal(false)} className="text-slate-400 hover:text-slate-900 dark:hover:text-white">
                <X size={16} />
              </button>
            </div>

            <div>
              <label className="text-xs text-slate-600 dark:text-white/60 font-semibold mb-1 block">Название цели</label>
              <input
                type="text"
                value={newGoalTitle}
                onChange={(e) => setNewGoalTitle(e.target.value)}
                placeholder="Например: Автомобиль или Резерв"
                className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-xs focus:border-[#00F2FE] focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs text-slate-600 dark:text-white/60 font-semibold mb-1 block">Целевая сумма ({currency})</label>
              <input
                type="number"
                value={newGoalTarget}
                onChange={(e) => setNewGoalTarget(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white font-mono text-xs focus:border-[#00F2FE] focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs text-slate-600 dark:text-white/60 font-semibold mb-1 block">Срок достижения</label>
              <input
                type="date"
                value={newGoalDeadline}
                onChange={(e) => setNewGoalDeadline(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white font-mono text-xs focus:border-[#00F2FE] focus:outline-none"
              />
            </div>

            <button
              onClick={handleCreateGoal}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#00F2FE] to-[#6366F1] text-black font-bold text-xs"
            >
              Создать цель
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
