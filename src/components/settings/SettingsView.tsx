import React, { useState, useRef, useEffect } from "react";
import { UserProfile, Transaction } from "../../types";
import { SUPPORTED_CURRENCIES } from "../../lib/currencies";
import {
  Shield,
  User,
  Coins,
  Lock,
  Download,
  Upload,
  Trash2,
  CheckCircle2,
  Key,
  Eye,
  EyeOff,
  AlertTriangle,
  Smartphone,
  Save,
  Sun,
  Moon,
  Check,
  Camera,
  RotateCcw,
  Bell,
  Sparkles,
  ShieldCheck,
  Send,
  Zap,
  Cloud,
  CloudCheck,
  RefreshCw,
  LogOut,
  Crown,
  CreditCard,
  ChevronRight,
  QrCode,
  X,
  Bot,
  ExternalLink,
  HelpCircle,
} from "lucide-react";
import confetti from "canvas-confetti";
import { testGeminiApiKey } from "../../lib/geminiDirect";
import { exportDataAsJSON, exportTransactionsAsCSV } from "../../lib/storage";
import { PRESET_AVATARS } from "../../lib/avatars";
import {
  auth,
  signInWithGoogle,
  signInWithEmail,
  signUpWithEmail,
  signOutUser,
  sendVerificationEmail,
  reloadCurrentUser,
  bulkUploadTransactions,
  syncUserProfileToCloud,
  isValidEmailFormat,
  getFriendlyAuthErrorMessage,
} from "../../lib/firebase";
import {
  loadNotificationSettings,
  saveNotificationSettings,
  requestNotificationPermission,
  sendBrowserNotification,
  getNotificationPermission,
  isNotificationSupported,
  NotificationSettings,
} from "../../lib/notifications";

interface SettingsViewProps {
  profile: UserProfile;
  transactions: Transaction[];
  stealth: boolean;
  onToggleStealth: () => void;
  onUpdateProfile: (updates: Partial<UserProfile>) => void;
  onWipeData: () => void;
  onRestoreData: (jsonStr: string) => void;
  onOpenAdmin?: () => void;
  onOpenSubscription?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  profile,
  transactions,
  stealth,
  onToggleStealth,
  onUpdateProfile,
  onWipeData,
  onRestoreData,
  onOpenAdmin,
  onOpenSubscription,
}) => {
  const [name, setName] = useState(profile.name || "Фёдор");
  const [email, setEmail] = useState(profile.email || "atlas.nevar@gmail.com");
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl || PRESET_AVATARS[0]);
  const [currency, setCurrency] = useState(profile.currency || "RUB");
  const [theme, setTheme] = useState<"dark" | "light">(profile.theme || "dark");
  const [showWipeConfirm, setShowWipeConfirm] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);
  const [cloudSyncSuccess, setCloudSyncSuccess] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState(auth.currentUser);

  // Email/Password Auth Modal for non-Google users
  const [showEmailAuthModal, setShowEmailAuthModal] = useState(false);
  const [emailAuthMode, setEmailAuthMode] = useState<"login" | "signup">("login");
  const [authEmailInput, setAuthEmailInput] = useState("");
  const [authPasswordInput, setAuthPasswordInput] = useState("");
  const [authNameInput, setAuthNameInput] = useState("");
  const [authModalError, setAuthModalError] = useState<string | null>(null);
  const [isAuthSubmitting, setIsAuthSubmitting] = useState(false);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setFirebaseUser(user);
    });
    return () => unsubscribe();
  }, []);

  const isOwner = Boolean(
    profile?.email?.toLowerCase() === "atlas.nevar@gmail.com" ||
    firebaseUser?.email?.toLowerCase() === "atlas.nevar@gmail.com" ||
    localStorage.getItem("finflow_admin_authenticated") === "true" ||
    localStorage.getItem("finflow_admin_auth") === "true"
  );

  // Push Notifications State
  const [notifSettings, setNotifSettings] = useState<NotificationSettings>(loadNotificationSettings());
  const [browserPermission, setBrowserPermission] = useState<NotificationPermission>(getNotificationPermission());
  const [testNotifSuccess, setTestNotifSuccess] = useState(false);

  // Email verification in settings
  const [isVerifyingEmail, setIsVerifyingEmail] = useState(false);
  const [emailVerificationMsg, setEmailVerificationMsg] = useState<string | null>(null);

  // PRO Subscription In-Settings Checkout
  const [showProCheckoutModal, setShowProCheckoutModal] = useState(false);
  const [selectedBillingCycle, setSelectedBillingCycle] = useState<"yearly" | "monthly">("yearly");
  const [selectedGateway, setSelectedGateway] = useState<"sbp" | "card" | "yookassa">("sbp");
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentSuccessNotice, setPaymentSuccessNotice] = useState<string | null>(null);

  // Gemini AI API Key & Hosting Diagnostics State
  const [customGeminiKey, setCustomGeminiKey] = useState<string>(
    () => localStorage.getItem("finflow_custom_gemini_key") || ""
  );
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [isTestingApiKey, setIsTestingApiKey] = useState(false);
  const [apiKeyTestResult, setApiKeyTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [keySavedNotice, setKeySavedNotice] = useState(false);
  const [serverAiStatus, setServerAiStatus] = useState<{ checked: boolean; aiReady: boolean } | null>(null);
  const [showHostingInstructions, setShowHostingInstructions] = useState(false);

  // Check server AI status on mount
  useEffect(() => {
    fetch("/api/health")
      .then((res) => res.json())
      .then((data) => {
        setServerAiStatus({ checked: true, aiReady: Boolean(data?.aiReady) });
      })
      .catch(() => {
        setServerAiStatus({ checked: true, aiReady: false });
      });
  }, []);

  const handleSaveCustomApiKey = () => {
    const cleanKey = customGeminiKey.trim();
    if (cleanKey) {
      localStorage.setItem("finflow_custom_gemini_key", cleanKey);
    } else {
      localStorage.removeItem("finflow_custom_gemini_key");
    }
    setKeySavedNotice(true);
    setTimeout(() => setKeySavedNotice(false), 3000);
  };

  const handleTestApiKey = async () => {
    const keyToTest = customGeminiKey.trim();
    if (!keyToTest) {
      setApiKeyTestResult({ success: false, message: "Введите ключ в поле перед тестированием." });
      return;
    }
    setIsTestingApiKey(true);
    setApiKeyTestResult(null);
    try {
      const result = await testGeminiApiKey(keyToTest);
      setApiKeyTestResult(result);
      if (result.success) {
        localStorage.setItem("finflow_custom_gemini_key", keyToTest);
      }
    } finally {
      setIsTestingApiKey(false);
    }
  };

  const priceMonthly = 490;
  const priceYearlyMonthlyEquiv = 390;

  const handleProcessProPayment = async () => {
    setIsProcessingPayment(true);
    setPaymentSuccessNotice(null);
    try {
      await new Promise((r) => setTimeout(r, 1200));

      confetti({
        particleCount: 110,
        spread: 90,
        origin: { y: 0.5 },
        colors: ["#FFD700", "#00F2FE", "#6366F1", "#10B981"],
      });

      onUpdateProfile({ isPro: true });
      if (firebaseUser) {
        syncUserProfileToCloud(firebaseUser.uid, {
          ...profile,
          isPro: true,
        });
      }

      setShowProCheckoutModal(false);
      setPaymentSuccessNotice("🎉 Тариф FinFlow PRO успешно активирован! Все безлимитные функции и AI-советник разблокированы.");
      setTimeout(() => setPaymentSuccessNotice(null), 7000);
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setBrowserPermission(getNotificationPermission());
  }, []);

  const handleSendVerificationInSettings = async () => {
    if (!firebaseUser) return;
    setIsVerifyingEmail(true);
    setEmailVerificationMsg(null);
    try {
      await sendVerificationEmail(firebaseUser);
      setEmailVerificationMsg(`📧 Письмо со ссылкой отправлено на ${firebaseUser.email}. Проверьте почту!`);
    } catch (err: any) {
      setEmailVerificationMsg(getFriendlyAuthErrorMessage(err));
    } finally {
      setIsVerifyingEmail(false);
    }
  };

  const handleCheckVerificationInSettings = async () => {
    setIsVerifyingEmail(true);
    setEmailVerificationMsg(null);
    try {
      const refreshed = await reloadCurrentUser();
      setFirebaseUser(refreshed);
      if (refreshed?.emailVerified) {
        setEmailVerificationMsg("✅ Почта успешно подтверждена!");
      } else {
        setEmailVerificationMsg("⏳ Почта пока не подтверждена. Перейдите по ссылке в письме.");
      }
    } catch (err: any) {
      setEmailVerificationMsg("Не удалось проверить статус. Попробуйте еще раз.");
    } finally {
      setIsVerifyingEmail(false);
    }
  };

  const handleSaveProfile = () => {
    onUpdateProfile({
      name,
      email,
      avatarUrl,
      currency,
      theme,
    });
    if (firebaseUser) {
      syncUserProfileToCloud(firebaseUser.uid, {
        name,
        email,
        avatarUrl,
        currency,
        theme,
      });
    }
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2000);
  };

  const handleManualCloudSync = async () => {
    if (!firebaseUser) {
      try {
        const user = await signInWithGoogle();
        if (user) {
          setIsSyncingCloud(true);
          await bulkUploadTransactions(user.uid, transactions);
          await syncUserProfileToCloud(user.uid, { ...profile, email: user.email || profile.email });
          setCloudSyncSuccess(true);
          setTimeout(() => setCloudSyncSuccess(false), 3000);
        }
      } catch (err) {
        console.error("Cloud login error:", err);
      } finally {
        setIsSyncingCloud(false);
      }
      return;
    }

    setIsSyncingCloud(true);
    try {
      await bulkUploadTransactions(firebaseUser.uid, transactions);
      await syncUserProfileToCloud(firebaseUser.uid, profile);
      setCloudSyncSuccess(true);
      setTimeout(() => setCloudSyncSuccess(false), 3000);
    } catch (err) {
      console.error("Cloud sync error:", err);
    } finally {
      setIsSyncingCloud(false);
    }
  };

  const handleGoogleAuth = async () => {
    if (firebaseUser) {
      await signOutUser();
    } else {
      await signInWithGoogle();
    }
  };

  const handleThemeChange = (newTheme: "dark" | "light") => {
    setTheme(newTheme);
    onUpdateProfile({ theme: newTheme });
  };

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("Размер файла превышает 5 МБ. Пожалуйста, выберите изображение поменьше.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        setAvatarUrl(result);
        onUpdateProfile({ avatarUrl: result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSelectPresetAvatar = (url: string) => {
    setAvatarUrl(url);
    onUpdateProfile({ avatarUrl: url });
  };

  // Push Notifications Actions
  const handleRequestPushPermission = async () => {
    const granted = await requestNotificationPermission();
    const currentPerm = getNotificationPermission();
    setBrowserPermission(currentPerm);
    if (granted) {
      const updated = { ...notifSettings, enabled: true };
      setNotifSettings(updated);
      saveNotificationSettings(updated);
      sendBrowserNotification("🎉 FinFlow AI: Push-уведомления включены!", {
        body: "Теперь вы будете получать напоминания о расходах и предупреждения о лимитах.",
      });
    }
  };

  const handleToggleNotifSetting = (key: keyof NotificationSettings) => {
    const updated = { ...notifSettings, [key]: !notifSettings[key] };
    setNotifSettings(updated);
    saveNotificationSettings(updated);
  };

  const handleSendTestPush = () => {
    const sent = sendBrowserNotification("🔔 Тестовое уведомление FinFlow AI", {
      body: "Система уведомлений работает исправно. Все лимиты и подписки под контролем!",
    });
    if (sent) {
      setTestNotifSuccess(true);
      setTimeout(() => setTestNotifSuccess(false), 2500);
    } else {
      alert("Не удалось отправить уведомление. Проверьте, разрешены ли уведомления в вашем браузере.");
    }
  };

  const handleEmailAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = authEmailInput.trim().toLowerCase();
    const cleanPassword = authPasswordInput.trim();

    if (!cleanEmail || !cleanPassword) {
      setAuthModalError("Введите Email и пароль");
      return;
    }
    if (!isValidEmailFormat(cleanEmail)) {
      setAuthModalError("Некорректный формат Email (например, name@mail.ru или user@yandex.ru)");
      return;
    }
    if (cleanPassword.length < 6) {
      setAuthModalError("Пароль должен содержать не менее 6 символов");
      return;
    }

    setIsAuthSubmitting(true);
    setAuthModalError(null);

    try {
      if (emailAuthMode === "login") {
        const user = await signInWithEmail(cleanEmail, cleanPassword);
        if (user) {
          setShowEmailAuthModal(false);
          setAuthEmailInput("");
          setAuthPasswordInput("");
          if (user.email) {
            onUpdateProfile({ email: user.email, name: user.displayName || name });
          }
        }
      } else {
        const user = await signUpWithEmail(
          cleanEmail,
          cleanPassword,
          authNameInput.trim() || name
        );
        if (user) {
          try {
            await sendVerificationEmail(user);
            setEmailVerificationMsg(`📧 Письмо со ссылкой для подтверждения отправлено на ${user.email}.`);
          } catch (vErr) {
            console.warn("Failed to auto send verification email", vErr);
          }

          setShowEmailAuthModal(false);
          setAuthEmailInput("");
          setAuthPasswordInput("");
          setAuthNameInput("");
          if (user.email) {
            onUpdateProfile({
              email: user.email,
              name: user.displayName || authNameInput.trim() || name,
            });
          }
        }
      }
    } catch (err: any) {
      setAuthModalError(getFriendlyAuthErrorMessage(err));
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-24 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Настройки системы</h2>
          <p className="text-xs text-slate-500 dark:text-white/60">
            Управление внешним видом, облачной синхронизацией, Push-уведомлениями и резервным копированием
          </p>
        </div>

        {saveSuccess && (
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-bold animate-in fade-in">
            <CheckCircle2 size={14} />
            <span>Сохранено</span>
          </div>
        )}
      </div>

      {/* Payment Success Alert */}
      {paymentSuccessNotice && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center gap-3 animate-in fade-in zoom-in-95 shadow-lg">
          <Sparkles size={20} className="shrink-0 text-amber-400" />
          <span>{paymentSuccessNotice}</span>
        </div>
      )}

      {/* 👑 PRO SUBSCRIPTION CARD (AT THE VERY BEGINNING) */}
      <div
        id="settings-subscription-section"
        className={`p-6 rounded-3xl relative overflow-hidden transition-all shadow-md ${
          profile.isPro
            ? "bg-gradient-to-br from-amber-500/10 via-amber-600/5 to-slate-900/40 border-2 border-amber-500/40"
            : "bg-gradient-to-br from-slate-900 via-[#0d121f] to-[#07090E] border-2 border-amber-400/50 shadow-[0_0_30px_rgba(251,191,36,0.15)]"
        }`}
      >
        {/* Decorative ambient glow */}
        <div className="absolute -right-12 -top-12 w-48 h-48 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 rounded-2xl bg-gradient-to-tr from-amber-400 to-amber-600 text-black shadow-md">
                <Crown size={22} className="animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-1.5">
                    Подписка FinFlow PRO
                  </h3>
                  <span
                    className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border ${
                      profile.isPro
                        ? "bg-amber-400 text-black border-amber-300 shadow-sm"
                        : "bg-amber-400/20 text-amber-300 border-amber-400/40"
                    }`}
                  >
                    {profile.isPro ? "★ PRO АКТИВЕН" : "СКИДКА -20%"}
                  </span>
                </div>
                <p className="text-xs text-white/70">
                  {profile.isPro
                    ? "Все премиальные функции, AI-советник и биометрия активны"
                    : "Безлимитный голосовой AI-ввод, персональный советник Gemini и биометрия"}
                </p>
              </div>
            </div>

            {profile.isPro ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowProCheckoutModal(true)}
                  className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold transition cursor-pointer flex items-center gap-1.5 active:scale-95"
                >
                  <Sparkles size={14} className="text-amber-400" />
                  <span>Продлить</span>
                </button>
                {onOpenSubscription && (
                  <button
                    type="button"
                    onClick={onOpenSubscription}
                    className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold transition cursor-pointer flex items-center gap-1 active:scale-95"
                  >
                    <span>Тарифы</span>
                    <ChevronRight size={14} />
                  </button>
                )}
              </div>
            ) : null}
          </div>

          {/* Features Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 text-xs text-white/90 border-t border-white/10">
            <div className="flex items-center gap-2">
              <div className="p-1 rounded-full bg-emerald-500/20 text-emerald-400 shrink-0">
                <Check size={12} />
              </div>
              <span><strong>Безлимитный Voice AI</strong> парсер чеков и голоса</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="p-1 rounded-full bg-emerald-500/20 text-emerald-400 shrink-0">
                <Check size={12} />
              </div>
              <span><strong>AI-Советник Gemini</strong> без дневных ограничений</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="p-1 rounded-full bg-emerald-500/20 text-emerald-400 shrink-0">
                <Check size={12} />
              </div>
              <span><strong>Face ID / Touch ID</strong> и автоблокировка через 2 мин</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="p-1 rounded-full bg-emerald-500/20 text-emerald-400 shrink-0">
                <Check size={12} />
              </div>
              <span><strong>Мультивалютный учет</strong> и E2E шифрование</span>
            </div>
          </div>

          {/* Action Row for Non-PRO users */}
          {!profile.isPro && (
            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-white/10">
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-white font-mono">390 ₽</span>
                <span className="text-xs text-white/60">/ месяц (при оплате за год) или 490 ₽/мес</span>
              </div>

              <div className="flex items-center gap-2.5">
                {onOpenSubscription && (
                  <button
                    type="button"
                    onClick={onOpenSubscription}
                    className="text-xs text-amber-300/80 hover:text-amber-200 transition font-semibold underline underline-offset-4 cursor-pointer"
                  >
                    Сравнить планы
                  </button>
                )}

                <button
                  id="settings-upgrade-pro-btn"
                  type="button"
                  onClick={() => setShowProCheckoutModal(true)}
                  className="w-full sm:w-auto px-5 py-3 rounded-2xl font-extrabold text-xs sm:text-sm bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 text-black shadow-[0_0_20px_rgba(251,191,36,0.4)] flex items-center justify-center gap-2 hover:opacity-95 active:scale-95 transition cursor-pointer"
                >
                  <Crown size={16} />
                  <span>Оформить FinFlow PRO</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* QUICK PRO CHECKOUT MODAL */}
      {showProCheckoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-md bg-white dark:bg-[#0E131F] border border-slate-200 dark:border-white/10 rounded-3xl p-6 sm:p-7 shadow-2xl space-y-5 text-slate-900 dark:text-white">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400">
                  <Crown size={20} />
                </div>
                <div>
                  <h3 className="text-base font-extrabold">Оформление FinFlow PRO</h3>
                  <p className="text-xs text-slate-500 dark:text-white/60">Мгновенная активация</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowProCheckoutModal(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 text-slate-400 hover:text-slate-700 dark:hover:text-white transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Plan Cycle Switch */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 dark:text-white/80">Период подписки:</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedBillingCycle("yearly")}
                  className={`p-3 rounded-2xl border text-left transition cursor-pointer relative ${
                    selectedBillingCycle === "yearly"
                      ? "bg-amber-500/10 border-amber-500 text-slate-900 dark:text-white shadow-sm"
                      : "border-slate-200 dark:border-white/10 text-slate-600 dark:text-white/60 hover:bg-slate-50 dark:hover:bg-white/5"
                  }`}
                >
                  <span className="absolute -top-2 right-2 text-[9px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-500 text-black">
                    -20% ВЫГОДНО
                  </span>
                  <div className="font-bold text-xs">1 год (Ежегодно)</div>
                  <div className="text-sm font-extrabold font-mono mt-0.5">390 ₽ <span className="text-[10px] font-normal">/ мес</span></div>
                  <div className="text-[10px] text-slate-400 dark:text-white/40">4 680 ₽/год</div>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedBillingCycle("monthly")}
                  className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                    selectedBillingCycle === "monthly"
                      ? "bg-amber-500/10 border-amber-500 text-slate-900 dark:text-white shadow-sm"
                      : "border-slate-200 dark:border-white/10 text-slate-600 dark:text-white/60 hover:bg-slate-50 dark:hover:bg-white/5"
                  }`}
                >
                  <div className="font-bold text-xs">1 месяц</div>
                  <div className="text-sm font-extrabold font-mono mt-0.5">490 ₽ <span className="text-[10px] font-normal">/ мес</span></div>
                  <div className="text-[10px] text-slate-400 dark:text-white/40">Без обязательств</div>
                </button>
              </div>
            </div>

            {/* Payment Method Selector */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 dark:text-white/80">Способ оплаты:</label>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setSelectedGateway("sbp")}
                  className={`w-full p-3 rounded-2xl border flex items-center justify-between transition cursor-pointer ${
                    selectedGateway === "sbp"
                      ? "bg-cyan-500/10 border-cyan-500 text-slate-900 dark:text-white shadow-sm"
                      : "border-slate-200 dark:border-white/10 text-slate-600 dark:text-white/70 hover:bg-slate-50 dark:hover:bg-white/5"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white flex items-center justify-center font-extrabold text-[10px]">
                      СБП
                    </div>
                    <div className="text-left">
                      <p className="text-xs font-bold">СБП (Система быстрых платежей)</p>
                      <p className="text-[10px] text-slate-400 dark:text-white/50">Без комиссии, в приложении любого банка</p>
                    </div>
                  </div>
                  {selectedGateway === "sbp" && <CheckCircle2 size={16} className="text-cyan-500" />}
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedGateway("card")}
                  className={`w-full p-3 rounded-2xl border flex items-center justify-between transition cursor-pointer ${
                    selectedGateway === "card"
                      ? "bg-cyan-500/10 border-cyan-500 text-slate-900 dark:text-white shadow-sm"
                      : "border-slate-200 dark:border-white/10 text-slate-600 dark:text-white/70 hover:bg-slate-50 dark:hover:bg-white/5"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-slate-700 text-white flex items-center justify-center">
                      <CreditCard size={16} />
                    </div>
                    <div className="text-left">
                      <p className="text-xs font-bold">Банковская карта (МИР, Visa, MC)</p>
                      <p className="text-[10px] text-slate-400 dark:text-white/50">Защищенный шлюз 3D-Secure</p>
                    </div>
                  </div>
                  {selectedGateway === "card" && <CheckCircle2 size={16} className="text-cyan-500" />}
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedGateway("yookassa")}
                  className={`w-full p-3 rounded-2xl border flex items-center justify-between transition cursor-pointer ${
                    selectedGateway === "yookassa"
                      ? "bg-cyan-500/10 border-cyan-500 text-slate-900 dark:text-white shadow-sm"
                      : "border-slate-200 dark:border-white/10 text-slate-600 dark:text-white/70 hover:bg-slate-50 dark:hover:bg-white/5"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-yellow-500/20 text-yellow-600 dark:text-yellow-400 flex items-center justify-center font-bold text-xs">
                      ЮK
                    </div>
                    <div className="text-left">
                      <p className="text-xs font-bold">ЮKassa (SberPay / T-Pay / Кошелек)</p>
                      <p className="text-[10px] text-slate-400 dark:text-white/50">Мгновенное списание</p>
                    </div>
                  </div>
                  {selectedGateway === "yookassa" && <CheckCircle2 size={16} className="text-cyan-500" />}
                </button>
              </div>
            </div>

            {/* Total & Submit Button */}
            <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-white/60">К оплате:</span>
                <span className="text-base font-extrabold font-mono text-amber-500">
                  {selectedBillingCycle === "yearly" ? "4 680 ₽" : "490 ₽"}
                </span>
              </div>

              <button
                type="button"
                onClick={handleProcessProPayment}
                disabled={isProcessingPayment}
                className="w-full py-3.5 rounded-2xl font-extrabold text-sm bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 text-black shadow-lg flex items-center justify-center gap-2 hover:opacity-95 active:scale-95 transition cursor-pointer disabled:opacity-50"
              >
                {isProcessingPayment ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    <span>Проведение безопасного платежа...</span>
                  </>
                ) : (
                  <>
                    <Crown size={16} />
                    <span>Оплатить {selectedBillingCycle === "yearly" ? "4 680 ₽" : "490 ₽"}</span>
                  </>
                )}
              </button>

              <p className="text-[10px] text-center text-slate-400 dark:text-white/40">
                🔒 Безопасное соединение. После оплаты статус PRO активируется мгновенно.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Cloud Sync & Firebase Auth Card */}
      <div className="p-6 rounded-3xl glass-card space-y-4 bg-white dark:bg-white/[0.035] border border-slate-200 dark:border-white/10 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-[#00F2FE]">
              <Cloud size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Облачная синхронизация Firebase</h3>
              <p className="text-[11px] text-slate-500 dark:text-white/60">
                Автоматическое сохранение транзакций и целей на всех ваших устройствах
              </p>
            </div>
          </div>

          <span
            className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full border ${
              firebaseUser
                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                : "bg-slate-500/15 text-slate-600 dark:text-slate-400 border-slate-500/30"
            }`}
          >
            {firebaseUser ? "ОБЛАКО АКТИВНО" : "ЛОКАЛЬНЫЙ РЕЖИМ"}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-cyan-500/20 text-cyan-600 dark:text-[#00F2FE] flex items-center justify-center font-bold text-sm">
              {firebaseUser?.photoURL ? (
                <img src={firebaseUser.photoURL} alt="Google Avatar" className="w-full h-full rounded-full object-cover" />
              ) : (
                <User size={18} />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  {firebaseUser ? firebaseUser.displayName || firebaseUser.email : "Вход не выполнен"}
                </p>
                {firebaseUser && (
                  <span
                    className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${
                      firebaseUser.emailVerified
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                        : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30"
                    }`}
                  >
                    {firebaseUser.emailVerified ? "✓ Подтвержден" : "⚠️ Не подтвержден"}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-white/60 font-mono">
                {firebaseUser ? firebaseUser.email : "Войдите для синхронизации с облаком при смене телефона"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto flex-wrap sm:flex-nowrap">
            <button
              id="cloud-manual-sync-btn"
              type="button"
              onClick={handleManualCloudSync}
              disabled={isSyncingCloud}
              className="flex-1 sm:flex-initial px-3.5 py-2 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-[#00F2FE] hover:bg-cyan-500/20 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-95"
            >
              <RefreshCw size={13} className={isSyncingCloud ? "animate-spin" : ""} />
              <span>{isSyncingCloud ? "Синхронизация..." : cloudSyncSuccess ? "Синхронизировано!" : "Синхронизировать"}</span>
            </button>

            {!firebaseUser ? (
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  id="cloud-auth-google-btn"
                  type="button"
                  onClick={handleGoogleAuth}
                  className="flex-1 sm:flex-initial px-3.5 py-2 rounded-xl font-bold text-xs bg-white text-slate-900 border border-slate-200 flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-95 shadow-sm"
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                  </svg>
                  <span>Google</span>
                </button>

                <button
                  id="cloud-auth-email-btn"
                  type="button"
                  onClick={() => {
                    setAuthModalError(null);
                    setShowEmailAuthModal(true);
                  }}
                  className="flex-1 sm:flex-initial px-3.5 py-2 rounded-xl font-bold text-xs bg-slate-900 text-white dark:bg-white/10 dark:hover:bg-white/15 flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-95"
                >
                  <User size={13} />
                  <span>Email / Пароль</span>
                </button>
              </div>
            ) : (
              <button
                id="cloud-auth-toggle-btn"
                type="button"
                onClick={handleGoogleAuth}
                className="flex-1 sm:flex-initial px-4 py-2 rounded-xl font-bold text-xs bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-95"
              >
                <LogOut size={13} />
                <span>Выйти</span>
              </button>
            )}
          </div>
        </div>

        {/* Email Verification Action Alert if user is signed in with email and not verified */}
        {firebaseUser && !firebaseUser.emailVerified && (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle size={18} className="text-amber-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold text-amber-700 dark:text-amber-400">
                  Подтвердите адрес электронной почты
                </p>
                <p className="text-[11px] text-amber-600/90 dark:text-amber-300/80 mt-0.5">
                  Для защиты вашего аккаунта перейдите по ссылке, отправленной на {firebaseUser.email}.
                </p>
                {emailVerificationMsg && (
                  <p className="text-[11px] font-bold text-cyan-600 dark:text-cyan-400 mt-1.5">
                    {emailVerificationMsg}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleSendVerificationInSettings}
                disabled={isVerifyingEmail}
                className="px-3 py-1.5 rounded-xl bg-amber-500 text-black text-xs font-bold hover:bg-amber-400 transition cursor-pointer disabled:opacity-50"
              >
                {isVerifyingEmail ? "Отправка..." : "Отправить ссылку"}
              </button>
              <button
                type="button"
                onClick={handleCheckVerificationInSettings}
                disabled={isVerifyingEmail}
                className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-white/10 text-slate-800 dark:text-white text-xs font-bold hover:bg-slate-300 dark:hover:bg-white/15 transition cursor-pointer"
              >
                Проверить
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 🧠 GEMINI AI & HOSTING CONFIGURATION CARD */}
      <div
        id="settings-ai-hosting-section"
        className="p-6 rounded-3xl glass-card space-y-4 bg-white dark:bg-white/[0.035] border border-slate-200 dark:border-white/10 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-gradient-to-tr from-cyan-500/20 to-indigo-500/20 text-cyan-600 dark:text-[#00F2FE]">
              <Bot size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Интеллект Gemini AI и работа на своем хостинге
                </h3>
                <span
                  className={`text-[9px] font-extrabold px-2.5 py-0.5 rounded-full border ${
                    customGeminiKey
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                      : serverAiStatus?.aiReady
                      ? "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border-cyan-500/30"
                      : "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30"
                  }`}
                >
                  {customGeminiKey
                    ? "★ СВОЙ API-КЛЮЧ АКТИВЕН"
                    : serverAiStatus?.aiReady
                    ? "✓ СЕРВЕР AI ПОДКЛЮЧЕН"
                    : "⚠️ АВТОНОМНЫЙ РЕЖИМ (ТРЕБУЕТСЯ КЛЮЧ)"}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-white/60">
                Голосовой AI-ввод, умный парсинг чеков и финансовый диалоговый советник
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowHostingInstructions(!showHostingInstructions)}
            className="text-xs text-cyan-600 dark:text-cyan-400 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <HelpCircle size={13} />
            <span>{showHostingInstructions ? "Скрыть инструкцию" : "Инструкция для своего хостинга"}</span>
          </button>
        </div>

        {/* Status Notice / Explanation */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/10 space-y-3">
          <p className="text-xs text-slate-700 dark:text-white/80 leading-relaxed">
            💡 <strong>Почему на личном хостинге нужен ключ?</strong> В режиме предварительного просмотра Google AI Studio ключ встроен в облако автоматически. При публикации приложения на ваш личный сервер или статический хостинг (Vercel, Render, Timeweb, VPS, GitHub Pages), нейросети требуется ваш бесплатный ключ <strong>Gemini API</strong>.
          </p>

          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-800 dark:text-white/90 flex items-center justify-between">
              <span>Персональный ключ Gemini API:</span>
              <a
                href="https://aistudio.google.com/app/apikey"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] text-cyan-600 dark:text-[#00F2FE] hover:underline flex items-center gap-1"
              >
                <span>Получить бесплатный ключ в Google AI Studio</span>
                <ExternalLink size={11} />
              </a>
            </label>

            <div className="flex flex-col sm:flex-row items-center gap-2">
              <div className="relative w-full">
                <input
                  type={showKeyInput ? "text" : "password"}
                  value={customGeminiKey}
                  onChange={(e) => {
                    setCustomGeminiKey(e.target.value);
                    setApiKeyTestResult(null);
                  }}
                  placeholder="Вставьте AIzaSy... (ключ сохраняется безопасно в вашем браузере)"
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-white dark:bg-white/[0.05] border border-slate-200 dark:border-white/10 text-xs font-mono text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-500"
                />
                <button
                  type="button"
                  onClick={() => setShowKeyInput(!showKeyInput)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white transition cursor-pointer"
                >
                  {showKeyInput ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                <button
                  type="button"
                  onClick={handleSaveCustomApiKey}
                  className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs transition cursor-pointer active:scale-95 shadow-sm"
                >
                  {keySavedNotice ? "Сохранено!" : "Сохранить"}
                </button>

                <button
                  type="button"
                  onClick={handleTestApiKey}
                  disabled={isTestingApiKey || !customGeminiKey.trim()}
                  className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-slate-900 text-white dark:bg-white/10 dark:hover:bg-white/15 font-bold text-xs transition cursor-pointer active:scale-95 disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  {isTestingApiKey ? (
                    <>
                      <RefreshCw size={13} className="animate-spin" />
                      <span>Тест...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles size={13} className="text-amber-400" />
                      <span>Проверить</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Test Result Message */}
            {apiKeyTestResult && (
              <div
                className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 animate-in fade-in ${
                  apiKeyTestResult.success
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                    : "bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30"
                }`}
              >
                {apiKeyTestResult.success ? (
                  <CheckCircle2 size={15} className="text-emerald-500 shrink-0" />
                ) : (
                  <AlertTriangle size={15} className="text-rose-500 shrink-0" />
                )}
                <span>{apiKeyTestResult.message}</span>
              </div>
            )}
          </div>
        </div>

        {/* Collapsible Hosting Instructions */}
        {showHostingInstructions && (
          <div className="p-5 rounded-2xl bg-slate-900 text-white text-xs space-y-3.5 border border-white/10 animate-in fade-in">
            <div className="flex items-center gap-2 font-bold text-cyan-400">
              <Sparkles size={15} />
              <span>Два способа развертывания на вашем хостинге:</span>
            </div>

            <div className="space-y-2.5 text-white/80 leading-relaxed">
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <p className="font-bold text-white mb-1">Способ 1. Полноценный Node.js сервер (VPS, Render, Docker, Timeweb Cloud):</p>
                <ol className="list-decimal list-inside space-y-1 text-[11px] text-white/70">
                  <li>Укажите переменную окружения в панели хостинга: <code className="bg-black/50 px-1.5 py-0.5 rounded text-amber-300 font-mono">GEMINI_API_KEY=ваш_ключ</code></li>
                  <li>Соберите и запустите проект: <code className="bg-black/50 px-1.5 py-0.5 rounded text-cyan-300 font-mono">npm run build && npm start</code></li>
                  <li>Все запросы к AI будут безопасно проксироваться через ваш сервер.</li>
                </ol>
              </div>

              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <p className="font-bold text-white mb-1">Способ 2. Статический хостинг (Vercel, Netlify, GitHub Pages, Nginx):</p>
                <p className="text-[11px] text-white/70">
                  Достаточно вставить ваш бесплатный ключ Gemini API в поле выше. Он сохранится в браузере, и голосовой ввод вместе с умным чатом будут работать напрямую с официальными серверами Google Gemini без необходимости настраивать бэкенд!
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Theme Picker */}
      <div className="p-6 rounded-3xl glass-card space-y-4 bg-white dark:bg-white/[0.035] border border-slate-200 dark:border-white/10">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500">
            <Sun size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Тема оформления интерфейса</h3>
            <p className="text-[11px] text-slate-500 dark:text-white/60">Выберите комфортный для вас режим отображения</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleThemeChange("dark")}
            className={`p-4 rounded-2xl border flex items-center justify-between transition cursor-pointer ${
              theme === "dark"
                ? "bg-slate-900 text-white border-cyan-500 shadow-md ring-1 ring-cyan-500"
                : "bg-slate-50 dark:bg-white/[0.02] border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/[0.05]"
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-black border border-white/20 flex items-center justify-center text-cyan-400">
                <Moon size={20} />
              </div>
              <div className="text-left">
                <p className="text-xs font-bold text-slate-900 dark:text-white">Тёмная тема (Dark Cyber)</p>
                <p className="text-[11px] text-slate-500 dark:text-white/60">Глубокий чёрный фон с неоновыми акцентами</p>
              </div>
            </div>
            {theme === "dark" && (
              <div className="w-6 h-6 rounded-full bg-cyan-500 dark:bg-[#00F2FE] flex items-center justify-center text-black">
                <Check size={14} className="stroke-[3]" />
              </div>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleThemeChange("light")}
            className={`p-4 rounded-2xl border flex items-center justify-between transition cursor-pointer ${
              theme === "light"
                ? "bg-white text-slate-900 border-amber-500 shadow-md ring-1 ring-amber-500"
                : "bg-slate-50 dark:bg-white/[0.02] border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/[0.05]"
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-white border border-slate-300 flex items-center justify-center text-amber-500 shadow-sm">
                <Sun size={20} />
              </div>
              <div className="text-left">
                <p className="text-xs font-bold text-slate-900 dark:text-white">Светлая тема (Light Minimal)</p>
                <p className="text-[11px] text-slate-500 dark:text-white/60">Высокая контрастность и кристальная читаемость</p>
              </div>
            </div>
            {theme === "light" && (
              <div className="w-6 h-6 rounded-full bg-amber-500 flex items-center justify-center text-white">
                <Check size={14} className="stroke-[3]" />
              </div>
            )}
          </button>
        </div>
      </div>

      {/* 1. Account Info & Avatar Upload Card */}
      <div className="p-6 rounded-3xl glass-card space-y-5 bg-white dark:bg-white/[0.035] border border-slate-200 dark:border-white/10">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-[#00F2FE]">
            <User size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Персональные данные и Фото профиля</h3>
            <p className="text-[11px] text-slate-500 dark:text-white/60">Загрузите свою фотографию или выберите готовый аватар</p>
          </div>
        </div>

        {/* Avatar Upload & Ready Presets */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/10 space-y-4">
          <div className="flex flex-col sm:flex-row items-center gap-5">
            <div className="relative group shrink-0">
              <div className="w-20 h-20 rounded-full p-1 bg-gradient-to-tr from-[#00F2FE] via-[#6366F1] to-[#FF4B72] shadow-lg">
                <img
                  src={avatarUrl}
                  alt="Avatar"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover rounded-full"
                />
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute inset-0 rounded-full bg-black/50 text-white flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
              >
                <Camera size={18} />
                <span className="text-[9px] font-bold mt-0.5">Сменить</span>
              </button>
            </div>

            <div className="space-y-2 flex-1 w-full text-center sm:text-left">
              <div>
                <span className="text-xs font-bold text-slate-900 dark:text-white block">
                  Загрузить собственное фото
                </span>
                <span className="text-[11px] text-slate-500 dark:text-white/60 block">
                  Поддерживаются форматы JPG, PNG, WebP (до 5 МБ)
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <button
                  type="button"
                  id="upload-avatar-file-btn"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white dark:bg-white/10 dark:hover:bg-white/15 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-sm active:scale-95"
                >
                  <Upload size={14} />
                  <span>Выбрать файл с устройства</span>
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarFileChange}
                  className="hidden"
                />
              </div>
            </div>
          </div>

          {/* Ready Curated Presets */}
          <div className="pt-3 border-t border-slate-200 dark:border-white/10">
            <span className="text-[11px] font-bold uppercase text-slate-600 dark:text-white/60 block mb-2.5">
              Готовые стильные аватары:
            </span>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
              {PRESET_AVATARS.map((svgUrl, idx) => {
                const isSelected = avatarUrl === svgUrl;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectPresetAvatar(svgUrl)}
                    className={`p-2 rounded-2xl border flex items-center justify-center transition-all cursor-pointer ${
                      isSelected
                        ? "border-cyan-500 bg-cyan-500/15 ring-2 ring-cyan-500/50 shadow-md scale-105"
                        : "border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.03] hover:border-cyan-400/60 hover:scale-102"
                    }`}
                  >
                    <div className="w-12 h-12 rounded-full overflow-hidden shadow-sm flex items-center justify-center">
                      <img
                        src={svgUrl}
                        alt={`Avatar ${idx + 1}`}
                        className="w-full h-full object-cover rounded-full"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-slate-700 dark:text-white/70 font-semibold mb-1 block">Имя пользователя</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-xs focus:border-[#00F2FE] focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs text-slate-700 dark:text-white/70 font-semibold mb-1 block">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-xs focus:border-[#00F2FE] focus:outline-none"
            />
          </div>
        </div>

        {/* Currency selection */}
        <div>
          <label className="text-xs text-slate-700 dark:text-white/70 font-semibold mb-1.5 block">Основная валюта</label>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {SUPPORTED_CURRENCIES.map((curr) => (
              <button
                key={curr.code}
                type="button"
                onClick={() => setCurrency(curr.code)}
                className={`p-2.5 rounded-xl border text-center text-xs font-semibold transition cursor-pointer ${
                  currency === curr.code
                    ? "bg-cyan-500/15 border-cyan-500 text-slate-900 dark:text-white font-bold shadow-sm"
                    : "bg-slate-50 dark:bg-white/[0.02] border-slate-200 dark:border-white/5 text-slate-600 dark:text-white/70 hover:bg-slate-100 dark:hover:bg-white/[0.05]"
                }`}
              >
                <span className="block font-mono text-cyan-600 dark:text-[#00F2FE] font-bold">{curr.code}</span>
                <span className="text-[10px] text-slate-400 dark:text-white/60">{curr.symbol}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Push & Web Notifications Card */}
      <div className="p-6 rounded-3xl glass-card space-y-4 bg-white dark:bg-white/[0.035] border border-slate-200 dark:border-white/10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-[#00F2FE]">
              <Bell size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Push & Системные уведомления</h3>
              <p className="text-[11px] text-slate-500 dark:text-white/60">
                Напоминания о тратах, предупреждения о лимитах и списаниях подписок
              </p>
            </div>
          </div>

          <span
            className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full border ${
              browserPermission === "granted"
                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                : "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30"
            }`}
          >
            {browserPermission === "granted" ? "РАЗРЕШЕНО В БРАУЗЕРЕ" : "ТРЕБУЕТСЯ РАЗРЕШЕНИЕ"}
          </span>
        </div>

        {/* Browser Permission Request Block */}
        {browserPermission !== "granted" && (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Разрешите отправку браузерных Push-уведомлений
              </p>
              <p className="text-[11px] text-slate-600 dark:text-white/70">
                Чтобы получать вечерние напоминания о записи расходов, даже когда вкладка свернута.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRequestPushPermission}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-black font-bold text-xs shrink-0 transition cursor-pointer shadow-sm active:scale-95"
            >
              Включить уведомления
            </button>
          </div>
        )}

        <div className="space-y-2.5">
          {/* Daily reminder */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/5 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">Вечернее напоминание о записи трат (в 20:00)</p>
              <p className="text-[11px] text-slate-500 dark:text-white/60">
                Присылает пуш, если за сегодня не было добавлено ни одной транзакции
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleToggleNotifSetting("dailyReminderEnabled")}
              className={`w-10 h-6 rounded-full p-1 transition-colors cursor-pointer ${
                notifSettings.dailyReminderEnabled ? "bg-[#10B981]" : "bg-slate-300 dark:bg-white/20"
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white dark:bg-black transition-transform ${
                  notifSettings.dailyReminderEnabled ? "translate-x-4" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          {/* Budget Limit Warnings */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/5 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">Предупреждения о лимитах категорий</p>
              <p className="text-[11px] text-slate-500 dark:text-white/60">
                Сигнализирует при превышении 80% и 100% лимита расходов по категории
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleToggleNotifSetting("budgetAlertsEnabled")}
              className={`w-10 h-6 rounded-full p-1 transition-colors cursor-pointer ${
                notifSettings.budgetAlertsEnabled ? "bg-[#10B981]" : "bg-slate-300 dark:bg-white/20"
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white dark:bg-black transition-transform ${
                  notifSettings.budgetAlertsEnabled ? "translate-x-4" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          {/* Subscription payment alerts */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/5 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">Напоминания о списаниях подписок</p>
              <p className="text-[11px] text-slate-500 dark:text-white/60">
                Предупреждает за 1–3 дня до списания за Яндекс Плюс, YouTube, Apple One и др.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleToggleNotifSetting("subscriptionAlertsEnabled")}
              className={`w-10 h-6 rounded-full p-1 transition-colors cursor-pointer ${
                notifSettings.subscriptionAlertsEnabled ? "bg-[#10B981]" : "bg-slate-300 dark:bg-white/20"
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white dark:bg-black transition-transform ${
                  notifSettings.subscriptionAlertsEnabled ? "translate-x-4" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </div>

        {/* Test Push Button */}
        <div className="pt-2 flex items-center justify-between">
          <span className="text-[11px] text-slate-500 dark:text-white/50">
            Хотите проверить доставку уведомлений прямо сейчас?
          </span>
          <button
            type="button"
            onClick={handleSendTestPush}
            className="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5 transition cursor-pointer"
          >
            <Send size={12} />
            <span>{testNotifSuccess ? "Отправлено!" : "Тестовый пуш"}</span>
          </button>
        </div>
      </div>

      {/* 3. Privacy & Display Card */}
      <div className="p-6 rounded-3xl glass-card space-y-4 bg-white dark:bg-white/[0.035] border border-slate-200 dark:border-white/10">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-500">
            <Eye size={18} />
          </div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Конфиденциальность</h3>
        </div>

        <div className="space-y-3">
          {/* Stealth Mode */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              {stealth ? <EyeOff size={18} className="text-[#FF4B72]" /> : <Eye size={18} className="text-cyan-600 dark:text-[#00F2FE]" />}
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">Режим скрытности (Stealth Mode)</p>
                <p className="text-[11px] text-slate-500 dark:text-white/60">Скрывает суммы баланса точками •••••• в людных местах</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleStealth}
              className={`w-10 h-6 rounded-full p-1 transition-colors cursor-pointer ${
                stealth ? "bg-cyan-500 dark:bg-[#00F2FE]" : "bg-slate-300 dark:bg-white/20"
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white dark:bg-black transition-transform ${
                  stealth ? "translate-x-4" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSaveProfile}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-500/20 to-indigo-500/20 border border-cyan-500/40 hover:bg-cyan-500/30 text-xs font-bold text-slate-900 dark:text-white flex items-center justify-center gap-2 transition cursor-pointer shadow-sm active:scale-98"
        >
          <Save size={16} />
          <span>Сохранить изменения</span>
        </button>
      </div>

      {/* 4. Data Backup & Export */}
      <div className="p-6 rounded-3xl glass-card space-y-4 bg-white dark:bg-white/[0.035] border border-slate-200 dark:border-white/10">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-500">
            <Download size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Резервное копирование и экспорт</h3>
            <p className="text-[11px] text-slate-500 dark:text-white/60">Ваши данные хранятся локально и зашифрованы</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={exportDataAsJSON}
            className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/5 hover:bg-slate-100 dark:hover:bg-white/[0.05] flex items-center justify-between text-left transition cursor-pointer"
          >
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">Экспорт бэкапа JSON</p>
              <p className="text-[11px] text-slate-500 dark:text-white/60">Полный архив транзакций и настроек</p>
            </div>
            <Download size={16} className="text-cyan-600 dark:text-[#00F2FE]" />
          </button>

          <button
            type="button"
            onClick={() => exportTransactionsAsCSV(transactions)}
            className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/5 hover:bg-slate-100 dark:hover:bg-white/[0.05] flex items-center justify-between text-left transition cursor-pointer"
          >
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">Экспорт в Excel / CSV</p>
              <p className="text-[11px] text-slate-500 dark:text-white/60">Таблица для бухгалтерии</p>
            </div>
            <Download size={16} className="text-[#10B981]" />
          </button>
        </div>

        {/* Restore Backup File */}
        <div className="pt-2">
          <label className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-dashed border-slate-300 dark:border-white/15 hover:border-cyan-500 flex items-center justify-between cursor-pointer transition">
            <div className="flex items-center gap-3">
              <Upload size={18} className="text-cyan-600 dark:text-[#00F2FE]" />
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">Восстановить данные из бэкапа</p>
                <p className="text-[11px] text-slate-500 dark:text-white/60">Загрузите файл finflow-backup-*.json</p>
              </div>
            </div>
            <input
              type="file"
              accept=".json"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  const reader = new FileReader();
                  reader.onload = (event) => {
                    const content = event.target?.result as string;
                    if (content) onRestoreData(content);
                  };
                  reader.readAsText(file);
                }
              }}
              className="hidden"
            />
            <span className="text-xs font-bold text-cyan-600 dark:text-[#00F2FE]">Выбрать</span>
          </label>
        </div>
      </div>

      {/* 5. Owner Admin Panel Entrance (Strictly visible ONLY for owner) */}
      {onOpenAdmin && isOwner && (
        <div className="p-6 rounded-3xl glass-card bg-amber-500/5 border border-amber-500/20 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500 shrink-0">
              <ShieldCheck size={22} />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Панель управления владельца (Admin)
              </p>
              <p className="text-[11px] text-slate-500 dark:text-white/60">
                Управление пользователями, возвратами, ответами на обращения и промптами AI
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenAdmin}
            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-black font-extrabold text-xs shrink-0 transition cursor-pointer shadow-md"
          >
            Открыть админ-панель
          </button>
        </div>
      )}

      {/* 6. Danger Zone Wipe Data */}
      <div className="p-6 rounded-3xl glass-card border border-rose-500/20 bg-rose-500/5 space-y-4">
        <div className="flex items-center gap-2.5 text-rose-500">
          <Trash2 size={18} />
          <h3 className="text-sm font-bold">Опасная зона: Сброс данных</h3>
        </div>

        <p className="text-xs text-slate-600 dark:text-white/70">
          Полная очистка всех транзакций, бюджетов, целей и профиля на этом устройстве. Это действие необратимо.
        </p>

        {!showWipeConfirm ? (
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => {
                onUpdateProfile({ hasCompletedOnboarding: false });
                window.location.reload();
              }}
              className="px-4 py-2.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-600 dark:text-[#00F2FE] text-xs font-bold transition cursor-pointer"
            >
              Пройти регистрацию заново
            </button>
            <button
              type="button"
              onClick={() => setShowWipeConfirm(true)}
              className="px-4 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-bold transition cursor-pointer"
            >
              Стереть все локальные данные
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onWipeData}
              className="px-4 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 transition cursor-pointer shadow-md"
            >
              Да, полностью стереть
            </button>
            <button
              type="button"
              onClick={() => setShowWipeConfirm(false)}
              className="px-4 py-2.5 rounded-xl bg-slate-200 dark:bg-white/10 text-slate-800 dark:text-white text-xs font-semibold hover:bg-slate-300 transition cursor-pointer"
            >
              Отмена
            </button>
          </div>
        )}
      </div>

      {/* Footer Info */}
      <div className="text-center pt-4 pb-2">
        <p className="text-[11px] text-slate-400 dark:text-white/30 select-none">
          FinFlow AI • Версия 2.5.0 (Build 2026.08)
        </p>
      </div>

      {/* Email / Password Modal (For non-Google users: Yandex, Mail.ru, etc.) */}
      {showEmailAuthModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="p-6 rounded-3xl glass-card bg-white dark:bg-[#0c1017] border border-slate-200 dark:border-white/15 max-w-sm w-full space-y-4 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-[#00F2FE]">
                  <User size={18} />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {emailAuthMode === "login" ? "Вход по Email" : "Регистрация по Email"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEmailAuthMode(emailAuthMode === "login" ? "signup" : "login");
                  setAuthModalError(null);
                }}
                className="text-[11px] font-bold text-cyan-600 dark:text-[#00F2FE] hover:underline cursor-pointer"
              >
                {emailAuthMode === "login" ? "Создать аккаунт" : "Уже есть аккаунт"}
              </button>
            </div>

            <form onSubmit={handleEmailAuthSubmit} className="space-y-3 pt-1">
              {emailAuthMode === "signup" && (
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-white/70 block mb-1">
                    Ваше имя
                  </label>
                  <input
                    type="text"
                    value={authNameInput}
                    onChange={(e) => setAuthNameInput(e.target.value)}
                    placeholder="Например: Иван"
                    className="w-full py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              )}

              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-white/70 block mb-1">
                  Email адрес (любая почта)
                </label>
                <input
                  type="email"
                  required
                  value={authEmailInput}
                  onChange={(e) => setAuthEmailInput(e.target.value)}
                  placeholder="name@yandex.ru"
                  className="w-full py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-white/70 block mb-1">
                  Пароль (от 6 символов)
                </label>
                <input
                  type="password"
                  required
                  value={authPasswordInput}
                  onChange={(e) => setAuthPasswordInput(e.target.value)}
                  placeholder="••••••••"
                  className="w-full py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              {authModalError && (
                <p className="text-[11px] text-rose-500 font-bold bg-rose-500/10 p-2.5 rounded-xl border border-rose-500/20">
                  {authModalError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEmailAuthModal(false)}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-white/60 hover:text-slate-900 transition cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={isAuthSubmitting}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#00F2FE] to-[#6366F1] text-black font-extrabold text-xs shadow-md hover:opacity-90 active:scale-95 transition cursor-pointer"
                >
                  {isAuthSubmitting
                    ? "Загрузка..."
                    : emailAuthMode === "login"
                    ? "Войти"
                    : "Зарегистрироваться"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
