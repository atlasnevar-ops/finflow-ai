import { GoogleGenAI, Type } from "@google/genai";

export function getClientGeminiAI(customKey?: string): GoogleGenAI | null {
  const envKey = typeof import.meta !== "undefined" ? (import.meta as any).env?.VITE_GEMINI_API_KEY : undefined;
  const key = customKey || localStorage.getItem("finflow_custom_gemini_key") || envKey;
  if (!key || key === "MY_GEMINI_API_KEY" || !key.trim()) {
    return null;
  }
  try {
    return new GoogleGenAI({ apiKey: key.trim() });
  } catch {
    return null;
  }
}

export async function testGeminiApiKey(key: string): Promise<{ success: boolean; message: string }> {
  if (!key || !key.trim()) {
    return { success: false, message: "Введите ключ API" };
  }
  try {
    const ai = new GoogleGenAI({ apiKey: key.trim() });
    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-lite",
      contents: "Ответь одним словом 'OK'",
    });
    if (response && response.text) {
      return { success: true, message: "Ключ успешно проверен! Gemini AI подключен." };
    }
    return { success: false, message: "Не удалось получить ответ от модели" };
  } catch (err: any) {
    const msg = err?.message || String(err);
    if (msg.includes("API_KEY_INVALID") || msg.includes("key not valid")) {
      return { success: false, message: "Неверный API-ключ Gemini. Проверьте правильность вставки." };
    }
    return { success: false, message: `Ошибка проверки: ${msg}` };
  }
}

export async function* streamGeminiDirect(
  promptOrMessages: string | Array<{ role: string; content: string }>,
  systemInstruction: string,
  customKey?: string
): AsyncGenerator<string, void, unknown> {
  const ai = getClientGeminiAI(customKey);
  if (!ai) {
    throw new Error("No Gemini client key configured");
  }

  const models = [
    "gemini-3.1-flash-lite",
    "gemini-flash-latest",
    "gemini-3.7-flash",
  ];
  let lastError: any = null;

  // Format contents
  let contents: any[] = [];
  if (Array.isArray(promptOrMessages)) {
    for (const msg of promptOrMessages) {
      contents.push({
        role: msg.role === "assistant" || msg.role === "model" ? "model" : "user",
        parts: [{ text: msg.content }],
      });
    }
  } else {
    contents = [
      {
        role: "user",
        parts: [{ text: promptOrMessages }],
      },
    ];
  }

  for (const model of models) {
    try {
      const responseStream = await ai.models.generateContentStream({
        model,
        contents,
        config: {
          systemInstruction,
        },
      });

      for await (const chunk of responseStream) {
        if (chunk.text) {
          yield chunk.text;
        }
      }
      return;
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error("Direct Gemini streaming failed");
}

export async function parseTransactionDirect(
  text: string,
  currency: string = "RUB",
  customKey?: string
): Promise<any | null> {
  const ai = getClientGeminiAI(customKey);
  if (!ai) return null;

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
        return JSON.parse(response.text.trim());
      }
    } catch {
      // try next
    }
  }
  return null;
}


