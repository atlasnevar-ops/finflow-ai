import type { IncomingMessage, ServerResponse } from "http";
import { GoogleGenAI, Type } from "@google/genai";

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

function generateDynamicInsights(summary: any, transactions: any[] = [], currency: string = "RUB") {
  const symbol = currency === "USD" ? "$" : currency === "EUR" ? "€" : currency === "KZT" ? "₸" : "₽";
  const totalExp = summary?.totalExpense || 0;
  const totalInc = summary?.totalIncome || 0;
  const netSavings = Math.max(0, totalInc - totalExp);

  return [
    {
      id: "ins-1",
      title: "Анализ бюджета и структуры трат",
      description: `Текущий баланс составляет ${(summary?.balance || 0).toLocaleString()} ${symbol}. Рациональное планирование расходов позволит высвободить до 15% ежемесячно.`,
      type: "tip",
      impactAmount: Math.round(totalExp * 0.15),
      tag: "Оптимизация",
      actionPrompt: "Создать лимит бюджета",
    },
    {
      id: "ins-2",
      title: "Формирование капитала",
      description: `Регулярное пополнение копилки или инвестиций на ${Math.round(totalInc * 0.1).toLocaleString()} ${symbol} в месяц ускорит достижение целей.`,
      type: "opportunity",
      impactAmount: Math.round(totalInc * 0.1),
      tag: "Рост капитала",
      actionPrompt: "Пополнить инвест-копилку",
    },
    {
      id: "ins-3",
      title: "Регулярный финансовый аудит",
      description: "Проверьте активные подписки и регулярные платежи для устранения лишних списаний.",
      type: "warning",
      impactAmount: 1500,
      tag: "Аудит",
      actionPrompt: "Открыть менеджер подписок",
    },
  ];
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
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Access-Control-Allow-Origin", "*");

  if (req.method !== "POST") {
    res.statusCode = 405;
    res.end(JSON.stringify({ error: "Method Not Allowed" }));
    return;
  }

  try {
    const body = await parseJsonBody(req);
    const { summary, transactions = [], currency = "RUB", customApiKey } = body;

    const ai = getGeminiAI(customApiKey);
    if (!ai) {
      res.statusCode = 200;
      res.end(JSON.stringify({ insights: generateDynamicInsights(summary, transactions, currency) }));
      return;
    }

    const prompt = `Ты — ведущий финансовый консультант FinFlow AI.
Проанализируй финансовые показатели пользователя:
Валюта: ${currency}
Общий доход: ${summary?.totalIncome || 0}
Общие расходы: ${summary?.totalExpense || 0}
Баланс: ${summary?.balance || 0}
Последние транзакции (${transactions.length} шт): ${JSON.stringify(transactions.slice(0, 8))}

Сгенерируй ровно 3 точных и вдохновляющих совета на русском языке.`;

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

    const models = ["gemini-3.7-flash", "gemini-flash-latest", "gemini-3.1-flash-lite"];
    let resultText = "";

    for (const model of models) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            responseSchema: schema,
          },
        });
        if (response && response.text) {
          resultText = response.text;
          break;
        }
      } catch (e) {
        // try next model
      }
    }

    if (resultText) {
      const parsed = JSON.parse(resultText.trim());
      if (parsed && Array.isArray(parsed.insights) && parsed.insights.length > 0) {
        res.statusCode = 200;
        res.end(JSON.stringify(parsed));
        return;
      }
    }

    res.statusCode = 200;
    res.end(JSON.stringify({ insights: generateDynamicInsights(summary, transactions, currency) }));
  } catch (error: any) {
    res.statusCode = 200;
    res.end(JSON.stringify({ insights: generateDynamicInsights({}, [], "RUB") }));
  }
}
