import { TransactionType } from "../types";

export interface ParsedTransactionResult {
  isValid: boolean;
  type: TransactionType;
  amount: number;
  category: string;
  subcategory?: string;
  description: string;
  date: string;
  confidence: number;
  errorReason?: string;
}

/**
 * Intelligent number parser supporting Russian words, suffixes (к, k, тыс), fractions, etc.
 */
export function extractAmountFromRussianText(text: string): number {
  if (!text) return 0;
  const clean = text.toLowerCase().trim();

  // 1. Direct digit match with optional thousands space/dot/comma and k/к suffix (e.g. 50 000, 50k, 50к, 12,900, 3.450, 4500)
  const kMatch = clean.match(/(\d+[\d\s.,]*\d*)\s*(?:к|k|тыс(?:яч[а-я]*)?)/);
  if (kMatch) {
    const raw = kMatch[1].replace(/\s+/g, "").replace(",", ".");
    const num = parseFloat(raw);
    if (!isNaN(num) && num > 0) {
      return num < 1000 ? Math.round(num * 1000) : num;
    }
  }

  // 2. Standard numeric extraction with currency or standalone number
  // Matches "640 руб", "3 450", "12 900", "50000", "45.50"
  const standardNumMatches = Array.from(clean.matchAll(/(\d+[\d\s.,]*\d+|\d+)/g));
  if (standardNumMatches.length > 0) {
    // Pick the most likely transaction amount (prefer largest or number followed by currency/руб/р)
    for (const match of standardNumMatches) {
      const raw = match[1].replace(/\s+/g, "").replace(",", ".");
      const val = parseFloat(raw);
      if (!isNaN(val) && val > 0) {
        return val;
      }
    }
  }

  // 3. Russian word numbers dictionary
  const words = clean.replace(/[^а-яё0-9\s]/g, " ").split(/\s+/).filter(Boolean);
  const wordUnits: Record<string, number> = {
    "ноль": 0, "один": 1, "одна": 1, "два": 2, "две": 2, "три": 3, "четыре": 4, "пять": 5,
    "шесть": 6, "семь": 7, "восемь": 8, "девять": 9, "десять": 10,
    "одиннадцать": 11, "двенадцать": 12, "тринадцать": 13, "четырнадцать": 14, "пятнадцать": 15,
    "шестнадцать": 16, "семнадцать": 17, "восемнадцать": 18, "девятнадцать": 19,
    "двадцать": 20, "тридцать": 30, "сорок": 40, "пятьдесят": 50,
    "шестьдесят": 60, "семьдесят": 70, "восемьдесят": 80, "девяносто": 90,
    "сто": 100, "двести": 200, "триста": 300, "четыреста": 400, "пятьсот": 500,
    "шестьсот": 600, "семьсот": 700, "восемьсот": 800, "девятьсот": 900,
  };

  if (words.includes("полтора") && words.some((w) => w.startsWith("косар") || w.startsWith("тысяч"))) {
    return 1500;
  }
  if (words.includes("полторы") && words.some((w) => w.startsWith("тысяч"))) {
    return 1500;
  }

  let total = 0;
  let currentGroup = 0;
  let hasWordNumber = false;

  for (const w of words) {
    if (wordUnits[w] !== undefined) {
      currentGroup += wordUnits[w];
      hasWordNumber = true;
    } else if (w.startsWith("тысяч") || w.startsWith("тыс") || w.startsWith("косар") || w.startsWith("к")) {
      total += (currentGroup === 0 ? 1 : currentGroup) * 1000;
      currentGroup = 0;
      hasWordNumber = true;
    } else if (w.startsWith("миллион") || w.startsWith("млн") || w.startsWith("лям")) {
      total += (currentGroup === 0 ? 1 : currentGroup) * 1000000;
      currentGroup = 0;
      hasWordNumber = true;
    }
  }

  total += currentGroup;
  if (hasWordNumber && total > 0) {
    return total;
  }

  return 0;
}

/**
 * Intelligent description extractor that cleans voice commands and leaves the pure transaction purpose
 */
export function extractCleanDescription(
  text: string,
  category: string,
  subcategory?: string,
  type: TransactionType = "expense"
): string {
  if (!text) return subcategory || category || "Операция";

  let clean = text.trim();

  // 1. Remove voice prefixes and filler intros
  // E.g.: "запиши мне в расходы ой в доходы", "слушай запиши мне в расходы", "добавь в доходы", "купил", "оплатил"
  const prefixRegexes = [
    /^(?:слушай|эй|привет|пожалуйста|плиз|яндекс|ассистент|бот)?\s*,?\s*/i,
    /^(?:запиши|записать|добавь|добавить|внеси|внести|сохрани|сохранить|поставь|поставить|зафиксируй|зафиксировать)\s+(?:мне|нам|в\s+приложение)?\s*/i,
    /^(?:в|на)?\s*(?:расходы|доходы|траты|поступления|бюджет)\s*(?:ой\s*(?:в|на)?\s*(?:доходы|расходы|траты)?)?\s*/i,
    /^(?:мою|мой|нашу|наш|свою|свой)\s*/i,
    /^(?:купил|купила|купили|оплатил|оплатила|оплатили|потратил|потратила|потратили|получил|получила|получили|перевел|перевела|заправил|заправила|заказал|заказала|пополнил|пополнила|взял|взяла)\s*/i,
  ];

  for (let i = 0; i < 3; i++) {
    for (const rx of prefixRegexes) {
      clean = clean.replace(rx, "").trim();
    }
  }

  // 2. Remove trailing / inline amounts and currencies
  // E.g.: "на 640 рублей", "за 12 900 руб", "4500 р", "50000 рублей", "на 3450 руб", "в размере 50 тысяч рублей"
  clean = clean
    .replace(/\s*(?:в\s+размере|на\s+сумму|на|за|по\s+цене)?\s*\d+[\d\s.,]*\s*(?:рублей|рубля|руб|рубли|тысяч|тысячи|тыс|косарей|косаря|к|k|долларов|доллара|доллар|евро|тенге|₽|\$|€|₸)?\s*$/i, "")
    .replace(/\s*\d+[\d\s.,]*\s*(?:рублей|рубля|руб|рубли|тысяч|тысячи|тыс|косарей|косаря|к|k|долларов|доллара|доллар|евро|тенге|₽|\$|€|₸)?\s*/gi, " ")
    .replace(/\s*(?:рублей|рубля|руб|тысяч|тысячи|тыс|₽|\$|€)\s*$/i, "")
    .replace(/\s+/g, " ")
    .trim();

  // 3. Remove leftover punctuation & stray conjunctions at edges
  clean = clean.replace(/^[.,:;!?-]+|[.,:;!?-]+$/g, "").trim();
  clean = clean.replace(/^(?:на|за|в|для|по|к|с|со)\s+/i, "").trim();

  // 4. Map known colloquial phrases to pristine representations
  const lower = clean.toLowerCase();
  if (!clean || clean.length < 2 || lower === "расход" || lower === "доход" || lower === "деньги" || lower === "трата") {
    if (subcategory) return subcategory;
    if (category && category !== "Прочее" && category !== "Прочий доход") return category;
    return type === "income" ? "Зарплата" : "Покупка";
  }

  if (lower.startsWith("зарплат") || lower.startsWith("оклад")) {
    return "Зарплата";
  }
  if (lower.startsWith("аванс")) {
    return "Аванс";
  }
  if (lower.startsWith("преми")) {
    return "Премия";
  }
  if (lower.includes("бензин") || lower.includes("заправк")) {
    return clean.length > 25 ? "Заправка бензином" : capitalize(clean);
  }
  if (lower.includes("кофе") && lower.includes("круассан")) {
    return "Кофе и круассан";
  }
  if (lower === "кофе") {
    return "Кофе";
  }
  if (lower.startsWith("такси")) {
    return capitalize(clean);
  }
  if (lower.includes("абонемент") && lower.includes("бассейн")) {
    return "Абонемент в бассейн";
  }
  if (lower.includes("абонемент") && (lower.includes("зал") || lower.includes("фитнес"))) {
    return "Абонемент в спортзал";
  }
  if (lower.includes("кроссовк")) {
    return "Кроссовки";
  }
  if (lower.includes("продукт") || lower.includes("супермаркет")) {
    return clean.length > 25 ? "Продукты в магазине" : capitalize(clean);
  }

  return capitalize(clean);
}

function capitalize(s: string): string {
  if (!s) return "";
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function parseTransactionFromText(text: string, defaultCurrency: string = "RUB"): ParsedTransactionResult {
  const clean = text.trim();
  const lower = clean.toLowerCase();

  // Extract amount
  const amount = extractAmountFromRussianText(clean);

  // Check if text has any financial relevance
  const financialKeywords = [
    "руб", "₽", "зарплат", "доход", "аванс", "купил", "купила", "оплатил", "оплатила",
    "потратил", "такси", "кофе", "продукт", "бензин", "магазин", "абонемент", "кафе",
    "ресторан", "счет", "чек", "заказ", "перевод", "кешбэк", "кэшбэк", "дивиденд",
    "преми", "расход", "трат", "шоппинг", "аптек", "курс", "жкх", "аренд", "билет"
  ];
  const hasFinancialKeyword = financialKeywords.some((k) => lower.includes(k));

  // If no amount detected and no financial context, mark invalid
  if (amount <= 0 && !hasFinancialKeyword) {
    return {
      isValid: false,
      type: "expense",
      amount: 0,
      category: "Прочее",
      description: clean,
      date: new Date().toISOString().split("T")[0],
      confidence: 0,
      errorReason: "Не удалось распознать сумму. Пожалуйста, назовите сумму (например: «Кофе 250 рублей»)",
    };
  }

  // Detect type (expense vs income)
  // Handle self-corrections like "в расходы ой в доходы" -> income
  let type: TransactionType = "expense";
  const hasIncomeWord =
    lower.includes("зарплат") ||
    lower.includes("доход") ||
    lower.includes("аванс") ||
    lower.includes("кешбэк") ||
    lower.includes("кэшбэк") ||
    lower.includes("перевод от") ||
    lower.includes("получил") ||
    lower.includes("получила") ||
    lower.includes("пополнил") ||
    lower.includes("пополнила") ||
    lower.includes("дивиденд") ||
    lower.includes("преми") ||
    lower.includes("подарок") ||
    lower.includes("пришло");

  if (lower.includes("ой в доходы") || lower.includes("ой в доход") || lower.includes("не в расходы а в доходы")) {
    type = "income";
  } else if (lower.includes("ой в расходы") || lower.includes("ой в расход") || lower.includes("не в доходы а в расходы")) {
    type = "expense";
  } else if (hasIncomeWord) {
    type = "income";
  }

  // Detect category and subcategory
  let category = type === "income" ? "Зарплата" : "Прочее";
  let subcategory: string | undefined = undefined;

  if (type === "income") {
    if (lower.includes("зарплат") || lower.includes("аванс") || lower.includes("оклад")) {
      category = "Зарплата";
      if (lower.includes("аванс")) subcategory = "Аванс";
      else if (lower.includes("преми") || lower.includes("бонус")) subcategory = "Премия и бонусы";
      else subcategory = "Основная зарплата";
    } else if (lower.includes("фриланс") || lower.includes("проект") || lower.includes("заказ") || lower.includes("клиент")) {
      category = "Фриланс и проекты";
      subcategory = "Заказчики и клиенты";
    } else if (lower.includes("инвест") || lower.includes("дивиденд") || lower.includes("процент") || lower.includes("вклад")) {
      category = "Инвестиции и пассивный доход";
      if (lower.includes("дивиденд")) subcategory = "Дивиденды";
      else if (lower.includes("крипт")) subcategory = "Криптовалюта";
      else subcategory = "Проценты по вкладам";
    } else if (lower.includes("подарок") || lower.includes("бонус") || lower.includes("кешбэк") || lower.includes("кэшбэк")) {
      category = "Подарки и бонусы";
      if (lower.includes("кешбэк") || lower.includes("кэшбэк")) subcategory = "Кешбэк от банка";
      else subcategory = "Подарки на ДР";
    } else {
      category = "Прочий доход";
      if (lower.includes("авито") || lower.includes("прода")) subcategory = "Продажа вещей (Авито)";
      else subcategory = "Случайный заработок";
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
      if (lower.includes("кофе") || lower.includes("круассан") || lower.includes("выпечк")) subcategory = "Кофе и выпечка";
      else if (lower.includes("ланч") || lower.includes("обед")) subcategory = "Бизнес-ланч";
      else if (lower.includes("пицц") || lower.includes("бургер") || lower.includes("фастфуд") || lower.includes("доставк")) subcategory = "Фастфуд и доставка";
      else subcategory = "Рестораны и бары";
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
      if (lower.includes("порошок") || lower.includes("мыло") || lower.includes("химия")) subcategory = "Бытовая химия";
      else if (lower.includes("вода") || lower.includes("чипсы") || lower.includes("снек")) subcategory = "Напитки и снеки";
      else subcategory = "Продукты питания";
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
      if (lower.includes("такси") || lower.includes("яндекс go")) subcategory = "Такси";
      else if (lower.includes("бензин") || lower.includes("заправк") || lower.includes("топлив")) subcategory = "Бензин и заправки";
      else if (lower.includes("каршеринг") || lower.includes("ситидрайв") || lower.includes("делимобиль")) subcategory = "Каршеринг";
      else if (lower.includes("парковк") || lower.includes("мойка")) subcategory = "Парковка и мойка";
      else subcategory = "Общественный транспорт";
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
      if (lower.includes("аптек") || lower.includes("лекарств")) subcategory = "Аптеки и лекарства";
      else if (lower.includes("стоматолог") || lower.includes("зуб")) subcategory = "Стоматология";
      else if (lower.includes("витамин") || lower.includes("бад")) subcategory = "Витамины и БАДы";
      else subcategory = "Врачи и анализы";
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
      if (lower.includes("wildberries") || lower.includes("wb") || lower.includes("ozon") || lower.includes("озон")) subcategory = "Маркетплейсы (WB/Ozon)";
      else if (lower.includes("электроник") || lower.includes("телефон") || lower.includes("гаджет")) subcategory = "Электроника и гаджеты";
      else subcategory = "Одежда и обувь";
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
      if (lower.includes("подписк") || lower.includes("яндекс плюс") || lower.includes("spotify") || lower.includes("netflix")) subcategory = "Стриминги и подписки";
      else if (lower.includes("steam") || lower.includes("игр")) subcategory = "Игры и Steam";
      else subcategory = "Кино и театры";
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
      if (lower.includes("аренд") || lower.includes("квартир")) subcategory = "Аренда жилья";
      else if (lower.includes("мтс") || lower.includes("билайн") || lower.includes("связь") || lower.includes("мегафон")) subcategory = "Мобильная связь";
      else if (lower.includes("интернет") || lower.includes("провайдер")) subcategory = "Домашний интернет";
      else subcategory = "Коммунальные услуги (ЖКХ)";
    } else if (
      lower.includes("курс") ||
      lower.includes("книг") ||
      lower.includes("обучени") ||
      lower.includes("урок") ||
      lower.includes("английск")
    ) {
      category = "Образование";
      if (lower.includes("книг")) subcategory = "Книги и учебники";
      else if (lower.includes("английск") || lower.includes("язык")) subcategory = "Иностранные языки";
      else subcategory = "Курсы и тренинги";
    } else if (
      lower.includes("спорт") ||
      lower.includes("зал") ||
      lower.includes("тренировк") ||
      lower.includes("бассейн") ||
      lower.includes("фитнес")
    ) {
      category = "Спорт и фитнес";
      if (lower.includes("зал") || lower.includes("фитнес") || lower.includes("абонемент")) subcategory = "Фитнес-клуб и зал";
      else subcategory = "Спортивная экипировка";
    } else if (
      lower.includes("билет") ||
      lower.includes("отель") ||
      lower.includes("самолет") ||
      lower.includes("тур") ||
      lower.includes("путешеств") ||
      lower.includes("поезд")
    ) {
      category = "Путешествия";
      if (lower.includes("авиа") || lower.includes("самолет") || lower.includes("поезд") || lower.includes("билет")) subcategory = "Авиа и ж/д билеты";
      else if (lower.includes("отель") || lower.includes("гостиниц")) subcategory = "Отели и проживание";
      else subcategory = "Экскурсии и туры";
    }
  }

  // Extract clean description without voice filler commands
  const cleanDesc = extractCleanDescription(clean, category, subcategory, type);

  return {
    isValid: amount > 0,
    type,
    amount: amount,
    category,
    subcategory,
    description: cleanDesc,
    date: new Date().toISOString().split("T")[0],
    confidence: amount > 0 ? 0.96 : 0.4,
    errorReason: amount <= 0 ? "Сумма не найдена в тексте" : undefined,
  };
}
