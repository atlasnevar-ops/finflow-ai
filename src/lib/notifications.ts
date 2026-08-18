import { Transaction, Subscription, SavingsGoal, Category } from "../types";
import { formatMoney } from "./currencies";
import { loadCategories } from "./categories";

export interface AppNotification {
  id: string;
  title: string;
  desc: string;
  time: string;
  read: boolean;
  type: "subscription" | "budget" | "goal" | "ai" | "security";
}

export interface NotificationSettings {
  enabled: boolean;
  dailyReminderEnabled: boolean;
  reminderHour: number;
  budgetAlertsEnabled: boolean;
  subscriptionAlertsEnabled: boolean;
}

const STORAGE_KEY = "finflow_notification_settings_v1";

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  enabled: false,
  dailyReminderEnabled: true,
  reminderHour: 20,
  budgetAlertsEnabled: true,
  subscriptionAlertsEnabled: true,
};

export const loadNotificationSettings = (): NotificationSettings => {
  if (typeof window === "undefined") return { ...DEFAULT_NOTIFICATION_SETTINGS };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_NOTIFICATION_SETTINGS };
    return { ...DEFAULT_NOTIFICATION_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_NOTIFICATION_SETTINGS };
  }
};

export const saveNotificationSettings = (settings: NotificationSettings) => {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch (e) {
    console.error("Failed to save notification settings:", e);
  }
};

export const isNotificationSupported = (): boolean => {
  return typeof window !== "undefined" && "Notification" in window;
};

export const getNotificationPermission = (): NotificationPermission => {
  if (!isNotificationSupported()) return "denied";
  return Notification.permission;
};

export const requestNotificationPermission = async (): Promise<boolean> => {
  if (!isNotificationSupported()) {
    console.warn("Notifications are not supported in this browser.");
    return false;
  }
  try {
    const perm = await Notification.requestPermission();
    return perm === "granted";
  } catch (err) {
    console.error("Notification permission error:", err);
    return false;
  }
};

export const sendBrowserNotification = (
  title: string,
  options?: { body?: string; icon?: string; tag?: string }
): boolean => {
  if (!isNotificationSupported() || Notification.permission !== "granted") {
    return false;
  }

  try {
    new Notification(title, {
      body: options?.body || "FinFlow AI уведомление",
      icon: options?.icon || "/favicon.ico",
      tag: options?.tag || "finflow-general",
    });
    return true;
  } catch (e) {
    console.error("Failed to trigger browser notification:", e);
    return false;
  }
};

// Generate live dynamic notifications for subscriptions, budget limits, and goals
export const generateLiveNotifications = (
  transactions: Transaction[],
  subscriptions: Subscription[],
  goals: SavingsGoal[],
  currency: string = "RUB"
): AppNotification[] => {
  const list: AppNotification[] = [];
  const now = new Date();

  // 1. Subscription billing alerts
  subscriptions.filter((s) => s.active).forEach((sub) => {
    if (!sub.nextBillingDate) return;
    const billDate = new Date(sub.nextBillingDate);
    const diffTime = billDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      list.push({
        id: `sub-due-${sub.id}`,
        title: `💳 Списание сегодня: ${sub.name}`,
        desc: `Сегодня запланировано списание ${formatMoney(sub.amount, currency, false)}. Убедитесь, что на счете достаточно средств.`,
        time: "Сегодня",
        read: false,
        type: "subscription",
      });
    } else if (diffDays > 0 && diffDays <= 3) {
      const daysText = diffDays === 1 ? "завтра" : `через ${diffDays} дн.`;
      list.push({
        id: `sub-soon-${sub.id}`,
        title: `⏰ Скоро списание: ${sub.name}`,
        desc: `Списание ${formatMoney(sub.amount, currency, false)} произойдет ${daysText} (${sub.nextBillingDate}).`,
        time: `${daysText}`,
        read: false,
        type: "subscription",
      });
    }
  });

  // 2. Category budget limit alerts
  const categories = loadCategories();
  const currentMonthTransactions = transactions.filter((t) => {
    if (t.type !== "expense") return false;
    const d = new Date(t.date);
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  });

  const catSpendingMap: { [cat: string]: number } = {};
  currentMonthTransactions.forEach((t) => {
    catSpendingMap[t.category] = (catSpendingMap[t.category] || 0) + t.amount;
  });

  categories.forEach((cat) => {
    if (cat.budgetLimit && cat.budgetLimit > 0) {
      const spent = catSpendingMap[cat.name] || 0;
      const percent = Math.round((spent / cat.budgetLimit) * 100);

      if (percent >= 100) {
        list.push({
          id: `budget-over-${cat.id}`,
          title: `🚨 Превышен лимит: ${cat.name}`,
          desc: `Потрачено ${formatMoney(spent, currency, false)} из ${formatMoney(cat.budgetLimit, currency, false)} (${percent}%).`,
          time: "В этом месяце",
          read: false,
          type: "budget",
        });
      } else if (percent >= 80) {
        list.push({
          id: `budget-warn-${cat.id}`,
          title: `⚠️ Внимание: 80% лимита по «${cat.name}»`,
          desc: `Потрачено ${formatMoney(spent, currency, false)} из ${formatMoney(cat.budgetLimit, currency, false)} (${percent}%).`,
          time: "В этом месяце",
          read: false,
          type: "budget",
        });
      }
    }
  });

  // 3. Goal achievements
  goals.forEach((g) => {
    if (g.currentAmount >= g.targetAmount && g.targetAmount > 0) {
      list.push({
        id: `goal-done-${g.id}`,
        title: `🎯 Цель достигнута: ${g.title}`,
        desc: `Вы накопили ${formatMoney(g.currentAmount, currency, false)} из ${formatMoney(g.targetAmount, currency, false)}! Отличная работа!`,
        time: "Поздравляем!",
        read: false,
        type: "goal",
      });
    }
  });

  // 4. Default AI tip if no critical alerts
  if (list.length === 0) {
    list.push({
      id: "ai-audit-1",
      title: "✨ AI Анализ: Все лимиты в норме",
      desc: "Ваши финансовые показатели стабильны. Регулярные списания под контролем.",
      time: "Только что",
      read: true,
      type: "ai",
    });
  }

  return list;
};

// Check if user has entered any transactions today and trigger notification if needed
export const checkDailyTransactionsReminder = (transactions: any[]): boolean => {
  const todayStr = new Date().toISOString().split("T")[0];
  const todayTxCount = (transactions || []).filter((t) => t.date === todayStr).length;

  if (todayTxCount === 0) {
    const settings = loadNotificationSettings();
    if (settings.enabled && settings.dailyReminderEnabled) {
      sendBrowserNotification("📊 FinFlow AI: Напоминание о расходах", {
        body: "Вы сегодня еще не записали свои траты. Запишите голосом или вручную за пару секунд!",
        tag: `finflow-daily-${todayStr}`,
      });
      return true;
    }
  }
  return false;
};
