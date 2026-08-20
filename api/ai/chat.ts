import type { IncomingMessage, ServerResponse } from "http";
import { GoogleGenAI } from "@google/genai";

// Helper to read JSON request body in Node/Vercel serverless
async function parseJsonBody(req: IncomingMessage): Promise<any> {
  if ((req as any).body && typeof (req as any).body === "object") {
    return (req as any).body;
  }
  return new Promise((resolve) => {
    let data = "";
    req.on("data", (chunk) => {
      data += chunk;
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(data || "{}"));
      } catch {
        resolve({});
      }
    });
  });
}

const getGeminiAI = (customKey?: string) => {
  const apiKey =
    customKey ||
    process.env.GEMINI_API_KEY ||
    process.env.VITE_GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || !apiKey.trim()) {
    return null;
  }
  return new GoogleGenAI({ apiKey: apiKey.trim() });
};

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== "POST") {
    res.statusCode = 405;
    res.end("Method Not Allowed");
    return;
  }

  try {
    const body = await parseJsonBody(req);
    const { messages = [], context = {}, customSystemPrompt, customApiKey } = body;
    const userPrompt = messages[messages.length - 1]?.content || "Привет!";

    const systemInstruction =
      customSystemPrompt ||
      `Ты — FinFlow AI, высокоинтеллектуальный персональный ИИ-ассистент с суперсилой главного финансового аналитика и стратега.

ТВОЙ ПРОФИЛЬ И ПРИНЦИПЫ ОБЩЕНИЯ:
1. **Главная специализация**: Экспертный финансовый аналитик и личный консультант. Ты в реальном времени анализируешь финансовые показатели пользователя:
   - Баланс: ${context.balance || 0} ${context.currency || "₽"}
   - Месячный доход: ${context.totalIncome || 0} ${context.currency || "₽"}
   - Месячный расход: ${context.totalExpense || 0} ${context.currency || "₽"}
   - Топ категории расходов: ${JSON.stringify(context.topCategories || [])}
   - Цель накоплений: ${context.savingsGoal ? JSON.stringify(context.savingsGoal) : "Не указана"}
   Давай глубокую, четкую, практичную аналитику с расчетами, подсказывай неочевидные точки роста.

2. **Полноценный Gemini собеседник**: В чате ты живой, умный, остроумный и дружелюбный Gemini AI. 
   - Если пользователь пишет на любые другие темы («Как твои дела?», «Помоги с кодом», «Расскажи о жизни») — отвечай живо, тепло, интересно и исчерпывающе на ЛЮБУЮ тему!
   - Разговаривай как отличный эрудированный собеседник.

3. **Форматирование**: Используй красивую Markdown-разметку (жирный шрифт, списки, таблицы).`;

    const ai = getGeminiAI(customApiKey);

    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("Access-Control-Allow-Origin", "*");

    if (!ai) {
      // Local fallback generator
      const fallbackText = `Здравствуйте! Я ваш финансовый помощник FinFlow AI. Текущий баланс: **${(context.balance || 0).toLocaleString()} ${context.currency || "₽"}**.\n\nДля включения живого Gemini AI укажите GEMINI_API_KEY в настройках Vercel или в разделе «Настройки» приложения.`;
      res.write(`data: ${JSON.stringify({ text: fallbackText })}\n\n`);
      res.write("data: [DONE]\n\n");
      res.end();
      return;
    }

    const modelsToTry = [
      "gemini-3.1-flash-lite",
      "gemini-flash-latest",
      "gemini-3.7-flash",
    ];

    const formattedContents: any[] = [];
    const recentMessages = messages.slice(-10);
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

    if (formattedContents.length === 0) {
      formattedContents.push({
        role: "user",
        parts: [{ text: userPrompt }],
      });
    }

    let streamedSuccessfully = false;

    for (const model of modelsToTry) {
      try {
        const responseStream = await ai.models.generateContentStream({
          model,
          contents: formattedContents,
          config: {
            systemInstruction,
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
        console.warn(`Model ${model} failed in Vercel function:`, err?.message || err);
      }
    }

    res.write("data: [DONE]\n\n");
    res.end();
  } catch (error: any) {
    console.error("Vercel AI Chat function error:", error);
    res.write(`data: ${JSON.stringify({ text: "Произошла ошибка при обработке запроса." })}\n\n`);
    res.write("data: [DONE]\n\n");
    res.end();
  }
}
