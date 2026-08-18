import React, { useState } from "react";
import { Transaction } from "../../types";
import { VoiceAddTab } from "./VoiceAddTab";
import { ManualAddTab } from "./ManualAddTab";
import { X, Mic, Edit3 } from "lucide-react";
import { motion } from "motion/react";

interface AddTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  currency: string;
  onAddTransaction: (tx: Omit<Transaction, "id">) => void;
}

export const AddTransactionModal: React.FC<AddTransactionModalProps> = ({
  isOpen,
  onClose,
  currency,
  onAddTransaction,
}) => {
  const [activeMode, setActiveMode] = useState<"voice" | "manual">("voice");

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 dark:bg-black/80 backdrop-blur-md overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="w-full max-w-lg glass-card rounded-3xl p-6 shadow-2xl relative my-auto"
      >
        {/* Header with Mode Switcher & Close */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-white/10">
          <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10">
            <button
              onClick={() => setActiveMode("voice")}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeMode === "voice"
                  ? "bg-gradient-to-r from-[#00F2FE] to-[#6366F1] text-black shadow-sm"
                  : "text-slate-500 dark:text-white/50 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Mic size={14} />
              <span>Голос (AI)</span>
            </button>
            <button
              onClick={() => setActiveMode("manual")}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeMode === "manual"
                  ? "bg-slate-900 text-white dark:bg-white/15 dark:text-white border border-transparent dark:border-white/20"
                  : "text-slate-500 dark:text-white/50 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Edit3 size={14} />
              <span>Вручную</span>
            </button>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 dark:bg-white/[0.04] hover:bg-slate-200 dark:hover:bg-white/10 text-slate-500 dark:text-white/50 hover:text-slate-900 dark:hover:text-white transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content Tabs */}
        {activeMode === "voice" ? (
          <VoiceAddTab
            currency={currency}
            onAddTransaction={onAddTransaction}
            onClose={onClose}
          />
        ) : (
          <ManualAddTab
            currency={currency}
            onAddTransaction={onAddTransaction}
            onClose={onClose}
          />
        )}
      </motion.div>
    </div>
  );
};
