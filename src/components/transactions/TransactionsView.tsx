import React, { useState, useMemo } from "react";
import { Transaction, Category } from "../../types";
import { formatMoney } from "../../lib/currencies";
import { loadCategories, getCategoryByName } from "../../lib/categories";
import { IconRenderer } from "../common/IconRenderer";
import {
  Search,
  Download,
  Trash2,
  Edit2,
  Mic,
  ArrowUpDown,
  Lock,
  Plus,
  X,
  FileSpreadsheet,
} from "lucide-react";
import { exportTransactionsAsCSV } from "../../lib/storage";

interface TransactionsViewProps {
  transactions: Transaction[];
  currency: string;
  stealth: boolean;
  onDeleteTransaction: (id: string) => void;
  onUpdateTransaction: (transaction: Transaction) => void;
  onOpenAddModal: () => void;
}

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  transactions,
  currency,
  stealth,
  onDeleteTransaction,
  onUpdateTransaction,
  onOpenAddModal,
}) => {
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<"all" | "expense" | "income">("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"date-desc" | "date-asc" | "amount-desc" | "amount-asc">("date-desc");
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const categories = useMemo(() => loadCategories(), []);

  // Filter & Sort logic
  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      // Search
      const matchSearch =
        !search ||
        t.description.toLowerCase().includes(search.toLowerCase()) ||
        t.category.toLowerCase().includes(search.toLowerCase()) ||
        (t.tags || []).some((tag) => tag.toLowerCase().includes(search.toLowerCase()));

      // Type
      const matchType = filterType === "all" || t.type === filterType;

      // Category
      const matchCat = selectedCategory === "all" || t.category === selectedCategory;

      return matchSearch && matchType && matchCat;
    }).sort((a, b) => {
      if (sortBy === "date-desc") return new Date(b.date).getTime() - new Date(a.date).getTime();
      if (sortBy === "date-asc") return new Date(a.date).getTime() - new Date(b.date).getTime();
      if (sortBy === "amount-desc") return b.amount - a.amount;
      if (sortBy === "amount-asc") return a.amount - b.amount;
      return 0;
    });
  }, [transactions, search, filterType, selectedCategory, sortBy]);

  // Filtered Summary stats
  const filteredIncome = filtered.filter((t) => t.type === "income").reduce((acc, t) => acc + t.amount, 0);
  const filteredExpense = filtered.filter((t) => t.type === "expense").reduce((acc, t) => acc + t.amount, 0);

  const handleSaveEdit = () => {
    if (editingTx) {
      onUpdateTransaction(editingTx);
      setEditingTx(null);
    }
  };

  return (
    <div className="space-y-6 pb-24 lg:pb-8">
      {/* Top Title & Export Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            История транзакций
          </h2>
          <p className="text-xs text-slate-500 dark:text-white/50 mt-0.5">
            Умный поиск, фильтрация и экспорт данных
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => exportTransactionsAsCSV(filtered)}
            className="px-3.5 py-2 rounded-xl glass-card border hover:border-slate-300 dark:hover:border-white/20 text-xs font-semibold text-slate-700 dark:text-white/80 hover:text-slate-900 dark:hover:text-white flex items-center gap-1.5 transition active:scale-95 cursor-pointer shadow-sm"
            title="Экспорт в CSV для Excel/Таблиц"
          >
            <FileSpreadsheet size={14} className="text-[#10B981]" />
            <span>CSV</span>
          </button>

          <button
            onClick={onOpenAddModal}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#00F2FE] to-[#6366F1] text-black text-xs font-bold flex items-center gap-1.5 shadow-[0_0_20px_rgba(0,242,254,0.3)] active:scale-95 transition cursor-pointer"
          >
            <Plus size={14} />
            <span>Добавить</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="p-4 sm:p-5 rounded-3xl glass-card space-y-3.5">
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-white/40" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск по описанию, категории, тегам..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-xs placeholder:text-slate-400 dark:placeholder:text-white/30 focus:border-[#00F2FE] focus:outline-none"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Type Segmented buttons */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10">
            {(["all", "expense", "income"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setFilterType(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  filterType === t
                    ? "bg-slate-900 text-white dark:bg-white/15 dark:text-white shadow-sm"
                    : "text-slate-500 dark:text-white/40 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {t === "all" ? "Все" : t === "expense" ? "Расходы" : "Доходы"}
              </button>
            ))}
          </div>

          {/* Sort Selector */}
          <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-xs text-slate-700 dark:text-white/70">
            <ArrowUpDown size={14} className="text-cyan-600 dark:text-[#00F2FE]" />
            <select
              value={sortBy}
              onChange={(e: any) => setSortBy(e.target.value)}
              className="bg-transparent text-xs text-slate-900 dark:text-white focus:outline-none cursor-pointer"
            >
              <option value="date-desc" className="bg-white dark:bg-[#07090E] text-slate-900 dark:text-white">Сначала новые</option>
              <option value="date-asc" className="bg-white dark:bg-[#07090E] text-slate-900 dark:text-white">Сначала старые</option>
              <option value="amount-desc" className="bg-white dark:bg-[#07090E] text-slate-900 dark:text-white">Сумма (макс)</option>
              <option value="amount-asc" className="bg-white dark:bg-[#07090E] text-slate-900 dark:text-white">Сумма (мин)</option>
            </select>
          </div>
        </div>

        {/* Category Filter Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setSelectedCategory("all")}
            className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition cursor-pointer ${
              selectedCategory === "all"
                ? "bg-slate-900 text-white dark:bg-[#00F2FE]/20 dark:border dark:border-[#00F2FE]/40 dark:text-[#00F2FE]"
                : "bg-slate-100 dark:bg-white/[0.02] border border-slate-200 dark:border-white/5 text-slate-600 dark:text-white/50 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Все категории
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.name)}
              className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                selectedCategory === cat.name
                  ? "bg-slate-900 text-white dark:bg-[#00F2FE]/20 dark:border dark:border-[#00F2FE]/40 dark:text-[#00F2FE]"
                  : "bg-slate-100 dark:bg-white/[0.02] border border-slate-200 dark:border-white/5 text-slate-600 dark:text-white/50 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Filter Stats Bar */}
      <div className="flex items-center justify-between text-xs text-slate-600 dark:text-white/60 px-2">
        <span>Найдено: <strong className="text-slate-900 dark:text-white">{filtered.length}</strong> операций</span>
        <div className="flex items-center gap-4 font-mono">
          <span className="text-[#10B981] font-bold">+{formatMoney(filteredIncome, currency, stealth)}</span>
          <span className="text-[#FF4B72] font-bold">-{formatMoney(filteredExpense, currency, stealth)}</span>
        </div>
      </div>

      {/* Transactions Table / List */}
      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="p-12 text-center rounded-3xl glass-card border text-slate-400 dark:text-white/40 text-xs">
            Нет транзакций по заданным критериям фильтра
          </div>
        ) : (
          filtered.map((tx) => {
            const cat = getCategoryByName(tx.category);
            const isExpense = tx.type === "expense";

            return (
              <div
                key={tx.id}
                className="p-4 rounded-2xl glass-card hover:border-slate-300 dark:hover:border-white/20 transition-all flex items-center justify-between group"
              >
                {/* Left side: Icon, Title, Date, Tags */}
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border border-slate-200 dark:border-white/10"
                    style={{ backgroundColor: `${cat.color}20`, color: cat.color }}
                  >
                    <IconRenderer name={cat.icon} size={20} />
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">{tx.description}</p>
                      {tx.source === "voice_ai" && (
                        <span className="shrink-0 px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-600 dark:text-[#00F2FE] text-[9px] font-bold flex items-center gap-0.5" title="Распознано с помощью Voice AI">
                          <Mic size={9} />
                          AI
                        </span>
                      )}
                      {tx.isEncryptedNote && (
                        <span className="shrink-0 p-1 rounded bg-amber-400/10 text-amber-500 dark:text-amber-300 text-[10px]" title="Зашифрованная приватная заметка">
                          <Lock size={10} />
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-white/40 mt-1">
                      <span className="font-medium text-slate-700 dark:text-white/60">{tx.category}</span>
                      <span>•</span>
                      <span className="font-mono">{tx.date}</span>
                      {tx.time && (
                        <>
                          <span>•</span>
                          <span className="font-mono">{tx.time}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right side: Amount and Actions */}
                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <span
                      className={`text-sm sm:text-base font-bold font-mono ${
                        isExpense ? "text-slate-900 dark:text-white" : "text-[#10B981]"
                      }`}
                    >
                      {stealth
                        ? "••••••"
                        : `${isExpense ? "-" : "+"}${formatMoney(tx.amount, currency, false)}`}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => setEditingTx(tx)}
                      title="Редактировать"
                      className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 text-slate-400 hover:text-slate-900 dark:hover:text-white transition cursor-pointer"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      onClick={() => onDeleteTransaction(tx.id)}
                      title="Удалить"
                      className="p-2 rounded-lg hover:bg-rose-500/10 text-slate-400 hover:text-rose-500 transition cursor-pointer"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Edit Transaction Modal */}
      {editingTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/75 backdrop-blur-md">
          <div className="w-full max-w-md glass-card rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Редактирование операции</h3>
              <button onClick={() => setEditingTx(null)} className="text-slate-400 hover:text-slate-900 dark:hover:text-white">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-600 dark:text-white/60 font-semibold mb-1 block">Сумма ({currency})</label>
                <input
                  type="number"
                  value={editingTx.amount}
                  onChange={(e) => setEditingTx({ ...editingTx, amount: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-sm font-mono focus:border-[#00F2FE] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-slate-600 dark:text-white/60 font-semibold mb-1 block">Описание</label>
                <input
                  type="text"
                  value={editingTx.description}
                  onChange={(e) => setEditingTx({ ...editingTx, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-xs focus:border-[#00F2FE] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-slate-600 dark:text-white/60 font-semibold mb-1 block">Категория</label>
                <select
                  value={editingTx.category}
                  onChange={(e) => setEditingTx({ ...editingTx, category: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-xs focus:border-[#00F2FE] focus:outline-none cursor-pointer"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.name} className="bg-white dark:bg-[#07090E] text-slate-900 dark:text-white">
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-slate-600 dark:text-white/60 font-semibold mb-1 block">Дата</label>
                <input
                  type="date"
                  value={editingTx.date}
                  onChange={(e) => setEditingTx({ ...editingTx, date: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-xs font-mono focus:border-[#00F2FE] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setEditingTx(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-slate-600 dark:text-white/60 hover:text-slate-900 dark:hover:text-white text-xs font-semibold cursor-pointer"
              >
                Отмена
              </button>
              <button
                onClick={handleSaveEdit}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#00F2FE] to-[#6366F1] text-black text-xs font-bold cursor-pointer"
              >
                Сохранить
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
