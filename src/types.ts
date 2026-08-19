export type TransactionType = "expense" | "income";

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  subcategory?: string;
  description: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  tags?: string[];
  isEncryptedNote?: boolean;
  rawNoteEncrypted?: string;
  account?: string;
  source?: "manual" | "voice_ai" | "subscription";
  confidence?: number;
}

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  icon: string;
  color: string;
  budgetLimit?: number;
  subcategories?: string[];
}

export interface BudgetLimit {
  categoryId: string;
  categoryName: string;
  limit: number;
  period: "month" | "week";
}

export interface SavingsGoal {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string;
  color: string;
  icon: string;
}

export interface Subscription {
  id: string;
  name: string;
  amount: number;
  billingCycle: "monthly" | "yearly";
  nextBillingDate: string;
  category: string;
  icon: string;
  color: string;
  active: boolean;
}

export interface AIInsight {
  id: string;
  title: string;
  description: string;
  type: "warning" | "opportunity" | "tip";
  impactAmount: number;
  tag: string;
  actionPrompt: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: string;
  suggestedActions?: string[];
}

export interface UserProfile {
  name: string;
  email: string;
  avatarUrl?: string;
  isPro: boolean;
  proExpiresAt?: string;
  currency: string;
  hasCompletedOnboarding: boolean;
  pinHash: string; // 4-digit PIN
  biometricsEnabled: boolean;
  stealthModeEnabled: boolean;
  autoLockMinutes: number; // 1, 2, 5, 0 (disabled)
  theme: "dark" | "light";
}

export type PeriodFilter = "day" | "week" | "month" | "year" | "all";

export interface TransactionFilter {
  searchQuery: string;
  type: "all" | "expense" | "income";
  category: string;
  startDate: string;
  endDate: string;
  sortBy: "date-desc" | "date-asc" | "amount-desc" | "amount-asc";
}
