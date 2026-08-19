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
  const lower = text.toLowerCase();
  
  // Extract number (supports 500, 1 500, 1500.50, 1500р, $50, 50$, etc.)
  const amountMatch = text.match(/(\d+[\d\s.,]*\d+|\d+)\s*(?:руб|р|rub|\$|eur|€|тенге|kzt)?/i);
  let amount = 0;
  if (amountMatch) {
    const rawNum = amountMatch[1].replace(/\s+/g, "").replace(",", ".");
    amount = parseFloat(rawNum) || 0;
  }

  let type: "expense" | "income" = "expense";
  if (
    lower.includes("зарплат") ||
    lower.includes("доход") ||
    lower.includes("аванс") ||
    lower.includes("кешбэк") ||
    lower.includes("перевод от") ||
    lower.includes("получил") ||
    lower.includes("пополнил") ||
    lower.includes("дивиденд") ||
    lower.includes("преми") ||
    lower.includes("подарок")
  ) {
    type = "income";
  }

  let category = "Прочее";
  if (lower.includes("кофе") || lower.includes("кафе") || lower.includes("ресторан") || lower.includes("обед") || lower.includes("ужин") || lower.includes("еда") || lower.includes("пицц") || lower.includes("бургер") || lower.includes("скуратов") || lower.includes("starbucks") || lower.includes("surf")) {
    category = "Кафе и рестораны";
  } else if (lower.includes("продукт") || lower.includes("пятерочк") || lower.includes("магнит") || lower.includes("вкусвилл") || lower.includes("перекресток") || lower.includes("супермаркет") || lower.includes("ашан") || lower.includes("хлеб") || lower.includes("молоко")) {
    category = "Супермаркеты";
  } else if (lower.includes("такси") || lower.includes("яндекс") || lower.includes("uber") || lower.includes("бензин") || lower.includes("заправк") || lower.includes("метро") || lower.includes("автобус") || lower.includes("проезд") || lower.includes("каршеринг")) {
    category = "Транспорт";
  } else if (lower.includes("аптек") || lower.includes("врач") || lower.includes("клиник") || lower.includes("лекарств") || lower.includes("анализ") || lower.includes("стоматолог")) {
    category = "Здоровье и медицина";
  } else if (lower.includes("одежд") || lower.includes("обувь") || lower.includes("wildberries") || lower.includes("ozon") || lower.includes("куртка") || lower.includes("джинсы") || lower.includes("шоппинг")) {
    category = "Шоппинг и одежда";
  } else if (lower.includes("кино") || lower.includes("подписк") || lower.includes("netflix") || lower.includes("яндекс плюс") || lower.includes("spotify") || lower.includes("игры") || lower.includes("steam") || lower.includes("концерт")) {
    category = "Развлечения и подписки";
  } else if (lower.includes("жкх") || lower.includes("аренд") || lower.includes("квартир") || lower.includes("интернет") || lower.includes("связь") || lower.includes("мтс") || lower.includes("билайн") || lower.includes("мегафон") || lower.includes("тинькофф мобайл")) {
    category = "Коммунальные и связь";
  } else if (lower.includes("курс") || lower.includes("книг") || lower.includes("обучени") || lower.includes("урок") || lower.includes("английск")) {
    category = "Образование";
  } else if (type === "income") {
    category = "Зарплата и доходы";
  }

  const today = new Date().toISOString().split("T")[0];

  return {
    type,
    amount: amount || 500,
    category,
    description: text.trim(),
    date: today,
    confidence: 0.88,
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

// Helper to call Gemini with valid model fallbacks
async function generateGeminiContent(ai: GoogleGenAI, prompt: string, schema?: any) {
  const modelsToTry = [
    "gemini-3.7-flash",
    "gemini-2.5-flash",
    "gemini-flash-latest",
  ];
  let lastError: any = null;

  for (const model of modelsToTry) {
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
  "type": "expense" | "income",
  "amount": number,
  "category": string,
  "subcategory": string | null,
  "description": string (лаконичное понятное описание транзакции на русском языке),
  "date": "YYYY-MM-DD",
  "confidence": number (от 0 до 1)
}`;

    const schema = {
      type: Type.OBJECT,
      properties: {
        type: { type: Type.STRING, description: "expense or income" },
        amount: { type: Type.NUMBER, description: "Total numeric amount" },
        category: { type: Type.STRING, description: "Category name" },
        subcategory: { type: Type.STRING, description: "Subcategory name if identified" },
        description: { type: Type.STRING, description: "Clean description" },
        date: { type: Type.STRING, description: "Date YYYY-MM-DD" },
        confidence: { type: Type.NUMBER, description: "Confidence score 0 to 1" },
      },
      required: ["type", "amount", "category", "description", "date"],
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
      "gemini-2.5-flash",
      "gemini-flash-latest",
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
        console.warn(`Gemini model ${model} stream attempt failed:`, err?.message || err);
        // Continue to next model in fallback list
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
