import React, { useState } from "react";
import { Transaction, TransactionType, Category } from "../../types";
import { loadCategories, getCategoryByName } from "../../lib/categories";
import { formatMoney } from "../../lib/currencies";
import { IconRenderer } from "../common/IconRenderer";
import { Lock, Calendar, Tag, Check, Delete } from "lucide-react";
import { encryptNote } from "../../lib/webauthn";
import confetti from "canvas-confetti";

interface ManualAddTabProps {
  currency: string;
  onAddTransaction: (tx: Omit<Transaction, "id">) => void;
  onClose: () => void;
}

export const ManualAddTab: React.FC<ManualAddTabProps> = ({
  currency,
  onAddTransaction,
  onClose,
}) => {
  const [type, setType] = useState<TransactionType>("expense");
  const [amountStr, setAmountStr] = useState("0");
  const [allCategories] = useState<Category[]>(() => loadCategories());
  const [selectedCategory, setSelectedCategory] = useState<string>("Кафе и рестораны");
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>("");
  const [customSubcategory, setCustomSubcategory] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [privateNote, setPrivateNote] = useState("");
  const [isEncrypted, setIsEncrypted] = useState(false);

  const categories = allCategories.filter((c) => c.type === type);
  const currentCategoryObj = allCategories.find((c) => c.name === selectedCategory);
  const availableSubcategories = currentCategoryObj?.subcategories || [];

  const handleDigit = (d: string) => {
    if (amountStr === "0" && d !== ".") {
      setAmountStr(d);
    } else if (d === "." && amountStr.includes(".")) {
      return;
    } else if (amountStr.length < 9) {
      setAmountStr((prev) => prev + d);
    }
  };

  const handleBackspace = () => {
    if (amountStr.length <= 1) {
      setAmountStr("0");
    } else {
      setAmountStr((prev) => prev.slice(0, -1));
    }
  };

  const handleSave = () => {
    const numericAmount = parseFloat(amountStr) || 0;
    if (numericAmount <= 0) return;

    confetti({
      particleCount: 60,
      spread: 60,
      origin: { y: 0.7 },
      colors: ["#00F2FE", "#6366F1", "#10B981"],
    });

    const finalSubcategory = customSubcategory.trim() || selectedSubcategory || undefined;

    onAddTransaction({
      type,
      amount: numericAmount,
      category: selectedCategory,
      subcategory: finalSubcategory,
      description: description.trim() || finalSubcategory || selectedCategory,
      date,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      source: "manual",
      isEncryptedNote: isEncrypted && Boolean(privateNote),
      rawNoteEncrypted: isEncrypted && privateNote ? encryptNote(privateNote) : privateNote,
    });

    onClose();
  };

  return (
    <div className="space-y-5 py-2">
      {/* Type Switcher Segmented Button */}
      <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl glass-card">
        <button
          type="button"
          onClick={() => {
            setType("expense");
            const firstExp = allCategories.find((c) => c.type === "expense");
            if (firstExp) setSelectedCategory(firstExp.name);
          }}
          className={`py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            type === "expense"
              ? "bg-[#FF4B72]/20 border border-[#FF4B72]/40 text-[#FF4B72] shadow-[0_0_15px_rgba(255,75,114,0.2)]"
              : "text-slate-500 dark:text-white/40 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          Расход
        </button>
        <button
          type="button"
          onClick={() => {
            setType("income");
            const firstInc = allCategories.find((c) => c.type === "income");
            if (firstInc) setSelectedCategory(firstInc.name);
          }}
          className={`py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            type === "income"
              ? "bg-[#10B981]/20 border border-[#10B981]/40 text-[#10B981] shadow-[0_0_15px_rgba(16,185,129,0.2)]"
              : "text-slate-500 dark:text-white/40 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          Доход
        </button>
      </div>

      {/* Amount Display & Keypad */}
      <div className="p-5 rounded-3xl glass-card text-center">
        <span className="text-xs font-semibold text-slate-500 dark:text-white/40 uppercase tracking-wider block mb-1">
          Сумма
        </span>
        <div className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white font-mono">
          {formatMoney(parseFloat(amountStr) || 0, currency, false)}
        </div>

        {/* Mini Calculator Keypad */}
        <div className="grid grid-cols-4 gap-2 mt-4 max-w-xs mx-auto">
          {["1", "2", "3", "+100", "4", "5", "6", "+500", "7", "8", "9", "+1k", ".", "0", "00", "del"].map(
            (btn) => {
              if (btn === "del") {
                return (
                  <button
                    key={btn}
                    type="button"
                    onClick={handleBackspace}
                    className="p-2.5 rounded-xl bg-slate-100 dark:bg-white/[0.04] hover:bg-slate-200 dark:hover:bg-white/10 active:scale-95 text-slate-600 dark:text-white/60 hover:text-slate-900 dark:hover:text-white flex items-center justify-center cursor-pointer transition border border-slate-200/80 dark:border-white/5"
                  >
                    <Delete size={16} />
                  </button>
                );
              }
              if (btn.startsWith("+")) {
                const addNum = btn === "+100" ? 100 : btn === "+500" ? 500 : 1000;
                return (
                  <button
                    key={btn}
                    type="button"
                    onClick={() => {
                      const cur = parseFloat(amountStr) || 0;
                      setAmountStr((cur + addNum).toString());
                    }}
                    className="p-2.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-600 dark:text-[#00F2FE] text-xs font-mono font-bold active:scale-95 transition cursor-pointer border border-cyan-500/30"
                  >
                    {btn}
                  </button>
                );
              }
              return (
                <button
                  key={btn}
                  type="button"
                  onClick={() => handleDigit(btn)}
                  className="p-2.5 rounded-xl bg-slate-100 dark:bg-white/[0.04] hover:bg-slate-200 dark:hover:bg-white/10 text-slate-900 dark:text-white text-sm font-semibold font-mono active:scale-95 transition cursor-pointer border border-slate-200/80 dark:border-white/5"
                >
                  {btn}
                </button>
              );
            }
          )}
        </div>
      </div>

      {/* Category Grid */}
      <div>
        <label className="text-xs text-slate-700 dark:text-white/60 font-semibold mb-2 block">Категория</label>
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-44 overflow-y-auto pr-1">
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.name;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.name);
                  setSelectedSubcategory("");
                  setCustomSubcategory("");
                }}
                className={`p-2.5 rounded-2xl border text-center flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                  isSelected
                    ? "bg-slate-900 text-white dark:bg-white/[0.1] dark:border-white/30 dark:text-white shadow-sm"
                    : "bg-slate-50 dark:bg-white/[0.02] border-slate-200/80 dark:border-white/5 text-slate-600 dark:text-white/50 hover:bg-slate-100 dark:hover:bg-white/[0.05]"
                }`}
              >
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${cat.color}20`, color: cat.color }}
                >
                  <IconRenderer name={cat.icon} size={16} />
                </div>
                <span className="text-[10px] font-medium leading-tight truncate w-full">
                  {cat.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Subcategories (Подкатегории) */}
      {availableSubcategories.length > 0 && (
        <div>
          <label className="text-xs text-slate-700 dark:text-white/60 font-semibold mb-1.5 flex items-center justify-between">
            <span>Подкатегория ({selectedCategory})</span>
            {selectedSubcategory && (
              <button
                type="button"
                onClick={() => setSelectedSubcategory("")}
                className="text-[10px] text-cyan-600 dark:text-[#00F2FE] hover:underline cursor-pointer"
              >
                Сбросить
              </button>
            )}
          </label>
          <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
            {availableSubcategories.map((sub) => {
              const isSubSelected = selectedSubcategory === sub;
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => {
                    setSelectedSubcategory(isSubSelected ? "" : sub);
                    if (!description || availableSubcategories.includes(description)) {
                      setDescription(isSubSelected ? "" : sub);
                    }
                  }}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-medium transition-all cursor-pointer border ${
                    isSubSelected
                      ? "bg-cyan-500/20 text-cyan-700 dark:text-[#00F2FE] border-cyan-500/40 shadow-sm"
                      : "bg-slate-100 dark:bg-white/[0.04] text-slate-700 dark:text-white/70 border-slate-200 dark:border-white/5 hover:bg-slate-200 dark:hover:bg-white/10"
                  }`}
                >
                  {sub}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Description & Date */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="text-xs text-slate-700 dark:text-white/60 font-semibold mb-1 block">Описание / Заметка</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Например: Обед в ресторане"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-xs placeholder:text-slate-400 dark:placeholder:text-white/30 focus:border-[#00F2FE] focus:outline-none"
          />
        </div>

        <div>
          <label className="text-xs text-slate-700 dark:text-white/60 font-semibold mb-1 block">Дата</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-xs font-mono focus:border-[#00F2FE] focus:outline-none"
          />
        </div>
      </div>

      {/* Private Encrypted Note Toggle */}
      <div className="p-3 rounded-2xl bg-slate-100/70 dark:bg-white/[0.02] border border-slate-200 dark:border-white/5 space-y-2">
        <div
          onClick={() => setIsEncrypted(!isEncrypted)}
          className="flex items-center justify-between cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <Lock size={14} className={isEncrypted ? "text-cyan-600 dark:text-[#00F2FE]" : "text-slate-400 dark:text-white/40"} />
            <span className="text-xs font-semibold text-slate-700 dark:text-white/70">
              Зашифрованная приватная заметка (E2E)
            </span>
          </div>
          <span className="text-[10px] font-mono text-slate-400 dark:text-white/40">
            {isEncrypted ? "ВКЛ" : "ВЫКЛ"}
          </span>
        </div>

        {isEncrypted && (
          <textarea
            value={privateNote}
            onChange={(e) => setPrivateNote(e.target.value)}
            rows={2}
            placeholder="Секретный комментарий (шифруется на устройстве перед сохранением)..."
            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-xs focus:border-[#00F2FE] focus:outline-none"
          />
        )}
      </div>

      {/* Submit Button */}
      <button
        type="button"
        id="manual-save-btn"
        onClick={handleSave}
        disabled={parseFloat(amountStr) <= 0}
        className="w-full py-4 rounded-xl font-bold text-sm bg-gradient-to-r from-[#00F2FE] via-[#6366F1] to-[#10B981] text-black shadow-[0_0_25px_rgba(0,242,254,0.35)] flex items-center justify-center gap-2 hover:opacity-95 active:scale-95 transition disabled:opacity-30 cursor-pointer"
      >
        <Check size={18} />
        <span>Сохранить операцию</span>
      </button>
    </div>
  );
};
