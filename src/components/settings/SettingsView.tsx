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
} from "lucide-react";
import { exportDataAsJSON, exportTransactionsAsCSV } from "../../lib/storage";
import { PRESET_AVATARS } from "../../lib/avatars";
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
}) => {
  const [name, setName] = useState(profile.name || "Фёдор");
  const [email, setEmail] = useState(profile.email || "atlas.nevar@gmail.com");
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl || PRESET_AVATARS[0]);
  const [currency, setCurrency] = useState(profile.currency || "RUB");
  const [theme, setTheme] = useState<"dark" | "light">(profile.theme || "dark");
  const [biometrics, setBiometrics] = useState(profile.biometricsEnabled);
  const [autoLockMinutes, setAutoLockMinutes] = useState(profile.autoLockMinutes || 2);
  const [newPin, setNewPin] = useState("");
  const [showPinModal, setShowPinModal] = useState(false);
  const [showWipeConfirm, setShowWipeConfirm] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Push Notifications State
  const [notifSettings, setNotifSettings] = useState<NotificationSettings>(loadNotificationSettings());
  const [browserPermission, setBrowserPermission] = useState<NotificationPermission>(getNotificationPermission());
  const [testNotifSuccess, setTestNotifSuccess] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setBrowserPermission(getNotificationPermission());
  }, []);

  const handleSaveProfile = () => {
    onUpdateProfile({
      name,
      email,
      avatarUrl,
      currency,
      theme,
      biometricsEnabled: biometrics,
      autoLockMinutes,
    });
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2000);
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

  const handleSaveNewPin = () => {
    if (newPin.length === 4) {
      onUpdateProfile({ pinHash: newPin });
      setShowPinModal(false);
      setNewPin("");
      alert("PIN-код успешно обновлен!");
    } else {
      alert("PIN-код должен состоять ровно из 4 цифр");
    }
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

  return (
    <div className="space-y-6 pb-24 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Настройки системы</h2>
          <p className="text-xs text-slate-500 dark:text-white/60">
            Управление внешним видом, безопасностью, Push-уведомлениями и резервным копированием
          </p>
        </div>

        {saveSuccess && (
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-bold animate-in fade-in">
            <CheckCircle2 size={14} />
            <span>Сохранено</span>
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

      {/* 3. Security & Biometrics Card */}
      <div className="p-6 rounded-3xl glass-card space-y-4 bg-white dark:bg-white/[0.035] border border-slate-200 dark:border-white/10">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
            <Shield size={18} />
          </div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Безопасность и вход</h3>
        </div>

        <div className="space-y-3">
          {/* Biometrics Switch */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Smartphone size={18} className="text-cyan-600 dark:text-[#00F2FE]" />
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">Face ID / Touch ID (WebAuthn)</p>
                <p className="text-[11px] text-slate-500 dark:text-white/60">Мгновенный вход по биометрии устройства</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setBiometrics(!biometrics)}
              className={`w-10 h-6 rounded-full p-1 transition-colors cursor-pointer ${
                biometrics ? "bg-[#10B981]" : "bg-slate-300 dark:bg-white/20"
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white dark:bg-black transition-transform ${
                  biometrics ? "translate-x-4" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          {/* Change PIN Button */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Key size={18} className="text-amber-500" />
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">4-значный PIN-код</p>
                <p className="text-[11px] text-slate-500 dark:text-white/60">Защитный код для разблокировки приложения</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowPinModal(true)}
              className="px-3.5 py-1.5 rounded-xl bg-slate-200 dark:bg-white/10 hover:bg-slate-300 dark:hover:bg-white/15 text-xs font-semibold text-slate-900 dark:text-white transition cursor-pointer"
            >
              Сменить PIN
            </button>
          </div>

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

          {/* Auto-lock timer */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/5 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">Таймаут автоблокировки</p>
              <p className="text-[11px] text-slate-500 dark:text-white/60">Блокировать при неактивности</p>
            </div>
            <select
              value={autoLockMinutes}
              onChange={(e) => setAutoLockMinutes(Number(e.target.value))}
              className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/[0.06] border border-slate-300 dark:border-white/10 text-xs font-mono text-slate-900 dark:text-white focus:outline-none cursor-pointer"
            >
              <option value={1} className="bg-white dark:bg-[#07090E] text-slate-900 dark:text-white">1 минута</option>
              <option value={2} className="bg-white dark:bg-[#07090E] text-slate-900 dark:text-white">2 минуты</option>
              <option value={5} className="bg-white dark:bg-[#07090E] text-slate-900 dark:text-white">5 минут</option>
              <option value={15} className="bg-white dark:bg-[#07090E] text-slate-900 dark:text-white">15 минут</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSaveProfile}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-500/20 to-indigo-500/20 border border-cyan-500/40 hover:bg-cyan-500/30 text-xs font-bold text-slate-900 dark:text-white flex items-center justify-center gap-2 transition cursor-pointer shadow-sm active:scale-98"
        >
          <Save size={16} />
          <span>Сохранить настройки профиля</span>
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

      {/* 5. Owner Admin Panel Entrance */}
      {onOpenAdmin && (profile?.email?.toLowerCase() === "atlas.nevar@gmail.com" || localStorage.getItem("finflow_admin_authenticated") === "true") && (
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
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-black font-extrabold text-xs shrink-0 transition cursor-pointer shadow-sm"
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

      {/* PIN Change Modal */}
      {showPinModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="p-6 rounded-3xl glass-card bg-white dark:bg-[#0c1017] border border-slate-200 dark:border-white/15 max-w-sm w-full space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Установка нового PIN-кода</h3>
            <p className="text-xs text-slate-500 dark:text-white/60">Введите 4 цифры для защиты входа:</p>
            <input
              type="password"
              maxLength={4}
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
              placeholder="••••"
              className="w-full py-3 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-center text-2xl tracking-widest font-mono text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowPinModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-white/60 hover:text-slate-900 transition"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={handleSaveNewPin}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 text-white text-xs font-bold shadow-md transition"
              >
                Сохранить PIN
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
