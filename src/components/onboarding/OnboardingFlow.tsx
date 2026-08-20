import React, { useState, useEffect } from "react";
import { UserProfile, SavingsGoal } from "../../types";
import { SUPPORTED_CURRENCIES } from "../../lib/currencies";
import { PRESET_AVATARS } from "../../lib/avatars";
import {
  signInWithGoogle,
  signInWithEmail,
  signUpWithEmail,
  sendVerificationEmail,
  reloadCurrentUser,
  isValidEmailFormat,
  getFriendlyAuthErrorMessage,
  auth,
} from "../../lib/firebase";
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
  Cloud,
  KeyRound,
  AlertCircle,
  RefreshCw,
  Send,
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
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isEmailAuthLoading, setIsEmailAuthLoading] = useState(false);
  const [authMode, setAuthMode] = useState<"quick" | "email">("quick");
  const [isLoginMode, setIsLoginMode] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Email Verification Screen state
  const [showEmailVerificationScreen, setShowEmailVerificationScreen] = useState(false);
  const [isCheckingVerification, setIsCheckingVerification] = useState(false);
  const [isResendingEmail, setIsResendingEmail] = useState(false);
  const [verificationFeedback, setVerificationFeedback] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Step 1: User Profile & Credentials
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [selectedAvatar, setSelectedAvatar] = useState(PRESET_AVATARS[0]);

  // Step 2: Currency & Initial Balance
  const [selectedCurrency, setSelectedCurrency] = useState("RUB");
  const [initialBalance, setInitialBalance] = useState<number>(50000);

  // Step 3: Savings Goal
  const [goalTitle, setGoalTitle] = useState("Финансовая подушка безопасности");
  const [goalAmount, setGoalAmount] = useState(300000);

  useEffect(() => {
    let timer: any;
    if (resendCooldown > 0) {
      timer = setTimeout(() => setResendCooldown((prev) => prev - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true);
    setAuthError(null);
    try {
      const user = await signInWithGoogle();
      if (user) {
        setName(user.displayName || "Пользователь");
        setEmail(user.email || "");
        if (user.photoURL) {
          setSelectedAvatar(user.photoURL);
        }
        setStep(2);
      }
    } catch (error: any) {
      console.warn("Google Sign-In cancelled or failed", error);
      setAuthError("Не удалось войти через Google. Попробуйте еще раз или используйте Email.");
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleEmailAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();

    if (!cleanEmail || !cleanPassword) {
      setAuthError("Заполните Email и пароль");
      return;
    }
    if (!isValidEmailFormat(cleanEmail)) {
      setAuthError("Некорректный формат Email (например, name@mail.ru или user@yandex.ru)");
      return;
    }
    if (cleanPassword.length < 6) {
      setAuthError("Пароль должен содержать не менее 6 символов");
      return;
    }

    setIsEmailAuthLoading(true);
    setAuthError(null);

    try {
      if (isLoginMode) {
        const user = await signInWithEmail(cleanEmail, cleanPassword);
        if (user) {
          setName(user.displayName || cleanEmail.split("@")[0]);
          setEmail(user.email || cleanEmail);
          setStep(2);
        }
      } else {
        const user = await signUpWithEmail(cleanEmail, cleanPassword, name.trim() || "Пользователь");
        if (user) {
          setName(user.displayName || name.trim() || "Пользователь");
          setEmail(user.email || cleanEmail);

          // Trigger email verification automatically
          try {
            await sendVerificationEmail(user);
          } catch (vErr) {
            console.warn("Auto verification email issue:", vErr);
          }

          setShowEmailVerificationScreen(true);
        }
      }
    } catch (err: any) {
      setAuthError(getFriendlyAuthErrorMessage(err));
    } finally {
      setIsEmailAuthLoading(false);
    }
  };

  const handleCheckEmailVerification = async () => {
    setIsCheckingVerification(true);
    setVerificationFeedback(null);
    try {
      const user = await reloadCurrentUser();
      if (user?.emailVerified) {
        triggerConfetti();
        setVerificationFeedback("✅ Email успешно подтвержден! Переходим к настройке капитала.");
        setTimeout(() => {
          setShowEmailVerificationScreen(false);
          setStep(2);
        }, 1200);
      } else {
        setVerificationFeedback("⏳ Почта пока не подтверждена. Перейдите по ссылке в письме и нажмите проверить снова.");
      }
    } catch (err: any) {
      setVerificationFeedback("Ошибка при проверке статуса. Попробуйте еще раз.");
    } finally {
      setIsCheckingVerification(false);
    }
  };

  const handleResendVerificationEmail = async () => {
    if (resendCooldown > 0 || !auth.currentUser) return;
    setIsResendingEmail(true);
    setVerificationFeedback(null);
    try {
      await sendVerificationEmail(auth.currentUser);
      setResendCooldown(60);
      setVerificationFeedback(`📧 Новая ссылка отправлена на ${email}. Проверьте папку «Входящие» или «Спам».`);
    } catch (err: any) {
      setVerificationFeedback(getFriendlyAuthErrorMessage(err));
    } finally {
      setIsResendingEmail(false);
    }
  };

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
        pinHash: "",
        biometricsEnabled: false,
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
            {[1, 2, 3].map((i) => (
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
          <span className="text-xs text-white/50 font-mono font-bold">Шаг {step} из 3</span>
        </div>

        {/* STEP 1: Registration / Profile OR Email Verification */}
        {step === 1 && showEmailVerificationScreen && (
          <div className="space-y-4 animate-in fade-in zoom-in-95">
            <div className="w-12 h-12 rounded-2xl bg-[#00F2FE]/10 border border-[#00F2FE]/30 flex items-center justify-center text-[#00F2FE] shadow-[0_0_20px_rgba(0,242,254,0.2)]">
              <Mail size={24} />
            </div>

            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#00F2FE]/10 border border-[#00F2FE]/20 text-[#00F2FE] text-[11px] font-bold mb-2">
                <Shield size={12} />
                <span>Подтверждение владения почтой</span>
              </div>
              <h2 className="text-2xl font-extrabold text-white">Проверьте вашу почту</h2>
              <p className="text-xs text-white/60 mt-1">
                Мы отправили письмо с ссылкой активации на адрес:
              </p>
              <div className="mt-2 p-2.5 rounded-xl bg-white/[0.05] border border-white/10 font-mono text-xs font-bold text-[#00F2FE] flex items-center gap-2">
                <Mail size={14} className="shrink-0" />
                <span className="truncate">{email}</span>
              </div>
            </div>

            {verificationFeedback && (
              <div className={`p-3 rounded-xl border text-xs font-semibold flex items-start gap-2 ${
                verificationFeedback.startsWith("✅")
                  ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-400"
                  : "bg-amber-500/15 border-amber-500/30 text-amber-300"
              }`}>
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>{verificationFeedback}</span>
              </div>
            )}

            <div className="space-y-2.5 pt-2">
              {/* Main Check Button */}
              <button
                type="button"
                onClick={handleCheckEmailVerification}
                disabled={isCheckingVerification}
                className="w-full py-3.5 rounded-2xl font-bold text-sm bg-gradient-to-r from-[#00F2FE] to-[#6366F1] text-black flex items-center justify-center gap-2 hover:opacity-95 active:scale-95 transition cursor-pointer shadow-lg"
              >
                {isCheckingVerification ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    <span>Проверяем статус в облаке...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={16} />
                    <span>Я подтвердил почту (Проверить)</span>
                  </>
                )}
              </button>

              {/* Resend Link Button */}
              <button
                type="button"
                onClick={handleResendVerificationEmail}
                disabled={isResendingEmail || resendCooldown > 0}
                className="w-full py-2.5 rounded-2xl font-semibold text-xs bg-white/[0.06] border border-white/10 text-white/80 hover:text-white hover:bg-white/10 transition cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Send size={14} />
                <span>
                  {resendCooldown > 0
                    ? `Отправить повторно (${resendCooldown}с)`
                    : isResendingEmail
                    ? "Отправка..."
                    : "Отправить ссылку повторно"}
                </span>
              </button>

              <div className="flex items-center justify-between pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setShowEmailVerificationScreen(false);
                    setAuthError(null);
                  }}
                  className="text-xs text-white/50 hover:text-white transition cursor-pointer"
                >
                  Изменить Email
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowEmailVerificationScreen(false);
                    setStep(2);
                  }}
                  className="text-xs text-[#00F2FE] hover:underline font-semibold cursor-pointer"
                >
                  Продолжить настройку →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 1: Registration / Profile Form */}
        {step === 1 && !showEmailVerificationScreen && (
          <div>
            <div className="w-12 h-12 rounded-2xl bg-[#00F2FE]/10 border border-[#00F2FE]/30 flex items-center justify-center text-[#00F2FE] mb-4">
              <User size={24} />
            </div>
            <h2 className="text-2xl font-extrabold text-white">Регистрация в FinFlow</h2>
            <p className="text-xs text-white/50 mt-1 mb-5">
              Создайте защищенный профиль с облачной синхронизацией
            </p>

            {authError && (
              <div className="p-3 mb-4 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center gap-2 text-xs text-rose-400">
                <AlertCircle size={16} className="shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            {authMode === "quick" ? (
              <div className="space-y-4 mb-6">
                {/* 1. One-Click Google Login */}
                <button
                  id="onboarding-google-signin-btn"
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isGoogleLoading}
                  className="w-full py-3.5 px-4 rounded-2xl font-bold text-xs bg-white text-slate-900 flex items-center justify-center gap-2.5 hover:bg-slate-100 active:scale-95 transition cursor-pointer shadow-md border border-slate-200"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span>{isGoogleLoading ? "Подключение..." : "Войти через Google (в 1 клик)"}</span>
                </button>

                {/* 2. Email / Password Login for Yandex, Mail.ru, etc. */}
                <button
                  type="button"
                  onClick={() => setAuthMode("email")}
                  className="w-full py-3 px-4 rounded-2xl font-bold text-xs bg-white/[0.06] border border-white/15 text-white flex items-center justify-center gap-2 hover:bg-white/[0.1] active:scale-95 transition cursor-pointer"
                >
                  <Mail size={16} className="text-[#00F2FE]" />
                  <span>Регистрация по Email и паролю (любая почта)</span>
                </button>

                <div className="flex items-center gap-3 my-3">
                  <div className="flex-1 h-[1px] bg-white/10" />
                  <span className="text-[10px] text-white/40 uppercase font-bold">или без регистрации</span>
                  <div className="flex-1 h-[1px] bg-white/10" />
                </div>

                {/* 3. Fast offline start */}
                <form onSubmit={handleStep1Next} className="space-y-4">
                  <div>
                    <label className="text-xs text-white/70 font-semibold mb-1.5 block">
                      Ваше имя (для локального профиля)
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
                    <label className="text-xs text-white/70 font-semibold mb-1 block">
                      Выберите аватар профиля
                    </label>
                    <div className="flex items-center gap-3 overflow-x-auto py-3 px-1.5">
                      {PRESET_AVATARS.map((avatar, idx) => {
                        const isSelected = selectedAvatar === avatar;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setSelectedAvatar(avatar)}
                            className={`relative w-12 h-12 rounded-full overflow-hidden shrink-0 transition-all cursor-pointer ${
                              isSelected
                                ? "ring-2 ring-[#00F2FE] ring-offset-2 ring-offset-[#0c1017] scale-105 shadow-[0_0_15px_rgba(0,242,254,0.4)]"
                                : "border border-white/20 opacity-60 hover:opacity-100 hover:scale-102"
                            }`}
                          >
                            <img src={avatar} alt="Avatar" className="w-full h-full object-cover rounded-full" />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 rounded-2xl font-bold text-sm bg-gradient-to-r from-[#00F2FE] to-[#6366F1] text-black flex items-center justify-center gap-2 hover:opacity-95 active:scale-95 transition cursor-pointer shadow-lg mt-2"
                  >
                    <span>Начать без облака (офлайн)</span>
                    <ArrowRight size={16} />
                  </button>
                </form>
              </div>
            ) : (
              /* Email + Password Form (Works with Yandex, Mail.ru, Outlook, Proton, etc.) */
              <form onSubmit={handleEmailAuthSubmit} className="space-y-4 mb-6">
                <div className="flex items-center justify-between pb-2 border-b border-white/10">
                  <span className="text-xs font-bold text-white">
                    {isLoginMode ? "Вход по почте" : "Создание аккаунта"}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsLoginMode(!isLoginMode);
                      setAuthError(null);
                    }}
                    className="text-xs text-[#00F2FE] font-bold hover:underline cursor-pointer"
                  >
                    {isLoginMode ? "Создать новый аккаунт" : "Уже есть аккаунт? Войти"}
                  </button>
                </div>

                {!isLoginMode && (
                  <div>
                    <label className="text-xs text-white/70 font-semibold mb-1 block">Ваше имя</label>
                    <div className="relative">
                      <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Например: Иван"
                        className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10 text-white text-sm focus:border-[#00F2FE] focus:outline-none transition"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="text-xs text-white/70 font-semibold mb-1 block">
                    Email адрес (любой: Yandex, Mail.ru, Outlook и др.)
                  </label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@yandex.ru"
                      className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10 text-white text-sm focus:border-[#00F2FE] focus:outline-none transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs text-white/70 font-semibold mb-1 block">Пароль (от 6 символов)</label>
                  <div className="relative">
                    <KeyRound size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10 text-white text-sm focus:border-[#00F2FE] focus:outline-none transition"
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setAuthMode("quick")}
                    className="px-4 py-3 rounded-2xl bg-white/10 text-white/70 hover:text-white text-xs font-bold transition cursor-pointer"
                  >
                    Назад
                  </button>
                  <button
                    type="submit"
                    disabled={isEmailAuthLoading}
                    className="flex-1 py-3 rounded-2xl font-bold text-sm bg-gradient-to-r from-[#00F2FE] to-[#6366F1] text-black flex items-center justify-center gap-2 hover:opacity-95 active:scale-95 transition cursor-pointer shadow-lg"
                  >
                    <span>{isEmailAuthLoading ? "Проверка..." : isLoginMode ? "Войти в облако" : "Зарегистрироваться"}</span>
                    <ArrowRight size={16} />
                  </button>
                </div>
              </form>
            )}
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
                className="py-3 px-5 rounded-2xl border border-white/10 text-white/60 hover:text-white text-xs font-semibold cursor-pointer"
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
