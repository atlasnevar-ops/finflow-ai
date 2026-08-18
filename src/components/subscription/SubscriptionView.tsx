import React, { useState } from "react";
import { UserProfile } from "../../types";
import {
  Crown,
  Check,
  Sparkles,
  Zap,
  Shield,
  CreditCard,
  X,
} from "lucide-react";
import confetti from "canvas-confetti";

interface SubscriptionViewProps {
  profile: UserProfile;
  currency: string;
  onUpgradeSuccess: () => void;
}

export const SubscriptionView: React.FC<SubscriptionViewProps> = ({
  profile,
  currency,
  onUpgradeSuccess,
}) => {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("yearly");
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [selectedGateway, setSelectedGateway] = useState<"yookassa" | "stripe" | "sbp">("sbp");
  const [isProcessing, setIsProcessing] = useState(false);

  const priceMonthly = 490;
  const priceYearly = 390; // 390/mo billed annually (4680/yr)

  const handlePaymentSubmit = async () => {
    setIsProcessing(true);

    // Mock payment gateway flow with onSuccessPayment hook
    await new Promise((resolve) => setTimeout(resolve, 1200));

    confetti({
      particleCount: 100,
      spread: 90,
      origin: { y: 0.6 },
      colors: ["#FFD700", "#00F2FE", "#6366F1", "#10B981"],
    });

    setIsProcessing(false);
    setShowCheckoutModal(false);
    onUpgradeSuccess();
  };

  return (
    <div className="space-y-6 pb-24 lg:pb-8 max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className="text-center space-y-3 py-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gradient-to-r from-amber-400/20 to-amber-600/20 border border-amber-400/40 text-amber-600 dark:text-amber-300 text-xs font-mono font-bold shadow-sm">
          <Crown size={14} />
          <span>ТАРИФЫ И КАССА</span>
        </div>
        <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Интеллектуальный контроль финансов
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-white/60 max-w-lg mx-auto">
          Получите безлимитный голосовой ввод, персонального AI-советника на базе Gemini и биометрическую защиту
        </p>

        {/* Billing Cycle Switcher */}
        <div className="inline-flex items-center p-1 rounded-2xl glass-card border mt-4">
          <button
            onClick={() => setBillingCycle("monthly")}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              billingCycle === "monthly"
                ? "bg-slate-900 text-white dark:bg-white/15 dark:text-white shadow-sm"
                : "text-slate-500 dark:text-white/40 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Ежемесячно
          </button>
          <button
            onClick={() => setBillingCycle("yearly")}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              billingCycle === "yearly"
                ? "bg-gradient-to-r from-[#00F2FE]/20 to-[#6366F1]/20 border border-[#00F2FE]/40 text-slate-900 dark:text-white shadow-sm"
                : "text-slate-500 dark:text-white/40 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <span>Ежегодно</span>
            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-600 dark:text-[#10B981] font-extrabold">
              -20%
            </span>
          </button>
        </div>
      </div>

      {/* Plan Comparison Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* FREE PLAN */}
        <div className="p-6 sm:p-8 rounded-3xl glass-card space-y-6 flex flex-col justify-between">
          <div className="space-y-4">
            <div>
              <span className="text-xs font-mono font-bold text-slate-400 dark:text-white/50 uppercase tracking-wider block">
                Базовый
              </span>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-1">FinFlow Free</h3>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white font-mono mt-2">
                0 ₽ <span className="text-xs text-slate-400 dark:text-white/40 font-normal">/ навсегда</span>
              </div>
            </div>

            <ul className="space-y-3 text-xs text-slate-600 dark:text-white/70 pt-4 border-t border-slate-200 dark:border-white/5">
              <li className="flex items-center gap-2.5">
                <Check size={16} className="text-[#10B981]" />
                <span>Ручной ввод транзакций и категорий</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check size={16} className="text-[#10B981]" />
                <span>Базовая аналитика и круговые диаграммы</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check size={16} className="text-[#10B981]" />
                <span>Экспорт истории в CSV и JSON</span>
              </li>
              <li className="flex items-center gap-2.5 text-slate-300 dark:text-white/30">
                <X size={16} />
                <span>Голосовой AI-парсер (до 5 в день)</span>
              </li>
              <li className="flex items-center gap-2.5 text-slate-300 dark:text-white/30">
                <X size={16} />
                <span>Персональный AI-советник на Gemini</span>
              </li>
              <li className="flex items-center gap-2.5 text-slate-300 dark:text-white/30">
                <X size={16} />
                <span>Face ID / Touch ID биометрия</span>
              </li>
            </ul>
          </div>

          <button
            disabled
            className="w-full py-3 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-400 dark:text-white/40 text-center"
          >
            Текущий базовый уровень
          </button>
        </div>

        {/* PRO PLAN */}
        <div className="p-6 sm:p-8 rounded-3xl glass-card border border-amber-400/40 shadow-lg space-y-6 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 bg-gradient-to-l from-amber-400 to-amber-600 text-black text-[10px] font-extrabold px-4 py-1 rounded-bl-2xl shadow-lg">
            ВЫБОР 94% ПОЛЬЗОВАТЕЛЕЙ
          </div>

          <div className="space-y-4">
            <div>
              <span className="text-xs font-mono font-bold text-amber-600 dark:text-amber-300 uppercase tracking-wider block">
                Премиальный
              </span>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-1 flex items-center gap-2">
                FinFlow PRO
                <Sparkles size={18} className="text-amber-500" />
              </h3>
              <div className="text-3xl font-extrabold text-slate-900 dark:text-white font-mono mt-2 flex items-baseline gap-2">
                <span>{billingCycle === "yearly" ? priceYearly : priceMonthly} ₽</span>
                <span className="text-xs text-slate-500 dark:text-white/40 font-normal">
                  / месяц {billingCycle === "yearly" ? "(4 680 ₽/год)" : ""}
                </span>
              </div>
            </div>

            <ul className="space-y-3 text-xs text-slate-700 dark:text-white/90 pt-4 border-t border-slate-200 dark:border-white/10">
              <li className="flex items-center gap-2.5">
                <div className="p-0.5 rounded-full bg-[#10B981]/20 text-[#10B981]">
                  <Check size={14} />
                </div>
                <span><strong>Безлимитный Voice AI</strong> парсер речи и чеков</span>
              </li>
              <li className="flex items-center gap-2.5">
                <div className="p-0.5 rounded-full bg-[#10B981]/20 text-[#10B981]">
                  <Check size={14} />
                </div>
                <span><strong>AI-Советник Gemini</strong> со стримингом и сценариями</span>
              </li>
              <li className="flex items-center gap-2.5">
                <div className="p-0.5 rounded-full bg-[#10B981]/20 text-[#10B981]">
                  <Check size={14} />
                </div>
                <span><strong>Face ID / Touch ID</strong> и автоблокировка через 2 мин</span>
              </li>
              <li className="flex items-center gap-2.5">
                <div className="p-0.5 rounded-full bg-[#10B981]/20 text-[#10B981]">
                  <Check size={14} />
                </div>
                <span>Мультивалютный учет и автоматическая конвертация</span>
              </li>
              <li className="flex items-center gap-2.5">
                <div className="p-0.5 rounded-full bg-[#10B981]/20 text-[#10B981]">
                  <Check size={14} />
                </div>
                <span>Клиентское E2E шифрование конфиденциальных заметок</span>
              </li>
            </ul>
          </div>

          <button
            id="open-checkout-modal-btn"
            onClick={() => setShowCheckoutModal(true)}
            className="w-full py-4 rounded-xl font-bold text-sm bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 text-black shadow-[0_0_25px_rgba(251,191,36,0.35)] flex items-center justify-center gap-2 hover:opacity-95 active:scale-95 transition cursor-pointer"
          >
            <Crown size={18} />
            <span>{profile.isPro ? "Продлить подписку PRO" : "Оформить FinFlow PRO"}</span>
          </button>
        </div>
      </div>

      {/* Checkout Modal with Payment Gateway Hooks */}
      {showCheckoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-md glass-card rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10">
              <div className="flex items-center gap-2">
                <Crown size={20} className="text-amber-500" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Оформление FinFlow PRO</h3>
              </div>
              <button
                onClick={() => setShowCheckoutModal(false)}
                className="text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-slate-100 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 space-y-1">
              <div className="flex justify-between text-xs text-slate-600 dark:text-white/60">
                <span>Тариф:</span>
                <span className="text-slate-900 dark:text-white font-semibold">PRO ({billingCycle === "yearly" ? "1 год" : "1 месяц"})</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-slate-900 dark:text-white font-mono pt-1">
                <span>Итого к оплате:</span>
                <span className="text-amber-600 dark:text-amber-400">{billingCycle === "yearly" ? "4 680 ₽" : "490 ₽"}</span>
              </div>
            </div>

            {/* Payment Methods */}
            <div>
              <label className="text-xs text-slate-600 dark:text-white/60 font-semibold mb-2 block">
                Способ оплаты:
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "sbp", label: "СБП (0% ком.)" },
                  { id: "yookassa", label: "ЮKassa / Карта" },
                  { id: "stripe", label: "Stripe / Intl" },
                ].map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setSelectedGateway(m.id as any)}
                    className={`p-3 rounded-xl border text-center text-xs font-semibold transition cursor-pointer ${
                      selectedGateway === m.id
                        ? "bg-amber-400/20 border-amber-500 text-amber-700 dark:text-amber-300 font-bold"
                        : "bg-slate-100 dark:bg-white/[0.02] border-slate-200 dark:border-white/10 text-slate-600 dark:text-white/60 hover:bg-slate-200 dark:hover:bg-white/[0.05]"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-white/40 leading-relaxed">
              Безопасная оплата через шлюз. После подтверждения тариф PRO активируется мгновенно на вашем аккаунте.
            </p>

            <button
              onClick={handlePaymentSubmit}
              disabled={isProcessing}
              className="w-full py-4 rounded-xl font-bold text-sm bg-gradient-to-r from-amber-400 to-amber-600 text-black shadow-[0_0_25px_rgba(251,191,36,0.35)] flex items-center justify-center gap-2 hover:opacity-95 active:scale-95 transition disabled:opacity-40 cursor-pointer"
            >
              {isProcessing ? (
                <>
                  <Sparkles size={18} className="animate-spin" />
                  <span>Обработка платежа...</span>
                </>
              ) : (
                <>
                  <CreditCard size={18} />
                  <span>Оплатить {billingCycle === "yearly" ? "4 680 ₽" : "490 ₽"}</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
