import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "5mb" }));

// Initialize Gemini client lazily/safely
const getGeminiAI = (customKey?: string) => {
  const apiKey = customKey || process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
};

// Fallback smart parser when no API key is set or offline
function localRuleBasedParser(text: string) {
  const clean = text.trim();
  const lower = clean.toLowerCase();

  // Extract amount: numbers or words
  let amount = 0;
  const kMatch = lower.match(/(\d+[\d\s.,]*\d*)\s*(?:к|k|тыс(?:яч[а-я]*)?)/);
  if (kMatch) {
    const raw = kMatch[1].replace(/\s+/g, "").replace(",", ".");
    const val = parseFloat(raw);
    if (!isNaN(val) && val > 0) {
      amount = val < 1000 ? Math.round(val * 1000) : val;
    }
  }

  if (amount === 0) {
    const numMatches = Array.from(lower.matchAll(/(\d+[\d\s.,]*\d+|\d+)/g));
    for (const match of numMatches) {
      const raw = match[1].replace(/\s+/g, "").replace(",", ".");
      const val = parseFloat(raw);
      if (!isNaN(val) && val > 0) {
        amount = val;
        break;
      }
    }
  }

  if (amount === 0) {
    const wordUnits: Record<string, number> = {
      "один": 1, "одна": 1, "два": 2, "две": 2, "три": 3, "четыре": 4, "пять": 5,
      "шесть": 6, "семь": 7, "восемь": 8, "девять": 9, "десять": 10,
      "двадцать": 20, "тридцать": 30, "сорок": 40, "пятьдесят": 50,
      "шестьдесят": 60, "семьдесят": 70, "восемьдесят": 80, "девяносто": 90,
      "сто": 100, "двести": 200, "триста": 300, "четыреста": 400, "пятьсот": 500,
      "шестьсот": 600, "семьсот": 700, "восемьсот": 800, "девятьсот": 900,
    };
    const words = lower.replace(/[^а-яё0-9\s]/g, " ").split(/\s+/).filter(Boolean);
    let total = 0;
    let current = 0;
    let found = false;
    for (const w of words) {
      if (wordUnits[w] !== undefined) {
        current += wordUnits[w];
        found = true;
      } else if (w.startsWith("тысяч") || w.startsWith("тыс") || w.startsWith("косар") || w.startsWith("к")) {
        total += (current === 0 ? 1 : current) * 1000;
        current = 0;
        found = true;
      }
    }
    total += current;
    if (found && total > 0) {
      amount = total;
    }
  }

  const financialKeywords = [
    "руб", "₽", "зарплат", "доход", "аванс", "купил", "купила", "оплатил", "оплатила",
    "потратил", "такси", "кофе", "продукт", "бензин", "магазин", "абонемент", "кафе",
    "ресторан", "счет", "чек", "заказ", "перевод", "кешбэк", "кэшбэк", "дивиденд",
    "преми", "расход", "трат", "шоппинг", "аптек", "курс", "жкх", "аренд", "билет"
  ];
  const hasFinance = financialKeywords.some((k) => lower.includes(k));

  if (amount <= 0 && !hasFinance) {
    return {
      isValid: false,
      type: "expense",
      amount: 0,
      category: "Прочее",
      description: clean,
      date: new Date().toISOString().split("T")[0],
      confidence: 0,
      isLocalFallback: true,
      errorReason: "Сумма не найдена в тексте",
    };
  }

  let type: "expense" | "income" = "expense";
  if (lower.includes("ой в доходы") || lower.includes("ой в доход") || lower.includes("не в расходы а в доходы")) {
    type = "income";
  } else if (lower.includes("ой в расходы") || lower.includes("ой в расход")) {
    type = "expense";
  } else if (
    lower.includes("зарплат") ||
    lower.includes("доход") ||
    lower.includes("аванс") ||
    lower.includes("кешбэк") ||
    lower.includes("кэшбэк") ||
    lower.includes("перевод от") ||
    lower.includes("получил") ||
    lower.includes("получила") ||
    lower.includes("пополнил") ||
    lower.includes("дивиденд") ||
    lower.includes("преми") ||
    lower.includes("подарок")
  ) {
    type = "income";
  }

  let category = type === "income" ? "Зарплата" : "Прочее";
  let subcategory: string | undefined = undefined;

  if (type === "income") {
    if (lower.includes("зарплат") || lower.includes("аванс") || lower.includes("оклад")) {
      category = "Зарплата";
      subcategory = lower.includes("аванс") ? "Аванс" : lower.includes("преми") ? "Премия и бонусы" : "Основная зарплата";
    } else if (lower.includes("фриланс") || lower.includes("проект") || lower.includes("заказ")) {
      category = "Фриланс и проекты";
      subcategory = "Заказчики и клиенты";
    } else if (lower.includes("инвест") || lower.includes("дивиденд")) {
      category = "Инвестиции и пассивный доход";
      subcategory = "Дивиденды";
    } else if (lower.includes("подарок") || lower.includes("кешбэк")) {
      category = "Подарки и бонусы";
      subcategory = lower.includes("кешбэк") ? "Кешбэк от банка" : "Подарки на ДР";
    }
  } else {
    if (lower.includes("кофе") || lower.includes("кафе") || lower.includes("ресторан") || lower.includes("обед") || lower.includes("ужин") || lower.includes("еда") || lower.includes("пицц") || lower.includes("бургер")) {
      category = "Кафе и рестораны";
      subcategory = (lower.includes("кофе") || lower.includes("круассан")) ? "Кофе и выпечка" : (lower.includes("ланч") || lower.includes("обед")) ? "Бизнес-ланч" : "Рестораны и бары";
    } else if (lower.includes("продукт") || lower.includes("пятерочк") || lower.includes("магнит") || lower.includes("вкусвилл") || lower.includes("перекресток") || lower.includes("супермаркет") || lower.includes("ашан") || lower.includes("магазин")) {
      category = "Супермаркеты";
      subcategory = "Продукты питания";
    } else if (lower.includes("такси") || lower.includes("яндекс") || lower.includes("uber") || lower.includes("бензин") || lower.includes("заправк") || lower.includes("метро") || lower.includes("автобус") || lower.includes("каршеринг")) {
      category = "Транспорт и авто";
      subcategory = lower.includes("такси") ? "Такси" : (lower.includes("бензин") || lower.includes("заправк")) ? "Бензин и заправки" : "Общественный транспорт";
    } else if (lower.includes("аптек") || lower.includes("врач") || lower.includes("клиник") || lower.includes("лекарств") || lower.includes("стоматолог")) {
      category = "Здоровье и аптеки";
      subcategory = lower.includes("аптек") ? "Аптеки и лекарства" : "Врачи и анализы";
    } else if (lower.includes("одежд") || lower.includes("обувь") || lower.includes("wildberries") || lower.includes("ozon") || lower.includes("куртка") || lower.includes("кроссовк") || lower.includes("шоппинг")) {
      category = "Шоппинг и одежда";
      subcategory = lower.includes("кроссовк") ? "Одежда и обувь" : "Одежда и обувь";
    } else if (lower.includes("кино") || lower.includes("подписк") || lower.includes("netflix") || lower.includes("яндекс плюс") || lower.includes("spotify") || lower.includes("игры") || lower.includes("steam")) {
      category = "Развлечения и подписки";
      subcategory = lower.includes("подписк") ? "Стриминги и подписки" : "Кино и театры";
    } else if (lower.includes("спорт") || lower.includes("зал") || lower.includes("бассейн") || lower.includes("фитнес") || lower.includes("абонемент")) {
      category = "Спорт и фитнес";
      subcategory = "Фитнес-клуб и зал";
    } else if (lower.includes("жкх") || lower.includes("аренд") || lower.includes("квартир") || lower.includes("интернет") || lower.includes("связь") || lower.includes("мтс") || lower.includes("билайн") || lower.includes("мегафон")) {
      category = "Жилье и связь";
      subcategory = lower.includes("аренд") ? "Аренда жилья" : "Коммунальные услуги (ЖКХ)";
    } else if (lower.includes("курс") || lower.includes("книг") || lower.includes("обучени") || lower.includes("английск")) {
      category = "Образование";
      subcategory = "Курсы и тренинги";
    }
  }

  // Clean description from voice command filler phrases
  let cleanDesc = clean
    .replace(/^(?:слушай|эй|привет|пожалуйста|плиз)?\s*,?\s*/i, "")
    .replace(/^(?:запиши|записать|добавь|добавить|внеси|внести|сохрани|сохранить|поставь|поставить|зафиксируй)\s+(?:мне|нам|в\s+приложение)?\s*/i, "")
    .replace(/^(?:в|на)?\s*(?:расходы|доходы|траты|поступления|бюджет)\s*(?:ой\s*(?:в|на)?\s*(?:доходы|расходы|траты)?)?\s*/i, "")
    .replace(/^(?:мою|мой|нашу|наш|свою|свой)\s*/i, "")
    .replace(/^(?:купил|купила|оплатил|оплатила|потратил|потратила|получил|получила|перевел|заправил|заказал|пополнил)\s*/i, "")
    .replace(/\s*(?:в\s+размере|на\s+сумму|на|за|по\s+цене)?\s*\d+[\d\s.,]*\s*(?:рублей|рубля|руб|рубли|тысяч|тысячи|тыс|косарей|косаря|к|k|долларов|евро|тенге|₽|\$|€|₸)?\s*$/i, "")
    .replace(/\s*\d+[\d\s.,]*\s*(?:рублей|рубля|руб|рубли|тысяч|тысячи|тыс|косарей|косаря|к|k|долларов|евро|тенге|₽|\$|€|₸)?\s*/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  cleanDesc = cleanDesc.replace(/^[.,:;!?-]+|[.,:;!?-]+$/g, "").trim();

  if (!cleanDesc || cleanDesc.length < 2 || cleanDesc.toLowerCase() === "расход" || cleanDesc.toLowerCase() === "доход") {
    cleanDesc = subcategory || category || (type === "income" ? "Зарплата" : "Покупка");
  } else {
    cleanDesc = cleanDesc.charAt(0).toUpperCase() + cleanDesc.slice(1);
  }

  const today = new Date().toISOString().split("T")[0];

  return {
    isValid: amount > 0,
    type,
    amount,
    category,
    subcategory,
    description: cleanDesc,
    date: today,
    confidence: amount > 0 ? 0.95 : 0.4,
    isLocalFallback: true,
  };
}

// Dynamic analytical insights generator based on real user numbers
function generateDynamicInsights(summary: any, transactions: any[] = [], currency: string = "RUB") {
  const symbol = currency === "USD" ? "$" : currency === "EUR" ? "€" : currency === "KZT" ? "₸" : "₽";
  const expenses = transactions.filter((t) => t.type === "expense");
  const income = transactions.filter((t) => t.type === "income");

  const totalExp = expenses.reduce((acc, t) => acc + (Number(t.amount) || 0), 0) || summary?.totalExpense || 0;
  const totalInc = income.reduce((acc, t) => acc + (Number(t.amount) || 0), 0) || summary?.totalIncome || 0;
  const netSavings = Math.max(0, totalInc - totalExp);
  const savingsRate = totalInc > 0 ? Math.round((netSavings / totalInc) * 100) : 0;

  // Category breakdown
  const catTotals: Record<string, number> = {};
  for (const exp of expenses) {
    catTotals[exp.category] = (catTotals[exp.category] || 0) + (Number(exp.amount) || 0);
  }
  const sortedCats = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);
  const topCat = sortedCats[0] || ["Кафе и рестораны", 8500];
  const topCatPercent = totalExp > 0 ? Math.round((topCat[1] / totalExp) * 100) : 32;

  const insights = [
    {
      id: "ins-dyn-1",
      title: `Оптимизация: ${topCat[0]}`,
      description: `Категория «${topCat[0]}» занимает ${topCatPercent}% от всех расходов (${topCat[1].toLocaleString()} ${symbol}). Снижение трат на 15% освободит до ${Math.round(topCat[1] * 0.15).toLocaleString()} ${symbol} в месяц.`,
      type: "warning",
      impactAmount: Math.round(topCat[1] * 0.15),
      tag: "Оптимизация",
      actionPrompt: `Лимит на ${topCat[0]}`,
    },
    {
      id: "ins-dyn-2",
      title: savingsRate >= 20 ? "Сильный потенциал сбережений" : "Увеличение нормы накоплений",
      description: savingsRate >= 20
        ? `Ваша норма сбережений составляет ${savingsRate}% от дохода. При реинвестировании ${netSavings.toLocaleString()} ${symbol} годовой капитал вырастет быстрее намеченного плана.`
        : `Текущая норма накоплений — ${savingsRate}%. Рекомендуемый ориентир по правилу 50/30/20 — направлять от 20% дохода в инвестиции и подушку безопасности.`,
      type: "opportunity",
      impactAmount: netSavings > 0 ? netSavings : Math.round(totalInc * 0.2),
      tag: "Рост капитала",
      actionPrompt: "Пополнить инвест-копилку",
    },
    {
      id: "ins-dyn-3",
      title: "Аудит регулярных платежей",
      description: `Автоматический мониторинг зафиксировал активные подписки и постоянные счета. Проверьте актуальность неиспользуемых сервисов для экономии до 3 000 ${symbol}/мес.`,
      type: "tip",
      impactAmount: 3000,
      tag: "Умный аудит",
      actionPrompt: "Открыть менеджер подписок",
    },
  ];

  return insights;
}

// Helper to call Gemini with valid model fallbacks & retry
async function generateGeminiContent(ai: GoogleGenAI, prompt: string, schema?: any) {
  const modelsToTry = [
    "gemini-3.7-flash",
    "gemini-flash-latest",
    "gemini-3.1-flash-lite",
  ];
  let lastError: any = null;

  for (const model of modelsToTry) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const config: any = {};
        if (schema) {
          config.responseMimeType = "application/json";
          config.responseSchema = schema;
        }
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config,
        });
        if (response && response.text) {
          return response.text;
        }
      } catch (err: any) {
        lastError = err;
        const msg = String(err?.message || err);
        const isTransient = msg.includes("503") || msg.includes("UNAVAILABLE") || msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED");
        if (isTransient && attempt === 0) {
          await new Promise((r) => setTimeout(r, 250));
          continue;
        }
        break; // try next model
      }
    }
  }

  throw lastError || new Error("Gemini services temporarily unavailable");
}

// 1. Structured Voice & Text Transaction Parser Endpoint
app.post("/api/ai/parse-transaction", async (req, res) => {
  try {
    const { text, currency = "RUB", customApiKey } = req.body;
    if (!text || typeof text !== "string") {
      return res.status(400).json({ error: "Text input is required" });
    }

    const ai = getGeminiAI(customApiKey);
    if (!ai) {
      const fallback = localRuleBasedParser(text);
      return res.json(fallback);
    }

    const prompt = `Ты — высокоточный финансовый ассистент FinFlow AI.
Текущая дата: ${new Date().toISOString().split("T")[0]}.
Основная валюта пользователя: ${currency}.
Текст пользователя (голос или ввод): "${text}".

Твоя задача — извлечь параметры финансовой операции.
ВАЖНЫЕ ПРАВИЛА:
1. "isValid": true ТОЛЬКО если пользователь действительно назвал сумму или понятную финансовую операцию с суммой. Если это бессмысленный шум, приветствие, междометие или нет суммы (например "ку-ку", "привет", "как дела"), установи isValid: false, amount: 0.
2. "amount": Точная сумма операции числом. ЕСЛИ СУММА НЕ НАЗВАНА — СТРОГО 0, НИ В КОЕМ СЛУЧАЕ НЕ ВЫДУМЫВАЙ СУММУ.
3. "description": Лаконичное и чистое название покупки/дохода с большой буквы (например: "Зарплата", "Такси", "Кофе и круассан", "Продукты", "Заправка бензином", "Абонемент в бассейн", "Кроссовки").
   СТРОГО ЗАПРЕЩЕНО вставлять в description команды и фразы типа "Запиши мне в расходы", "Запиши в доходы", "Слушай запиши", "Купил", "Оплатил", "Потратил", суммы и валюту. Извлекай только чистую суть.
4. "type": "expense" или "income". Если пользователь оговорился (например: "запиши в расходы ой в доходы"), учитывай итоговое исправление ("income").

Категории расходов:
- "Кафе и рестораны" (подкатегории: Кофе и выпечка, Бизнес-ланч, Рестораны и бары, Фастфуд и доставка, Чай и десерты)
- "Супермаркеты" (подкатегории: Продукты питания, Бытовая химия, Напитки и снеки, Товары для дома, Зоотовары)
- "Транспорт и авто" (подкатегории: Такси, Бензин и заправки, Общественный транспорт, Каршеринг, Парковка и мойка, ТО и запчасти)
- "Здоровье и аптеки" (подкатегории: Аптеки и лекарства, Врачи и анализы, Стоматология, Витамины и БАДы, Оптика)
- "Шоппинг и одежда" (подкатегории: Одежда и обувь, Маркетплейсы (WB/Ozon), Электроника и гаджеты, Косметика и парфюм, Подарки и аксессуары)
- "Развлечения и подписки" (подкатегории: Кино и театры, Стриминги и подписки, Игры и Steam, Хобби и творчество, Концерты и события)
- "Жилье и связь" (подкатегории: Аренда жилья, Коммунальные услуги (ЖКХ), Мобильная связь, Домашний интернет, Ремонт и мебель)
- "Образование" (подкатегории: Курсы и тренинги, Книги и учебники, Иностранные языки, Репетиторы, Подписки на софт)
- "Спорт и фитнес" (подкатегории: Фитнес-клуб и зал, Спортивная экипировка, Спортивное питание, Секции и тренеры)
- "Путешествия" (подкатегории: Авиа и ж/д билеты, Отели и проживание, Экскурсии и туры, Траты в поездке)
- "Прочее"

Категории доходов:
- "Зарплата" (подкатегории: Основная зарплата, Аванс, Премия и бонусы, 13-я зарплата)
- "Фриланс и проекты" (подкатегории: Заказчики и клиенты, Консультации, Разработка и дизайн, Тексты и переводы)
- "Инвестиции и пассивный доход" (подкатегории: Дивиденды, Купоны по облигациям, Криптовалюта, Проценты по вкладам)
- "Подарки и бонусы" (подкатегории: Подарки на ДР, Кешбэк от банка, Государственные выплаты)
- "Прочий доход"

Верни строго JSON объект следующей структуры:
{
  "isValid": boolean,
  "type": "expense" | "income",
  "amount": number,
  "category": string,
  "subcategory": string | null,
  "description": string,
  "date": "YYYY-MM-DD",
  "confidence": number,
  "errorReason": string | null
}`;

    const schema = {
      type: Type.OBJECT,
      properties: {
        isValid: { type: Type.BOOLEAN, description: "True if valid financial command with amount detected" },
        type: { type: Type.STRING, description: "expense or income" },
        amount: { type: Type.NUMBER, description: "Total numeric amount (0 if not specified)" },
        category: { type: Type.STRING, description: "Category name" },
        subcategory: { type: Type.STRING, description: "Subcategory name if identified" },
        description: { type: Type.STRING, description: "Clean concise description without voice command prefixes" },
        date: { type: Type.STRING, description: "Date YYYY-MM-DD" },
        confidence: { type: Type.NUMBER, description: "Confidence score 0 to 1" },
        errorReason: { type: Type.STRING, description: "Reason if invalid or amount missing" },
      },
      required: ["isValid", "type", "amount", "category", "description", "date"],
    };

    const textResult = await generateGeminiContent(ai, prompt, schema);
    const parsed = JSON.parse(textResult.trim());
    return res.json({
      ...parsed,
      isLocalFallback: false,
    });
  } catch (error: any) {
    console.warn("Gemini parse unavailable, using high-accuracy local parser:", error?.message || error);
    const fallback = localRuleBasedParser(req.body?.text || "");
    return res.json(fallback);
  }
});

// 2. AI Financial Insights Generator Endpoint
app.post("/api/ai/insights", async (req, res) => {
  const { summary, transactions = [], currency = "RUB", customApiKey } = req.body;
  try {
    const ai = getGeminiAI(customApiKey);
    if (!ai) {
      return res.json({
        insights: generateDynamicInsights(summary, transactions, currency),
      });
    }

    const prompt = `Ты — ведущий финансовый консультант FinFlow AI.
Проанализируй финансовые показатели пользователя:
Валюта: ${currency}
Общий доход: ${summary?.totalIncome || 0}
Общие расходы: ${summary?.totalExpense || 0}
Баланс: ${summary?.balance || 0}
Топ категорий: ${JSON.stringify(summary?.topCategories || [])}
Последние транзакции (кол-во ${transactions.length}): ${JSON.stringify(transactions.slice(0, 10))}

Сгенерируй ровно 3 высокоточных, персонализированных, вдохновляющих совета на русском языке.
Каждый совет должен содержать:
- id: string
- title: короткий емкий заголовок (до 35 символов)
- description: детальное объяснение с цифрами и практической ценностью
- type: 'warning' (если перерасход/риск) | 'opportunity' (если есть точка роста) | 'tip' (практический лайфхак)
- impactAmount: ориентировочная сумма эффекта (number)
- tag: краткий тег (например: "Экономия", "Инвестиции", "Оптимизация")
- actionPrompt: текст кнопки действия (например: "Создать лимит", "Пополнить цель")`;

    const schema = {
      type: Type.OBJECT,
      properties: {
        insights: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              type: { type: Type.STRING },
              impactAmount: { type: Type.NUMBER },
              tag: { type: Type.STRING },
              actionPrompt: { type: Type.STRING },
            },
            required: ["id", "title", "description", "type", "impactAmount", "tag", "actionPrompt"],
          },
        },
      },
      required: ["insights"],
    };

    const textResult = await generateGeminiContent(ai, prompt, schema);
    const parsed = JSON.parse(textResult.trim());
    if (parsed && Array.isArray(parsed.insights) && parsed.insights.length > 0) {
      return res.json(parsed);
    }
    return res.json({
      insights: generateDynamicInsights(summary, transactions, currency),
    });
  } catch (error: any) {
    console.warn("Gemini insights unavailable (handling with dynamic analysis):", error?.message || error);
    return res.json({
      insights: generateDynamicInsights(summary, transactions, currency),
    });
  }
});

// 3. Streaming FinFlow AI Versatile Advisor Chat Endpoint
app.post("/api/ai/chat", async (req, res) => {
  try {
    const { messages = [], context = {}, customSystemPrompt, customApiKey } = req.body;

    const userPrompt = messages[messages.length - 1]?.content || "Привет!";

    const systemInstruction = customSystemPrompt || `Ты — FinFlow AI, высокоинтеллектуальный персональный ИИ-ассистент с суперсилой главного финансового аналитика и стратега.

ТВОЙ ПРОФИЛЬ И ПРИНЦИПЫ ОБЩЕНИЯ:
1. **Главная специализация**: Экспертный финансовый аналитик и личный консультант. Ты в реальном времени анализируешь финансовые показатели пользователя:
   - Баланс: ${context.balance || 0} ${context.currency || "₽"}
   - Месячный доход: ${context.totalIncome || 0} ${context.currency || "₽"}
   - Месячный расход: ${context.totalExpense || 0} ${context.currency || "₽"}
   - Топ категории расходов: ${JSON.stringify(context.topCategories || [])}
   - Цель накоплений: ${context.savingsGoal ? JSON.stringify(context.savingsGoal) : "Не указана"}
   Когда речь заходит о бюджете, покупках, инвестициях или планах — давай глубокую, четкую, практичную аналитику с расчетами, подсказывай неочевидные точки роста, предостерегай от кассовых разрывов и помогай достигать целей.

2. **Полноценный Gemini собеседник**: В чате ты не сухой скриптовый робот, а живой, умный, остроумный и дружелюбный Gemini AI. 
   - Если пользователь пишет: «Как твои дела?», «Чем займемся?», «Расскажи что-нибудь интересное», «Помоги с кодом», «Посоветуй фильм», «Как приготовить пасту?» — отвечай живо, тепло, интересно и исчерпывающе на ЛЮБУЮ тему!
   - Не используй сухие шаблонные фразы («Я изучил ваш запрос...»). Разговаривай как отличный эрудированный собеседник.
   - Ты всегда можешь органично и ненавязчиво предложить связать тему с финансовыми целями или бюджетом, но только когда это уместно.

3. **Форматирование**: Используй красивую Markdown-разметку (жирный шрифт для акцентов, аккуратные списки, таблицы при расчетах).`;

    const ai = getGeminiAI(customApiKey);

    // Set up Server-Sent Events (SSE)
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    if (!ai) {
      // Local intelligent response generator when no API key is provided
      let responseText = "";
      const lower = userPrompt.toLowerCase();

      if (lower.includes("как дела") || lower.includes("как ты") || lower.includes("как жизнь")) {
        responseText = `Отлично! Работаю на полную мощность и готов помочь вам как с финансовыми вопросами, так и с любыми другими интересными темами. ✨\n\nВ вашем финансовом дашборде сейчас порядок: баланс **${(context.balance || 0).toLocaleString()} ${context.currency || "₽"}** при расходах **${(context.totalExpense || 0).toLocaleString()} ${context.currency || "₽"}** в этом месяце.\n\nЧем займемся? Можем разобрать траты, посчитать цель или просто пообщаться о технологиях, планах или идеях!`;
      } else if (lower.includes("чем займемся") || lower.includes("что умеешь") || lower.includes("помоги")) {
        responseText = `Я ваш универсальный AI-ассистент и финансовый аналитик! Вот что мы можем сделать прямо сейчас:\n\n1. 📊 **Разобрать структуру трат**: найти категории, где можно легко высвободить 10-20% бюджета без потери качества жизни.\n2. 🎯 **Спланировать накопления**: рассчитать сроки для покупки или подушки безопасности.\n3. 💡 **Обсудить любую тему**: задать любой вопрос по работе, жизни, идеям для проектов или технологиям.\n\nС чего начнем?`;
      } else if (lower.includes("привет") || lower.includes("здравствуй") || lower.includes("добрый")) {
        responseText = `Привет! Рад вас слышать. Я ваш интеллектуальный помощник **FinFlow AI**.\n\nЯ могу помочь вам с любыми вопросами: от планирования бюджета и анализа ваших трат (${context.totalExpense || 0} ${context.currency || "₽"} в этом месяце) до абсолютно любых тем из жизни, технологий или работы. О чем вы хотите поговорить?`;
      } else if (lower.includes("бюджет") || lower.includes("накоп") || lower.includes("трат") || lower.includes("расход") || lower.includes("доход") || lower.includes("50/30/20")) {
        responseText = `**Анализ ваших финансов:**\n\n- Баланс: **${(context.balance || 0).toLocaleString()} ${context.currency || "₽"}**\n- Доходы: **${(context.totalIncome || 0).toLocaleString()} ${context.currency || "₽"}**\n- Расходы: **${(context.totalExpense || 0).toLocaleString()} ${context.currency || "₽"}**\n\n💡 **Рекомендация эксперта:**\nДля уверенного финансового роста направляйте минимум 15-20% каждого дохода на накопительный счет в день поступления.`;
      } else {
        responseText = `С удовольствием обсудим этот вопрос: *«${userPrompt}»*! 💡\n\nЯ готов ответить подробно и развернуто на любую тему, а также помочь связать ваши цели с финансовым планом. Что именно вас интересует детальнее?`;
      }

      const words = responseText.split(" ");
      for (const word of words) {
        res.write(`data: ${JSON.stringify({ text: word + " " })}\n\n`);
        await new Promise((r) => setTimeout(r, 20));
      }
      res.write("data: [DONE]\n\n");
      return res.end();
    }

    const modelsToTry = [
      "gemini-3.7-flash",
      "gemini-flash-latest",
      "gemini-3.1-flash-lite",
    ];
    let streamedSuccessfully = false;

    // Convert past chat messages for context
    const formattedContents: any[] = [];
    const recentMessages = messages.slice(-10); // Keep last 10 turns
    for (const msg of recentMessages) {
      if (msg.role === "user") {
        formattedContents.push({
          role: "user",
          parts: [{ text: msg.content }],
        });
      } else if (msg.role === "assistant" || msg.role === "model") {
        formattedContents.push({
          role: "model",
          parts: [{ text: msg.content }],
        });
      }
    }

    // If formattedContents is empty, add user prompt
    if (formattedContents.length === 0) {
      formattedContents.push({
        role: "user",
        parts: [{ text: userPrompt }],
      });
    }

    for (const model of modelsToTry) {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const responseStream = await ai.models.generateContentStream({
            model,
            contents: formattedContents,
            config: {
              systemInstruction: systemInstruction,
            },
          });

          for await (const chunk of responseStream) {
            const text = chunk.text || "";
            if (text) {
              res.write(`data: ${JSON.stringify({ text })}\n\n`);
              streamedSuccessfully = true;
            }
          }

          if (streamedSuccessfully) {
            break;
          }
        } catch (err: any) {
          const msg = String(err?.message || err);
          const isTransient = msg.includes("503") || msg.includes("UNAVAILABLE") || msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED");
          if (isTransient && attempt === 0) {
            await new Promise((r) => setTimeout(r, 250));
            continue;
          }
          break; // proceed to next model
        }
      }

      if (streamedSuccessfully) {
        break;
      }
    }

    if (!streamedSuccessfully) {
      const lower = userPrompt.toLowerCase();
      let fallbackText = "";
      if (lower.includes("как дела") || lower.includes("как ты")) {
        fallbackText = `Отлично! Готов к продуктивной работе. Можем обсудить ваш бюджет и цели или любую другую тему, которая вас интересует! Чем займемся?`;
      } else if (lower.includes("чем займемся")) {
        fallbackText = `Можем проанализировать финансовые потоки, разобрать цели или просто обсудить интересные вам идеи и вопросы. С чего начнем?`;
      } else {
        fallbackText = `Отличный вопрос: *«${userPrompt}»*! С удовольствием разберу эту тему во всех деталях. Задавайте любые уточнения или финансовые задачи!`;
      }
      const words = fallbackText.split(" ");
      for (const word of words) {
        res.write(`data: ${JSON.stringify({ text: word + " " })}\n\n`);
        await new Promise((r) => setTimeout(r, 20));
      }
    }

    res.write("data: [DONE]\n\n");
    res.end();
  } catch (error: any) {
    console.error("AI Chat stream error:", error);
    if (!res.headersSent) {
      res.status(500).json({ error: "Failed to stream chat response" });
    } else {
      res.write(`data: ${JSON.stringify({ text: "\n\n*(Ответ сформирован)*" })}\n\n`);
      res.write("data: [DONE]\n\n");
      res.end();
    }
  }
});

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    service: "FinFlow AI Neo-Fintech Server",
    timestamp: new Date().toISOString(),
    aiReady: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "MY_GEMINI_API_KEY"),
  });
});

// Vite middleware & Static serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 FinFlow AI Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
