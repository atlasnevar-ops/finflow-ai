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

// Seed realistic initial transactions for new demo users
export const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: "tx-1",
    type: "income",
    amount: 185000,
    category: "Зарплата",
    description: "Основная выплата за текущий месяц (Fintech Corp)",
    date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    time: "10:30",
    tags: ["работа", "основной доход"],
    source: "manual",
  },
  {
    id: "tx-2",
    type: "income",
    amount: 32000,
    category: "Фриланс и проекты",
    description: "Дизайн мобильного приложения (UI/UX финал)",
    date: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    time: "16:45",
    tags: ["дизайн", "фриланс"],
    source: "manual",
  },
  {
    id: "tx-3",
    type: "expense",
    amount: 4850,
    category: "Супермаркеты",
    description: "ВкусВилл: органические продукты и фрукты",
    date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    time: "19:15",
    tags: ["продукты", "здоровье"],
    source: "voice_ai",
    confidence: 0.96,
  },
  {
    id: "tx-4",
    type: "expense",
    amount: 920,
    category: "Кафе и рестораны",
    description: "Skuratov Coffee: Раф цитрусовый и круассан",
    date: new Date().toISOString().split("T")[0],
    time: "09:20",
    tags: ["кофе", "завтрак"],
    source: "voice_ai",
    confidence: 0.98,
  },
  {
    id: "tx-5",
    type: "expense",
    amount: 1450,
    category: "Транспорт и авто",
    description: "Яндекс Go: Такси Комфорт+ в аэропорт",
    date: new Date().toISOString().split("T")[0],
    time: "14:10",
    tags: ["такси"],
    source: "manual",
  },
  {
    id: "tx-6",
    type: "expense",
    amount: 12900,
    category: "Шоппинг и одежда",
    description: "Кроссовки Nike Air Max на Lamoda",
    date: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    time: "13:00",
    tags: ["одежда"],
    source: "manual",
  },
  {
    id: "tx-7",
    type: "expense",
    amount: 1890,
    category: "Развлечения и подписки",
    description: "Apple Services + Telegram Premium",
    date: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    time: "00:01",
    tags: ["подписки"],
    source: "subscription",
  },
  {
    id: "tx-8",
    type: "expense",
    amount: 3600,
    category: "Здоровье и аптеки",
    description: "Витамины и спортивное питание",
    date: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    time: "11:20",
    tags: ["здоровье"],
    source: "manual",
  },
];

export const INITIAL_SAVINGS_GOALS: SavingsGoal[] = [
  {
    id: "goal-1",
    title: "Финансовая подушка безопасности",
    targetAmount: 500000,
    currentAmount: 320000,
    deadline: "2026-12-31",
    color: "#00F2FE",
    icon: "ShieldCheck",
  },
  {
    id: "goal-2",
    title: "MacBook Pro M4 Max",
    targetAmount: 320000,
    currentAmount: 240000,
    deadline: "2026-10-15",
    color: "#6366F1",
    icon: "Laptop",
  },
  {
    id: "goal-3",
    title: "Путешествие в Японию (Токио)",
    targetAmount: 450000,
    currentAmount: 185000,
    deadline: "2027-04-01",
    color: "#EC4899",
    icon: "Plane",
  },
];

export const INITIAL_SUBSCRIPTIONS: Subscription[] = [
  {
    id: "sub-1",
    name: "Apple One Family (Music + TV + iCloud)",
    amount: 990,
    billingCycle: "monthly",
    nextBillingDate: "2026-09-01",
    category: "Развлечения и подписки",
    icon: "Apple",
    color: "#A55EEA",
    active: true,
  },
  {
    id: "sub-2",
    name: "Фитнес-клуб World Class",
    amount: 5500,
    billingCycle: "monthly",
    nextBillingDate: "2026-09-10",
    category: "Спорт и фитнес",
    icon: "Dumbbell",
    color: "#00F2FE",
    active: true,
  },
  {
    id: "sub-3",
    name: "ChatGPT Plus & Gemini Advanced",
    amount: 2100,
    billingCycle: "monthly",
    nextBillingDate: "2026-09-15",
    category: "Образование",
    icon: "Sparkles",
    color: "#10B981",
    active: true,
  },
  {
    id: "sub-4",
    name: "Яндекс Плюс Мульти",
    amount: 399,
    billingCycle: "monthly",
    nextBillingDate: "2026-09-22",
    category: "Развлечения и подписки",
    icon: "Film",
    color: "#FF4B72",
    active: true,
  },
];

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

export const loadChatHistory = (): ChatMessage[] => {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CHAT_HISTORY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const saveChatHistory = (messages: ChatMessage[]) => {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEYS.CHAT_HISTORY, JSON.stringify(messages || []));
  } catch (e) {
    console.error("Failed to save chat history:", e);
  }
};

export const clearChatHistory = () => {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEYS.CHAT_HISTORY);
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
