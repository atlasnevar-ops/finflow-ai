import { Category, TransactionType } from "../types";

export const DEFAULT_CATEGORIES: Category[] = [
  // Expense Categories
  {
    id: "cat-coffee",
    name: "Кафе и рестораны",
    type: "expense",
    icon: "Utensils",
    color: "#FF6B6B",
    budgetLimit: 20000,
    subcategories: ["Кофе и выпечка", "Бизнес-ланч", "Рестораны и бары", "Фастфуд и доставка", "Чай и десерты"],
  },
  {
    id: "cat-supermarket",
    name: "Супермаркеты",
    type: "expense",
    icon: "ShoppingCart",
    color: "#4ECDC4",
    budgetLimit: 35000,
    subcategories: ["Продукты питания", "Бытовая химия", "Напитки и снеки", "Товары для дома", "Зоотовары"],
  },
  {
    id: "cat-transport",
    name: "Транспорт и авто",
    type: "expense",
    icon: "Car",
    color: "#45B7D1",
    budgetLimit: 15000,
    subcategories: ["Такси", "Бензин и заправки", "Общественный транспорт", "Каршеринг", "Парковка и мойка", "ТО и запчасти"],
  },
  {
    id: "cat-health",
    name: "Здоровье и аптеки",
    type: "expense",
    icon: "HeartPulse",
    color: "#FF8ED4",
    budgetLimit: 10000,
    subcategories: ["Аптеки и лекарства", "Врачи и анализы", "Стоматология", "Витамины и БАДы", "Оптика"],
  },
  {
    id: "cat-shopping",
    name: "Шоппинг и одежда",
    type: "expense",
    icon: "ShoppingBag",
    color: "#F7B731",
    budgetLimit: 25000,
    subcategories: ["Одежда и обувь", "Маркетплейсы (WB/Ozon)", "Электроника и гаджеты", "Косметика и парфюм", "Подарки и аксессуары"],
  },
  {
    id: "cat-entertainment",
    name: "Развлечения и подписки",
    type: "expense",
    icon: "Film",
    color: "#A55EEA",
    budgetLimit: 8000,
    subcategories: ["Кино и театры", "Стриминги и подписки", "Игры и Steam", "Хобби и творчество", "Концерты и события"],
  },
  {
    id: "cat-housing",
    name: "Жилье и связь",
    type: "expense",
    icon: "Home",
    color: "#26DE81",
    budgetLimit: 30000,
    subcategories: ["Аренда жилья", "Коммунальные услуги (ЖКХ)", "Мобильная связь", "Домашний интернет", "Ремонт и мебель"],
  },
  {
    id: "cat-education",
    name: "Образование",
    type: "expense",
    icon: "GraduationCap",
    color: "#3867D6",
    budgetLimit: 12000,
    subcategories: ["Курсы и тренинги", "Книги и учебники", "Иностранные языки", "Репетиторы", "Подписки на софт"],
  },
  {
    id: "cat-sport",
    name: "Спорт и фитнес",
    type: "expense",
    icon: "Dumbbell",
    color: "#00F2FE",
    budgetLimit: 9000,
    subcategories: ["Фитнес-клуб и зал", "Спортивная экипировка", "Спортивное питание", "Секции и тренеры"],
  },
  {
    id: "cat-travel",
    name: "Путешествия",
    type: "expense",
    icon: "Plane",
    color: "#FA8231",
    budgetLimit: 50000,
    subcategories: ["Авиа и ж/д билеты", "Отели и проживание", "Экскурсии и туры", "Траты в поездке"],
  },
  {
    id: "cat-other-exp",
    name: "Прочее",
    type: "expense",
    icon: "MoreHorizontal",
    color: "#778CA3",
    subcategories: ["Разное", "Налоги и сборы", "Комиссии и штрафы", "Благотворительность"],
  },

  // Income Categories
  {
    id: "cat-salary",
    name: "Зарплата",
    type: "income",
    icon: "Briefcase",
    color: "#10B981",
    subcategories: ["Основная зарплата", "Аванс", "Премия и бонусы", "13-я зарплата"],
  },
  {
    id: "cat-freelance",
    name: "Фриланс и проекты",
    type: "income",
    icon: "Laptop",
    color: "#00F2FE",
    subcategories: ["Заказчики и клиенты", "Консультации", "Разработка и дизайн", "Тексты и переводы"],
  },
  {
    id: "cat-investments",
    name: "Инвестиции и пассивный доход",
    type: "income",
    icon: "TrendingUp",
    color: "#6366F1",
    subcategories: ["Дивиденды", "Купоны по облигациям", "Криптовалюта", "Проценты по вкладам", "Аренда недвижимости"],
  },
  {
    id: "cat-gift",
    name: "Подарки и бонусы",
    type: "income",
    icon: "Gift",
    color: "#EC4899",
    subcategories: ["Подарки на ДР", "Кешбэк от банка", "Государственные выплаты", "Наследство"],
  },
  {
    id: "cat-other-inc",
    name: "Прочий доход",
    type: "income",
    icon: "Coins",
    color: "#8B5CF6",
    subcategories: ["Продажа вещей (Авито)", "Возврат долга", "Случайный заработок"],
  },
];

const CATEGORIES_STORAGE_KEY = "finflow_categories_v1";

export const loadCategories = (): Category[] => {
  if (typeof window === "undefined") return [...DEFAULT_CATEGORIES];
  try {
    const raw = localStorage.getItem(CATEGORIES_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(DEFAULT_CATEGORIES));
      return [...DEFAULT_CATEGORIES];
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    return [...DEFAULT_CATEGORIES];
  } catch {
    return [...DEFAULT_CATEGORIES];
  }
};

export const saveCategories = (categories: Category[]) => {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(categories));
  } catch (e) {
    console.error("Failed to save categories:", e);
  }
};

export const getCategoryByName = (name: string, customCategories?: Category[]): Category => {
  const pool = customCategories && customCategories.length > 0 ? customCategories : loadCategories();
  const lower = (name || "").toLowerCase().trim();

  const found = pool.find((c) => c.name.toLowerCase() === lower);
  if (found) return found;

  // Fuzzy match
  const fuzzy = pool.find(
    (c) => lower.includes(c.name.toLowerCase()) || c.name.toLowerCase().includes(lower)
  );
  if (fuzzy) return fuzzy;

  return pool[0] || DEFAULT_CATEGORIES[0];
};

export const getCategoryColor = (name: string, customCategories?: Category[]): string => {
  return getCategoryByName(name, customCategories).color;
};

