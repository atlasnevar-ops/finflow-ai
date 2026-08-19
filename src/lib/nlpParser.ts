import { TransactionType } from "../types";

export interface ParsedTransactionResult {
  type: TransactionType;
  amount: number;
  category: string;
  description: string;
  date: string;
  confidence: number;
}

export function parseTransactionFromText(text: string, defaultCurrency: string = "RUB"): ParsedTransactionResult {
  const clean = text.trim();
  const lower = clean.toLowerCase();

  // Extract amount: handles numbers like "1500", "1 500", "2,500", "3450 руб", "$50", "45.50"
  let amount = 0;
  
  // Try words for numbers in Russian
  const wordNumbers: Record<string, number> = {
    "сто": 100, "двести": 200, "триста": 300, "четыреста": 400, "пятьсот": 500,
    "шестьсот": 600, "семьсот": 700, "восемьсот": 800, "девятьсот": 900,
    "тысяча": 1000, "тысячи": 1000, "тысяч": 1000,
    "один": 1, "одна": 1, "два": 2, "две": 2, "три": 3, "четыре": 4, "пять": 5,
    "шесть": 6, "семь": 7, "восемь": 8, "девять": 9, "десять": 10,
    "двадцать": 20, "тридцать": 30, "сорок": 40, "пятьдесят": 50, "шестьдесят": 60,
    "семьдесят": 70, "восемьдесят": 80, "девяносто": 90
  };

  const amountMatch = clean.match(/(\d+[\d\s.,]*\d+|\d+)/);
  if (amountMatch) {
    const rawNum = amountMatch[1].replace(/\s+/g, "").replace(",", ".");
    amount = parseFloat(rawNum) || 0;
  }

  // Detect type (expense vs income)
  let type: TransactionType = "expense";
  if (
    lower.includes("зарплат") ||
    lower.includes("доход") ||
    lower.includes("аванс") ||
    lower.includes("кешбэк") ||
    lower.includes("кэшбэк") ||
    lower.includes("перевод от") ||
    lower.includes("получил") ||
    lower.includes("пополнил") ||
    lower.includes("дивиденд") ||
    lower.includes("преми") ||
    lower.includes("подарок") ||
    lower.includes("пришло")
  ) {
    type = "income";
  }

  // Detect category
  let category = type === "income" ? "Зарплата" : "Прочее";

  if (type === "income") {
    if (lower.includes("зарплат") || lower.includes("аванс") || lower.includes("оклад")) {
      category = "Зарплата";
    } else if (lower.includes("фриланс") || lower.includes("проект") || lower.includes("заказ")) {
      category = "Фриланс и проекты";
    } else if (lower.includes("инвест") || lower.includes("дивиденд") || lower.includes("процент")) {
      category = "Инвестиции и пассивный доход";
    } else if (lower.includes("подарок") || lower.includes("бонус") || lower.includes("преми")) {
      category = "Подарки и бонусы";
    } else {
      category = "Прочий доход";
    }
  } else {
    if (
      lower.includes("кофе") ||
      lower.includes("кафе") ||
      lower.includes("ресторан") ||
      lower.includes("обед") ||
      lower.includes("ужин") ||
      lower.includes("завтрак") ||
      lower.includes("пицц") ||
      lower.includes("бургер") ||
      lower.includes("скуратов") ||
      lower.includes("starbucks") ||
      lower.includes("surf") ||
      lower.includes("мак") ||
      lower.includes("kfc") ||
      lower.includes("вкусно")
    ) {
      category = "Кафе и рестораны";
    } else if (
      lower.includes("продукт") ||
      lower.includes("пятерочк") ||
      lower.includes("магнит") ||
      lower.includes("вкусвилл") ||
      lower.includes("перекресток") ||
      lower.includes("супермаркет") ||
      lower.includes("ашан") ||
      lower.includes("лента") ||
      lower.includes("хлеб") ||
      lower.includes("молоко") ||
      lower.includes("сыр") ||
      lower.includes("мясо") ||
      lower.includes("магазин")
    ) {
      category = "Супермаркеты";
    } else if (
      lower.includes("такси") ||
      lower.includes("яндекс") ||
      lower.includes("uber") ||
      lower.includes("бензин") ||
      lower.includes("заправк") ||
      lower.includes("метро") ||
      lower.includes("автобус") ||
      lower.includes("проезд") ||
      lower.includes("каршеринг") ||
      lower.includes("мойка") ||
      lower.includes("парковк")
    ) {
      category = "Транспорт и авто";
    } else if (
      lower.includes("аптек") ||
      lower.includes("врач") ||
      lower.includes("клиник") ||
      lower.includes("лекарств") ||
      lower.includes("анализ") ||
      lower.includes("стоматолог") ||
      lower.includes("витамин")
    ) {
      category = "Здоровье и аптеки";
    } else if (
      lower.includes("одежд") ||
      lower.includes("обувь") ||
      lower.includes("wildberries") ||
      lower.includes("ozon") ||
      lower.includes("куртка") ||
      lower.includes("джинсы") ||
      lower.includes("кроссовк") ||
      lower.includes("шоппинг") ||
      lower.includes("nike") ||
      lower.includes("adidas") ||
      lower.includes("lamoda")
    ) {
      category = "Шоппинг и одежда";
    } else if (
      lower.includes("кино") ||
      lower.includes("подписк") ||
      lower.includes("netflix") ||
      lower.includes("яндекс плюс") ||
      lower.includes("spotify") ||
      lower.includes("игры") ||
      lower.includes("steam") ||
      lower.includes("концерт") ||
      lower.includes("apple")
    ) {
      category = "Развлечения и подписки";
    } else if (
      lower.includes("жкх") ||
      lower.includes("аренд") ||
      lower.includes("квартир") ||
      lower.includes("интернет") ||
      lower.includes("связь") ||
      lower.includes("мтс") ||
      lower.includes("билайн") ||
      lower.includes("мегафон") ||
      lower.includes("тинькофф мобайл") ||
      lower.includes("свет") ||
      lower.includes("вода")
    ) {
      category = "Жилье и связь";
    } else if (
      lower.includes("курс") ||
      lower.includes("книг") ||
      lower.includes("обучени") ||
      lower.includes("урок") ||
      lower.includes("английск")
    ) {
      category = "Образование";
    } else if (
      lower.includes("спорт") ||
      lower.includes("зал") ||
      lower.includes("тренировк") ||
      lower.includes("бассейн") ||
      lower.includes("фитнес")
    ) {
      category = "Спорт и фитнес";
    } else if (
      lower.includes("билет") ||
      lower.includes("отель") ||
      lower.includes("самолет") ||
      lower.includes("тур") ||
      lower.includes("путешеств") ||
      lower.includes("поезд")
    ) {
      category = "Путешествия";
    }
  }

  // Clean description
  let description = clean;
  if (description.length > 50) {
    description = description.slice(0, 50) + "...";
  }

  return {
    type,
    amount: amount || (type === "expense" ? 500 : 50000),
    category,
    description: clean,
    date: new Date().toISOString().split("T")[0],
    confidence: amount > 0 ? 0.95 : 0.85,
  };
}
