import React, { useState, useEffect, useCallback } from "react";
import {
  Transaction,
  UserProfile,
  SavingsGoal,
  Subscription,
  AIInsight,
} from "./types";
import {
  loadTransactions,
  saveTransactions,
  loadUserProfile,
  saveUserProfile,
  loadSavingsGoals,
  saveSavingsGoals,
  loadSubscriptions,
  saveSubscriptions,
  loadStealthMode,
  saveStealthMode,
  wipeAllData,
} from "./lib/storage";
import {
  auth,
  db,
  saveTransactionToCloud,
  deleteTransactionFromCloud,
  saveGoalToCloud,
  saveSubscriptionToCloud,
  syncUserProfileToCloud,
  handleFirestoreError,
  OperationType,
} from "./lib/firebase";
import { onAuthStateChanged, User as FirebaseUser } from "firebase/auth";
import { doc, collection, onSnapshot } from "firebase/firestore";
import { checkDailyTransactionsReminder } from "./lib/notifications";
import { OnboardingFlow } from "./components/onboarding/OnboardingFlow";
import { Navbar } from "./components/layout/Navbar";
import { Sidebar } from "./components/layout/Sidebar";
import { BottomTabBar } from "./components/layout/BottomTabBar";
import { AddTransactionModal } from "./components/add/AddTransactionModal";
import { DashboardView } from "./components/dashboard/DashboardView";
import { TransactionsView } from "./components/transactions/TransactionsView";
import { BudgetsView } from "./components/budgets/BudgetsView";
import { AdvisorView } from "./components/advisor/AdvisorView";
import { SubscriptionView } from "./components/subscription/SubscriptionView";
import { SettingsView } from "./components/settings/SettingsView";
import { SupportView } from "./components/support/SupportView";
import { AdminView } from "./components/admin/AdminView";
import { AnimatePresence, motion } from "motion/react";

export function App() {
  // 1. Core State
  const [profile, setProfile] = useState<UserProfile>(loadUserProfile());
  const [transactions, setTransactions] = useState<Transaction[]>(loadTransactions());
  const [goals, setGoals] = useState<SavingsGoal[]>(loadSavingsGoals());
  const [subscriptions, setSubscriptions] = useState<Subscription[]>(loadSubscriptions());
  const [stealth, setStealth] = useState<boolean>(loadStealthMode());
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(auth.currentUser);

  // 2. Navigation & UI State
  const [activeTab, setActiveTab] = useState<string>("dashboard");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [advisorInitialPrompt, setAdvisorInitialPrompt] = useState<string>("");

  // Firebase Auth and Real-time Firestore Listeners
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;

    // Listen to User Profile
    const profileDocPath = `users/${uid}`;
    const unsubProfile = onSnapshot(
      doc(db, "users", uid),
      (snap) => {
        if (snap.exists()) {
          const cloudData = snap.data() as Partial<UserProfile>;
          setProfile((prev) => {
            const merged = { ...prev, ...cloudData };
            saveUserProfile(merged);
            return merged;
          });
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, profileDocPath);
      }
    );

    // Listen to Transactions
    const txsPath = `users/${uid}/transactions`;
    const unsubTxs = onSnapshot(
      collection(db, "users", uid, "transactions"),
      (snap) => {
        if (!snap.empty) {
          const cloudTxs: Transaction[] = [];
          snap.forEach((docSnap) => {
            cloudTxs.push(docSnap.data() as Transaction);
          });
          cloudTxs.sort((a, b) => new Date(`${b.date}T${b.time || "00:00"}`).getTime() - new Date(`${a.date}T${a.time || "00:00"}`).getTime());
          setTransactions(cloudTxs);
          saveTransactions(cloudTxs);
        } else {
          setTransactions([]);
          saveTransactions([]);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, txsPath);
      }
    );

    // Listen to Goals
    const goalsPath = `users/${uid}/goals`;
    const unsubGoals = onSnapshot(
      collection(db, "users", uid, "goals"),
      (snap) => {
        if (!snap.empty) {
          const cloudGoals: SavingsGoal[] = [];
          snap.forEach((docSnap) => {
            cloudGoals.push(docSnap.data() as SavingsGoal);
          });
          setGoals(cloudGoals);
          saveSavingsGoals(cloudGoals);
        } else {
          setGoals([]);
          saveSavingsGoals([]);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, goalsPath);
      }
    );

    // Listen to Subscriptions
    const subsPath = `users/${uid}/subscriptions`;
    const unsubSubs = onSnapshot(
      collection(db, "users", uid, "subscriptions"),
      (snap) => {
        if (!snap.empty) {
          const cloudSubs: Subscription[] = [];
          snap.forEach((docSnap) => {
            cloudSubs.push(docSnap.data() as Subscription);
          });
          setSubscriptions(cloudSubs);
          saveSubscriptions(cloudSubs);
        } else {
          setSubscriptions([]);
          saveSubscriptions([]);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, subsPath);
      }
    );

    return () => {
      unsubProfile();
      unsubTxs();
      unsubGoals();
      unsubSubs();
    };
  }, [firebaseUser]);

  // 3. AI Insights State
  const [insights, setInsights] = useState<AIInsight[]>([
    {
      id: "ins-1",
      title: "Оптимизация расходов на рестораны",
      description: "Ваши траты на кофе и доставку еды выросли на 18% по сравнению с прошлой неделей.",
      type: "opportunity",
      actionPrompt: "Как снизить траты на доставку еды на 20%?",
      impactAmount: 6400,
      tag: "Оптимизация",
    },
    {
      id: "ins-2",
      title: "Лимит по категории «Подписки»",
      description: "Найдено 4 активных подписки на сумму 2 780 ₽/мес. Рекомендуем провести аудит.",
      type: "warning",
      actionPrompt: "Показать неиспользуемые подписки",
      impactAmount: 2780,
      tag: "Подписки",
    },
    {
      id: "ins-3",
      title: "Цель «Подушка безопасности»",
      description: "При текущем темпе сбережений вы достигнете цели на 2 месяца раньше срока!",
      type: "tip",
      actionPrompt: "Рассчитать дату закрытия цели",
      impactAmount: 15000,
      tag: "Сбережения",
    },
  ]);
  const [isInsightsLoading, setIsInsightsLoading] = useState(false);

  // Sync theme with <html> class
  useEffect(() => {
    const currentTheme = profile?.theme || "dark";
    if (typeof document !== "undefined") {
      const root = document.documentElement;
      if (currentTheme === "light") {
        root.classList.remove("dark");
        root.classList.add("light");
        root.setAttribute("data-theme", "light");
      } else {
        root.classList.remove("light");
        root.classList.add("dark");
        root.setAttribute("data-theme", "dark");
      }
    }
  }, [profile?.theme]);

  // Always scroll to top when switching tabs
  useEffect(() => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
  }, [activeTab]);

  // Check daily transaction notifications
  useEffect(() => {
    const timer = setTimeout(() => {
      checkDailyTransactionsReminder(transactions);
    }, 3000);
    return () => clearTimeout(timer);
  }, [transactions]);

  // Theme toggle handler
  const handleToggleTheme = () => {
    const nextTheme = profile?.theme === "light" ? "dark" : "light";
    handleUpdateProfile({ theme: nextTheme });
  };

  // Fetch AI Insights from server
  const fetchInsights = useCallback(async () => {
    setIsInsightsLoading(true);
    try {
      const customApiKey = localStorage.getItem("finflow_custom_gemini_key") || undefined;
      const res = await fetch("/api/ai/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transactions,
          currency: profile?.currency || "RUB",
          customApiKey,
        }),
      });
      const data = await res.json();
      if (data.insights && Array.isArray(data.insights)) {
        setInsights(data.insights);
      }
    } catch (e) {
      console.error("Failed to load AI insights:", e);
    } finally {
      setIsInsightsLoading(false);
    }
  }, [transactions, profile?.currency]);

  // Persistence handlers
  const handleAddTransaction = (newTxData: Omit<Transaction, "id">) => {
    const newTx: Transaction = {
      ...newTxData,
      id: `tx-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
    };
    const updated = [newTx, ...transactions];
    setTransactions(updated);
    saveTransactions(updated);
    if (firebaseUser) {
      saveTransactionToCloud(firebaseUser.uid, newTx);
    }
  };

  const handleUpdateTransaction = (updatedTx: Transaction) => {
    const updated = transactions.map((t) => (t.id === updatedTx.id ? updatedTx : t));
    setTransactions(updated);
    saveTransactions(updated);
    if (firebaseUser) {
      saveTransactionToCloud(firebaseUser.uid, updatedTx);
    }
  };

  const handleDeleteTransaction = (id: string) => {
    const updated = transactions.filter((t) => t.id !== id);
    setTransactions(updated);
    saveTransactions(updated);
    if (firebaseUser) {
      deleteTransactionFromCloud(firebaseUser.uid, id);
    }
  };

  const handleUpdateProfile = (updates: Partial<UserProfile>) => {
    const updated = { ...profile, ...updates };
    setProfile(updated);
    saveUserProfile(updated);
    if (firebaseUser) {
      syncUserProfileToCloud(firebaseUser.uid, updated);
    }
  };

  const handleUpdateGoals = (newGoals: SavingsGoal[]) => {
    setGoals(newGoals);
    saveSavingsGoals(newGoals);
    if (firebaseUser) {
      newGoals.forEach((g) => saveGoalToCloud(firebaseUser.uid, g));
    }
  };

  const handleUpdateSubscriptions = (newSubs: Subscription[]) => {
    setSubscriptions(newSubs);
    saveSubscriptions(newSubs);
    if (firebaseUser) {
      newSubs.forEach((s) => saveSubscriptionToCloud(firebaseUser.uid, s));
    }
  };

  const handleToggleStealth = () => {
    const next = !stealth;
    setStealth(next);
    saveStealthMode(next);
  };

  const handleWipeData = () => {
    wipeAllData();
    setTransactions([]);
    setGoals([]);
    setSubscriptions([]);
    const resetProf: UserProfile = {
      ...loadUserProfile(),
      name: "Пользователь",
      email: "user@finflow.ai",
      currency: "RUB",
      pinHash: "",
      biometricsEnabled: false,
      hasCompletedOnboarding: false,
      isPro: false,
      autoLockMinutes: 0,
      theme: "dark",
    };
    setProfile(resetProf);
    saveUserProfile(resetProf);
    setActiveTab("dashboard");
  };

  const handleRestoreData = (jsonStr: string) => {
    try {
      const data = JSON.parse(jsonStr);
      if (data.transactions) {
        setTransactions(data.transactions);
        saveTransactions(data.transactions);
        if (firebaseUser) {
          data.transactions.forEach((tx: Transaction) => saveTransactionToCloud(firebaseUser.uid, tx));
        }
      }
      if (data.profile) {
        setProfile(data.profile);
        saveUserProfile(data.profile);
        if (firebaseUser) {
          syncUserProfileToCloud(firebaseUser.uid, data.profile);
        }
      }
      if (data.goals) {
        setGoals(data.goals);
        saveSavingsGoals(data.goals);
        if (firebaseUser) {
          data.goals.forEach((g: SavingsGoal) => saveGoalToCloud(firebaseUser.uid, g));
        }
      }
      if (data.subscriptions) {
        setSubscriptions(data.subscriptions);
        saveSubscriptions(data.subscriptions);
        if (firebaseUser) {
          data.subscriptions.forEach((s: Subscription) => saveSubscriptionToCloud(firebaseUser.uid, s));
        }
      }
      alert("Данные успешно восстановлены!");
    } catch (e) {
      alert("Ошибка при чтении JSON файла");
    }
  };

  const handleOnboardingComplete = (
    profileUpdates: Partial<UserProfile>,
    initialGoal?: SavingsGoal,
    initialBalance?: number
  ) => {
    const updated = { ...profile, ...profileUpdates, hasCompletedOnboarding: true };
    setProfile(updated);
    saveUserProfile(updated);
    if (firebaseUser) {
      syncUserProfileToCloud(firebaseUser.uid, updated);
    }
    if (initialGoal) {
      const updatedGoals = [initialGoal, ...goals];
      setGoals(updatedGoals);
      saveSavingsGoals(updatedGoals);
      if (firebaseUser) {
        saveGoalToCloud(firebaseUser.uid, initialGoal);
      }
    }
    if (initialBalance && initialBalance > 0) {
      const initTx: Transaction = {
        id: "tx-init-" + Date.now(),
        type: "income",
        amount: initialBalance,
        category: "Зарплата и доходы",
        description: "Стартовый капитал на счетах",
        date: new Date().toISOString().split("T")[0],
        time: new Date().toTimeString().slice(0, 5),
        tags: ["стартовый баланс"],
        source: "manual",
      };
      const updatedTxs = [initTx, ...transactions];
      setTransactions(updatedTxs);
      saveTransactions(updatedTxs);
      if (firebaseUser) {
        saveTransactionToCloud(firebaseUser.uid, initTx);
      }
    }
  };

  // Financial summary context for AI components
  const financialContext = {
    totalIncome: transactions
      .filter((t) => t.type === "income")
      .reduce((acc, t) => acc + t.amount, 0),
    totalExpense: transactions
      .filter((t) => t.type === "expense")
      .reduce((acc, t) => acc + t.amount, 0),
    balance:
      transactions.filter((t) => t.type === "income").reduce((acc, t) => acc + t.amount, 0) -
      transactions.filter((t) => t.type === "expense").reduce((acc, t) => acc + t.amount, 0),
    currency: profile?.currency || "RUB",
    transactionsCount: transactions.length,
    goalsCount: goals.length,
    activeSubscriptionsCount: subscriptions.filter((s) => s.active).length,
  };

  return (
    <div className="min-h-screen bg-[var(--app-bg)] text-[var(--app-text)] flex flex-col font-sans selection:bg-[#00F2FE]/30 selection:text-[#00F2FE] transition-colors duration-200">
      {/* 1. Onboarding Screen (if first time) */}
      {!profile?.hasCompletedOnboarding && (
        <OnboardingFlow onComplete={handleOnboardingComplete} />
      )}

      {/* 2. Main App Shell */}
      <div className="flex-1 flex flex-col">
        {/* Top iOS Glass Navbar */}
        <Navbar
          profile={profile}
          transactions={transactions}
          subscriptions={subscriptions}
          goals={goals}
          currency={profile?.currency || "RUB"}
          stealth={stealth}
          onToggleStealth={handleToggleStealth}
          onToggleTheme={handleToggleTheme}
          onOpenSettings={() => setActiveTab("settings")}
          onOpenSubscription={() => setActiveTab("subscription")}
        />

        <div className="flex-1 flex max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 gap-8">
          {/* Desktop Left Glass Sidebar */}
          <Sidebar
            activeTab={activeTab as any}
            onSelectTab={(tab) => setActiveTab(tab)}
            onOpenAddModal={() => setIsAddModalOpen(true)}
            onToggleTheme={handleToggleTheme}
            theme={profile?.theme || "dark"}
            isPro={Boolean(profile?.isPro)}
            isAdmin={profile?.email?.toLowerCase() === "atlas.nevar@gmail.com" || localStorage.getItem("finflow_admin_authenticated") === "true"}
          />

          {/* Center Main Dynamic View Area */}
          <main className="flex-1 min-w-0">
            <AnimatePresence mode="wait">
              {activeTab === "dashboard" && (
                <motion.div
                  key="dashboard"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                >
                  <DashboardView
                    profile={profile}
                    transactions={transactions}
                    goals={goals}
                    insights={insights}
                    isInsightsLoading={isInsightsLoading}
                    onRefreshInsights={fetchInsights}
                    currency={profile?.currency || "RUB"}
                    stealth={stealth}
                    onOpenAddModal={() => setIsAddModalOpen(true)}
                    onViewAllTransactions={() => setActiveTab("transactions")}
                    onOpenFullAdvisor={() => setActiveTab("advisor")}
                    onDeleteTransaction={handleDeleteTransaction}
                    onInsightAction={(prompt) => {
                      setAdvisorInitialPrompt(prompt);
                      setActiveTab("advisor");
                    }}
                    onOpenBudgets={() => setActiveTab("budgets")}
                  />
                </motion.div>
              )}

              {activeTab === "transactions" && (
                <motion.div
                  key="transactions"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                >
                  <TransactionsView
                    transactions={transactions}
                    currency={profile?.currency || "RUB"}
                    stealth={stealth}
                    onDeleteTransaction={handleDeleteTransaction}
                    onUpdateTransaction={handleUpdateTransaction}
                    onOpenAddModal={() => setIsAddModalOpen(true)}
                  />
                </motion.div>
              )}

              {activeTab === "budgets" && (
                <motion.div
                  key="budgets"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                >
                  <BudgetsView
                    transactions={transactions}
                    goals={goals}
                    subscriptions={subscriptions}
                    currency={profile?.currency || "RUB"}
                    stealth={stealth}
                    onUpdateGoals={handleUpdateGoals}
                    onUpdateSubscriptions={handleUpdateSubscriptions}
                  />
                </motion.div>
              )}

              {activeTab === "advisor" && (
                <motion.div
                  key="advisor"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                >
                  <AdvisorView
                    financialContext={financialContext}
                    currency={profile?.currency || "RUB"}
                    initialPrompt={advisorInitialPrompt}
                    onClearInitialPrompt={() => setAdvisorInitialPrompt("")}
                    userId={profile?.email || firebaseUser?.email || "user"}
                  />
                </motion.div>
              )}

              {activeTab === "subscription" && (
                <motion.div
                  key="subscription"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                >
                  <SubscriptionView
                    profile={profile}
                    currency={profile?.currency || "RUB"}
                    onUpgradeSuccess={() => handleUpdateProfile({ isPro: true })}
                  />
                </motion.div>
              )}

              {activeTab === "settings" && (
                <motion.div
                  key="settings"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                >
                  <SettingsView
                    profile={profile}
                    transactions={transactions}
                    stealth={stealth}
                    onToggleStealth={handleToggleStealth}
                    onUpdateProfile={handleUpdateProfile}
                    onWipeData={handleWipeData}
                    onRestoreData={handleRestoreData}
                    onOpenAdmin={() => setActiveTab("admin")}
                    onOpenSubscription={() => setActiveTab("subscription")}
                  />
                </motion.div>
              )}

              {activeTab === "support" && (
                <motion.div
                  key="support"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                >
                  <SupportView />
                </motion.div>
              )}

              {activeTab === "admin" && (
                <motion.div
                  key="admin"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                >
                  <AdminView
                    currentUserProfile={profile}
                    onUpdateCurrentUserProfile={handleUpdateProfile}
                    currency={profile?.currency || "RUB"}
                    onBackToApp={() => setActiveTab("dashboard")}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </main>
        </div>

        {/* Mobile iOS Floating Bottom Tab Bar */}
        <BottomTabBar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onOpenAddModal={() => setIsAddModalOpen(true)}
        />

        {/* Add Transaction Modal (Voice + Manual) */}
        <AddTransactionModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          currency={profile?.currency || "RUB"}
          onAddTransaction={handleAddTransaction}
        />
      </div>
    </div>
  );
}

export default App;
