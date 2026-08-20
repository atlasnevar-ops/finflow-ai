import { Transaction, UserProfile, SavingsGoal, Subscription, BudgetLimit, ChatMessage } from "../types";
import { DEFAULT_CATEGORIES } from "./categories";

const STORAGE_KEYS = {
  TRANSACTIONS: "finflow_transactions_v1",
  PROFILE: "finflow_profile_v1",
  GOALS: "finflow_goals_v1",
  SUBSCRIPTIONS: "finflow_subscriptions_v1",
  BUDGETS: "finflow_budgets_v1",
  STEALTH: "finflow_stealth_v1",
  CHAT_HISTORY: "finflow_ai_chat_history_v1",
};

// Clean initial state for real production users (empty by default)
export const INITIAL_TRANSACTIONS: Transaction[] = [];

export const INITIAL_SAVINGS_GOALS: SavingsGoal[] = [];

export const INITIAL_SUBSCRIPTIONS: Subscription[] = [];

export const INITIAL_PROFILE: UserProfile = {
  name: "Пользователь",
  email: "user@finflow.ai",
  avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
  isPro: true,
  proExpiresAt: "2027-08-30",
  currency: "RUB",
  hasCompletedOnboarding: false,
  pinHash: "1234",
  biometricsEnabled: true,
  stealthModeEnabled: false,
  autoLockMinutes: 2,
  theme: "dark",
};

export const loadUserProfile = (): UserProfile => {
  if (typeof window === "undefined") return { ...INITIAL_PROFILE };
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROFILE);
    if (!raw || raw === "undefined" || raw === "null") {
      return { ...INITIAL_PROFILE, hasCompletedOnboarding: false };
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ...INITIAL_PROFILE, hasCompletedOnboarding: false };
    }
    return { ...INITIAL_PROFILE, ...parsed };
  } catch {
    return { ...INITIAL_PROFILE, hasCompletedOnboarding: false };
  }
};

export const saveUserProfile = (profile: UserProfile) => {
  if (typeof window === "undefined") return;
  try {
    const safeProfile = { ...INITIAL_PROFILE, ...(profile || {}) };
    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(safeProfile));
  } catch (e) {
    console.error("Failed to save profile:", e);
  }
};

export const getStoredProfile = loadUserProfile;
export const saveStoredProfile = saveUserProfile;

export const loadTransactions = (): Transaction[] => {
  if (typeof window === "undefined") return [...INITIAL_TRANSACTIONS];
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
    if (!raw || raw === "undefined" || raw === "null") {
      localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(INITIAL_TRANSACTIONS));
      return [...INITIAL_TRANSACTIONS];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...INITIAL_TRANSACTIONS];
  } catch {
    return [...INITIAL_TRANSACTIONS];
  }
};

export const saveTransactions = (transactions: Transaction[]) => {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions || []));
  } catch (e) {
    console.error("Failed to save transactions:", e);
  }
};

export const getStoredTransactions = loadTransactions;
export const saveStoredTransactions = saveTransactions;

export const loadSavingsGoals = (): SavingsGoal[] => {
  if (typeof window === "undefined") return [...INITIAL_SAVINGS_GOALS];
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.GOALS);
    if (!raw || raw === "undefined" || raw === "null") {
      localStorage.setItem(STORAGE_KEYS.GOALS, JSON.stringify(INITIAL_SAVINGS_GOALS));
      return [...INITIAL_SAVINGS_GOALS];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...INITIAL_SAVINGS_GOALS];
  } catch {
    return [...INITIAL_SAVINGS_GOALS];
  }
};

export const saveSavingsGoals = (goals: SavingsGoal[]) => {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEYS.GOALS, JSON.stringify(goals || []));
};

export const getStoredGoals = loadSavingsGoals;
export const saveStoredGoals = saveSavingsGoals;

export const loadSubscriptions = (): Subscription[] => {
  if (typeof window === "undefined") return [...INITIAL_SUBSCRIPTIONS];
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SUBSCRIPTIONS);
    if (!raw || raw === "undefined" || raw === "null") {
      localStorage.setItem(STORAGE_KEYS.SUBSCRIPTIONS, JSON.stringify(INITIAL_SUBSCRIPTIONS));
      return [...INITIAL_SUBSCRIPTIONS];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...INITIAL_SUBSCRIPTIONS];
  } catch {
    return [...INITIAL_SUBSCRIPTIONS];
  }
};

export const saveSubscriptions = (subs: Subscription[]) => {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEYS.SUBSCRIPTIONS, JSON.stringify(subs || []));
};

export const getStoredSubscriptions = loadSubscriptions;
export const saveStoredSubscriptions = saveSubscriptions;

export const loadStealthMode = (): boolean => {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(STORAGE_KEYS.STEALTH) === "true";
  } catch {
    return false;
  }
};

export const saveStealthMode = (stealth: boolean) => {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEYS.STEALTH, stealth ? "true" : "false");
};

export const loadChatHistory = (userId?: string): ChatMessage[] => {
  if (typeof window === "undefined") return [];
  try {
    const key = userId ? `finflow_ai_chat_user_${userId}` : STORAGE_KEYS.CHAT_HISTORY;
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const saveChatHistory = (messages: ChatMessage[], userId?: string) => {
  if (typeof window === "undefined") return;
  try {
    const key = userId ? `finflow_ai_chat_user_${userId}` : STORAGE_KEYS.CHAT_HISTORY;
    localStorage.setItem(key, JSON.stringify(messages || []));
  } catch (e) {
    console.error("Failed to save chat history:", e);
  }
};

export const clearChatHistory = (userId?: string) => {
  if (typeof window === "undefined") return;
  const key = userId ? `finflow_ai_chat_user_${userId}` : STORAGE_KEYS.CHAT_HISTORY;
  localStorage.removeItem(key);
};

export const clearUserSessionData = () => {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(STORAGE_KEYS.TRANSACTIONS);
    localStorage.removeItem(STORAGE_KEYS.GOALS);
    localStorage.removeItem(STORAGE_KEYS.SUBSCRIPTIONS);
    localStorage.removeItem(STORAGE_KEYS.CHAT_HISTORY);
  } catch (e) {
    console.error("Failed to clear session data:", e);
  }
};

export const wipeAllData = () => {
  if (typeof window === "undefined") return;
  localStorage.clear();
};

export const clearAllDataGDPR = () => {
  wipeAllData();
  if (typeof window !== "undefined") {
    window.location.reload();
  }
};

export const exportDataAsJSON = (
  transactions?: Transaction[],
  profile?: UserProfile,
  goals?: SavingsGoal[],
  subs?: Subscription[]
) => {
  const data = {
    app: "FinFlow AI",
    exportedAt: new Date().toISOString(),
    profile: profile || loadUserProfile(),
    transactions: transactions || loadTransactions(),
    goals: goals || loadSavingsGoals(),
    subscriptions: subs || loadSubscriptions(),
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `finflow-backup-${new Date().toISOString().split("T")[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
};

export const exportTransactionsAsCSV = (transactions: Transaction[]) => {
  const headers = ["ID", "Тип", "Сумма", "Категория", "Описание", "Дата", "Время", "Теги", "Источник"];
  const rows = transactions.map((t) => [
    t.id,
    t.type === "income" ? "Доход" : "Расход",
    t.amount,
    `"${t.category}"`,
    `"${t.description.replace(/"/g, '""')}"`,
    t.date,
    t.time || "",
    `"${(t.tags || []).join(", ")}"`,
    t.source || "manual",
  ]);

  const csvContent = "\uFEFF" + [headers.join(";"), ...rows.map((r) => r.join(";"))].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `finflow-transactions-${new Date().toISOString().split("T")[0]}.csv`;
  a.click();
  URL.revokeObjectURL(url);
};
