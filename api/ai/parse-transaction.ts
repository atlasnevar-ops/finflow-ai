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

function localRuleBasedParser(text: string) {
  const clean = text.trim();
  const lower = clean.toLowerCase();

  let amount = 0;
  const numMatches = Array.from(lower.matchAll(/(\d+[\d\s.,]*\d+|\d+)/g));
  for (const match of numMatches) {
    const raw = match[1].replace(/\s+/g, "").replace(",", ".");
    const val = parseFloat(raw);
    if (!isNaN(val) && val > 0) {
      amount = val;
      break;
    }
  }

  let type: "expense" | "income" = "expense";
  if (lower.includes("доход") || lower.includes("зарплат") || lower.includes("аванс") || lower.includes("перевод")) {
    type = "income";
  }

  let category = type === "income" ? "Зарплата" : "Прочее";
  if (lower.includes("кофе") || lower.includes("кафе") || lower.includes("ресторан") || lower.includes("еда")) {
    category = "Кафе и рестораны";
  } else if (lower.includes("продукт") || lower.includes("магазин") || lower.includes("пятерочк")) {
    category = "Супермаркеты";
  } else if (lower.includes("такси") || lower.includes("бензин") || lower.includes("транспорт")) {
    category = "Транспорт и авто";
  } else if (lower.includes("аптек") || lower.includes("врач")) {
    category = "Здоровье и аптеки";
  }

  const cleanDesc = clean.length > 0 ? clean.charAt(0).toUpperCase() + clean.slice(1) : "Операция";

  return {
    isValid: amount > 0,
    type,
    amount,
    category,
    description: cleanDesc,
    date: new Date().toISOString().split("T")[0],
    confidence: amount > 0 ? 0.9 : 0.3,
    isLocalFallback: true,
  };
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
    const { text, currency = "RUB", customApiKey } = body;

    if (!text || typeof text !== "string") {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: "Text is required" }));
      return;
    }

    const ai = getGeminiAI(customApiKey);
    if (!ai) {
      res.statusCode = 200;
      res.end(JSON.stringify(localRuleBasedParser(text)));
      return;
    }

    const prompt = `Ты — финансовый ассистент FinFlow AI.
Текущая дата: ${new Date().toISOString().split("T")[0]}.
Валюта: ${currency}.
Текст: "${text}".

Извлеки параметры операции и верни строго JSON:
- isValid: boolean (true только если есть сумма)
- type: "expense" | "income"
- amount: number
- category: string
- subcategory: string | null
- description: string (лаконичное название)
- date: "YYYY-MM-DD"
- confidence: number (0..1)`;

    const schema = {
      type: Type.OBJECT,
      properties: {
        isValid: { type: Type.BOOLEAN },
        type: { type: Type.STRING },
        amount: { type: Type.NUMBER },
        category: { type: Type.STRING },
        subcategory: { type: Type.STRING },
        description: { type: Type.STRING },
        date: { type: Type.STRING },
        confidence: { type: Type.NUMBER },
      },
      required: ["isValid", "type", "amount", "category", "description", "date"],
    };

    const models = ["gemini-3.1-flash-lite", "gemini-flash-latest", "gemini-3.7-flash"];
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
        // try next
      }
    }

    if (resultText) {
      const parsed = JSON.parse(resultText.trim());
      res.statusCode = 200;
      res.end(JSON.stringify({ ...parsed, isLocalFallback: false }));
      return;
    }

    res.statusCode = 200;
    res.end(JSON.stringify(localRuleBasedParser(text)));
  } catch (error: any) {
    res.statusCode = 200;
    res.end(JSON.stringify(localRuleBasedParser("")));
  }
}
