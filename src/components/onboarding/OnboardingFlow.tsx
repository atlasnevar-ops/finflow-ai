import React, { useState } from "react";
import { UserProfile, SavingsGoal } from "../../types";
import { SUPPORTED_CURRENCIES } from "../../lib/currencies";
import { PRESET_AVATARS } from "../../lib/avatars";
import {
  Sparkles,
  ArrowRight,
  Shield,
  Target,
  Coins,
  Check,
  CheckCircle2,
  Scan,
  User,
  Mail,
  Wallet,
  Lock,
} from "lucide-react";
import confetti from "canvas-confetti";

interface OnboardingFlowProps {
  onComplete: (
    profileUpdates: Partial<UserProfile>,
    initialGoal?: SavingsGoal,
    initialBalance?: number
  ) => void;
}

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({ onComplete }) => {
  const [step, setStep] = useState(1);

  // Step 1: User Profile
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [selectedAvatar, setSelectedAvatar] = useState(PRESET_AVATARS[0]);

  // Step 2: Currency & Initial Balance
  const [selectedCurrency, setSelectedCurrency] = useState("RUB");
  const [initialBalance, setInitialBalance] = useState<number>(50000);

  // Step 3: Savings Goal
  const [goalTitle, setGoalTitle] = useState("Финансовая подушка безопасности");
  const [goalAmount, setGoalAmount] = useState(300000);

  // Step 4: Security PIN & Biometrics
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [enableBio, setEnableBio] = useState(true);
  const [pinError, setPinError] = useState("");

  const triggerConfetti = () => {
    confetti({
      particleCount: 90,
      spread: 75,
      origin: { y: 0.6 },
      colors: ["#00F2FE", "#6366F1", "#10B981", "#FF4B72"],
    });
  };

  const handleStep1Next = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setName("Пользователь");
    }
    setStep(2);
  };

  const handleFinish = () => {
    const finalPin = pin || "1234";
    if (pin && confirmPin && pin !== confirmPin) {
      setPinError("PIN-коды не совпадают");
      return;
    }

    triggerConfetti();

    const newGoal: SavingsGoal = {
      id: "goal-" + Date.now(),
      title: goalTitle.trim() || "Финансовая цель",
      targetAmount: Number(goalAmount) || 100000,
      currentAmount: 0,
      deadline: "2026-12-31",
      color: "#00F2FE",
      icon: "ShieldCheck",
    };

    onComplete(
      {
        name: name.trim() || "Пользователь",
        email: email.trim() || "user@finflow.ai",
        avatarUrl: selectedAvatar,
        currency: selectedCurrency,
        pinHash: finalPin,
        biometricsEnabled: enableBio,
        hasCompletedOnboarding: true,
        isPro: true,
      },
      newGoal,
      initialBalance > 0 ? initialBalance : undefined
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#07090E] flex items-center justify-center p-4 select-none overflow-y-auto">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 ambient-glow-indigo rounded-full filter blur-[100px] pointer-events-none opacity-50" />

      <div className="w-full max-w-lg glass-card rounded-3xl p-6 sm:p-8 relative z-10 border border-white/15 shadow-2xl bg-[#0c1017]/90 backdrop-blur-2xl my-auto">
        {/* Step Progress Bar */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  step === i
                    ? "w-8 bg-[#00F2FE]"
                    : step > i
                    ? "w-4 bg-[#10B981]"
                    : "w-4 bg-white/10"
                }`}
              />
            ))}
          </div>
          <span className="text-xs text-white/50 font-mono font-bold">Шаг {step} из 4</span>
        </div>

        {/* STEP 1: Registration / Profile */}
        {step === 1 && (
          <div>
            <div className="w-12 h-12 rounded-2xl bg-[#00F2FE]/10 border border-[#00F2FE]/30 flex items-center justify-center text-[#00F2FE] mb-4">
              <User size={24} />
            </div>
            <h2 className="text-2xl font-extrabold text-white">Регистрация в FinFlow</h2>
            <p className="text-xs text-white/50 mt-1 mb-6">
              Создайте ваш личный защищенный финансовый профиль
            </p>

            <form onSubmit={handleStep1Next} className="space-y-4 mb-6">
              <div>
                <label className="text-xs text-white/70 font-semibold mb-1.5 block">
                  Ваше имя или никнейм
                </label>
                <div className="relative">
                  <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Например: Фёдор"
                    className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white/[0.04] border border-white/10 text-white text-sm focus:border-[#00F2FE] focus:outline-none transition"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-white/70 font-semibold mb-1.5 block">
                  Email для отчетов и доступа
                </label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white/[0.04] border border-white/10 text-white text-sm focus:border-[#00F2FE] focus:outline-none transition"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-white/70 font-semibold mb-2 block">
                  Выберите аватар профиля
                </label>
                <div className="flex gap-2.5 overflow-x-auto pb-2">
                  {PRESET_AVATARS.map((avatar, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedAvatar(avatar)}
                      className={`relative w-12 h-12 rounded-full overflow-hidden shrink-0 border-2 transition cursor-pointer ${
                        selectedAvatar === avatar
                          ? "border-[#00F2FE] scale-105 shadow-[0_0_12px_#00F2FE]"
                          : "border-white/15 opacity-60 hover:opacity-100"
                      }`}
                    >
                      <img src={avatar} alt="Avatar" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl font-bold text-sm bg-gradient-to-r from-[#00F2FE] to-[#6366F1] text-black flex items-center justify-center gap-2 hover:opacity-95 active:scale-95 transition cursor-pointer shadow-lg mt-2"
              >
                <span>Продолжить</span>
                <ArrowRight size={16} />
              </button>
            </form>
          </div>
        )}

        {/* STEP 2: Currency & Starting Balance */}
        {step === 2 && (
          <div>
            <div className="w-12 h-12 rounded-2xl bg-[#10B981]/10 border border-[#10B981]/30 flex items-center justify-center text-[#10B981] mb-4">
              <Coins size={24} />
            </div>
            <h2 className="text-2xl font-extrabold text-white">Валюта и капитал</h2>
            <p className="text-xs text-white/50 mt-1 mb-6">
              Выберите валюту расчетов и укажите ваш текущий стартовый баланс
            </p>

            <div className="grid grid-cols-2 gap-2.5 max-h-48 overflow-y-auto mb-5 pr-1">
              {SUPPORTED_CURRENCIES.map((curr) => (
                <button
                  key={curr.code}
                  type="button"
                  onClick={() => setSelectedCurrency(curr.code)}
                  className={`p-3 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                    selectedCurrency === curr.code
                      ? "bg-[#00F2FE]/15 border-[#00F2FE]/50 text-white shadow-[0_0_12px_rgba(0,242,254,0.2)]"
                      : "bg-white/[0.03] border-white/10 text-white/70 hover:bg-white/[0.06]"
                  }`}
                >
                  <div>
                    <span className="text-xs font-mono font-bold text-[#00F2FE] block">{curr.code}</span>
                    <span className="text-xs text-white/80">{curr.name.split(" ")[0]}</span>
                  </div>
                  <span className="text-lg font-bold font-mono text-white/90">{curr.symbol}</span>
                </button>
              ))}
            </div>

            <div className="space-y-2 mb-6">
              <label className="text-xs text-white/70 font-semibold block">
                Стартовый баланс на картах и счетах ({selectedCurrency})
              </label>
              <div className="relative">
                <Wallet size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
                <input
                  type="number"
                  value={initialBalance}
                  onChange={(e) => setInitialBalance(Number(e.target.value))}
                  placeholder="50000"
                  className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white/[0.04] border border-white/10 text-white text-sm font-mono focus:border-[#00F2FE] focus:outline-none transition"
                />
              </div>

              {/* Quick presets */}
              <div className="flex gap-2 pt-1">
                {[0, 20000, 50000, 150000, 500000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setInitialBalance(amt)}
                    className="flex-1 py-1.5 rounded-xl bg-white/[0.03] border border-white/10 text-[11px] font-mono text-white/70 hover:bg-white/[0.08] transition"
                  >
                    {amt === 0 ? "0" : amt >= 1000000 ? `${amt / 1000000}M` : `${amt / 1000}k`}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="py-3 px-5 rounded-2xl border border-white/10 text-white/60 hover:text-white text-xs font-semibold"
              >
                Назад
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="flex-1 py-3.5 rounded-2xl font-bold text-sm bg-gradient-to-r from-[#00F2FE] to-[#6366F1] text-black flex items-center justify-center gap-2 hover:opacity-95 active:scale-95 transition cursor-pointer shadow-lg"
              >
                <span>Продолжить</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Savings Goal */}
        {step === 3 && (
          <div>
            <div className="w-12 h-12 rounded-2xl bg-[#6366F1]/10 border border-[#6366F1]/30 flex items-center justify-center text-[#6366F1] mb-4">
              <Target size={24} />
            </div>
            <h2 className="text-2xl font-extrabold text-white">Финансовая цель</h2>
            <p className="text-xs text-white/50 mt-1 mb-6">
              Установите первую цель для мотивации и AI-трекинга сбережений
            </p>

            <div className="space-y-4 mb-6">
              <div>
                <label className="text-xs text-white/70 font-semibold mb-1.5 block">
                  Название цели
                </label>
                <input
                  type="text"
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                  placeholder="Например: Подушка безопасности"
                  className="w-full px-4 py-3 rounded-2xl bg-white/[0.04] border border-white/10 text-white text-sm focus:border-[#00F2FE] focus:outline-none transition"
                />
              </div>

              {/* Goal Presets */}
              <div className="flex flex-wrap gap-2">
                {[
                  "Подушка безопасности",
                  "Новый автомобиль",
                  "Отпуск и путешествие",
                  "Инвестиционный капитал",
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setGoalTitle(preset)}
                    className={`py-1.5 px-3 rounded-xl border text-xs transition cursor-pointer ${
                      goalTitle === preset
                        ? "bg-[#6366F1]/20 border-[#6366F1] text-white"
                        : "bg-white/[0.03] border-white/10 text-white/60 hover:bg-white/[0.06]"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <div>
                <label className="text-xs text-white/70 font-semibold mb-1.5 block">
                  Сумма цели ({selectedCurrency})
                </label>
                <input
                  type="number"
                  value={goalAmount}
                  onChange={(e) => setGoalAmount(Number(e.target.value))}
                  placeholder="300000"
                  className="w-full px-4 py-3 rounded-2xl bg-white/[0.04] border border-white/10 text-white text-sm font-mono focus:border-[#00F2FE] focus:outline-none transition"
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="py-3 px-5 rounded-2xl border border-white/10 text-white/60 hover:text-white text-xs font-semibold"
              >
                Назад
              </button>
              <button
                type="button"
                onClick={() => setStep(4)}
                className="flex-1 py-3.5 rounded-2xl font-bold text-sm bg-gradient-to-r from-[#00F2FE] to-[#6366F1] text-black flex items-center justify-center gap-2 hover:opacity-95 active:scale-95 transition cursor-pointer shadow-lg"
              >
                <span>Продолжить</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Security & PIN */}
        {step === 4 && (
          <div>
            <div className="w-12 h-12 rounded-2xl bg-[#FF4B72]/10 border border-[#FF4B72]/30 flex items-center justify-center text-[#FF4B72] mb-4">
              <Shield size={24} />
            </div>
            <h2 className="text-2xl font-extrabold text-white">Защита аккаунта</h2>
            <p className="text-xs text-white/50 mt-1 mb-6">
              Установите 4-значный PIN-код и биометрию для мгновенного входа
            </p>

            <div className="space-y-4 mb-6">
              <div>
                <label className="text-xs text-white/70 font-semibold mb-1.5 block">
                  4-значный PIN-код
                </label>
                <input
                  type="password"
                  maxLength={4}
                  value={pin}
                  onChange={(e) => {
                    setPin(e.target.value.replace(/\D/g, "").slice(0, 4));
                    setPinError("");
                  }}
                  className="w-full px-4 py-3 rounded-2xl bg-white/[0.04] border border-white/10 text-white text-center tracking-[1em] text-lg font-mono focus:border-[#00F2FE] focus:outline-none transition"
                  placeholder="••••"
                />
              </div>

              {/* Biometrics Toggle */}
              <div
                onClick={() => setEnableBio(!enableBio)}
                className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-between cursor-pointer hover:bg-white/[0.06] transition"
              >
                <div className="flex items-center gap-3">
                  <Scan size={20} className="text-[#00F2FE]" />
                  <div>
                    <p className="text-xs font-bold text-white">Вход по Face ID / Touch ID</p>
                    <p className="text-[11px] text-white/50">Мгновенный доступ при запуске</p>
                  </div>
                </div>
                <div
                  className={`w-10 h-6 rounded-full p-1 transition-colors ${
                    enableBio ? "bg-[#00F2FE]" : "bg-white/20"
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-black transition-transform ${
                      enableBio ? "translate-x-4" : "translate-x-0"
                    }`}
                  />
                </div>
              </div>

              {pinError && (
                <p className="text-xs text-rose-400 font-semibold">{pinError}</p>
              )}
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="py-3 px-5 rounded-2xl border border-white/10 text-white/60 hover:text-white text-xs font-semibold"
              >
                Назад
              </button>
              <button
                type="button"
                onClick={handleFinish}
                className="flex-1 py-4 rounded-2xl font-extrabold text-sm bg-gradient-to-r from-[#00F2FE] via-[#6366F1] to-[#FF4B72] text-black shadow-[0_0_25px_rgba(0,242,254,0.35)] flex items-center justify-center gap-2 hover:opacity-95 active:scale-95 transition cursor-pointer"
              >
                <CheckCircle2 size={18} />
                <span>Запустить FinFlow</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
