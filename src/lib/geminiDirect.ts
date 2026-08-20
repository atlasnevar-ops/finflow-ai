import { GoogleGenAI } from "@google/genai";

export function getClientGeminiAI(customKey?: string): GoogleGenAI | null {
  const envKey = typeof import.meta !== "undefined" ? (import.meta as any).env?.VITE_GEMINI_API_KEY : undefined;
  const key = customKey || localStorage.getItem("finflow_custom_gemini_key") || envKey;
  if (!key || key === "MY_GEMINI_API_KEY") {
    return null;
  }
  try {
    return new GoogleGenAI({ apiKey: key });
  } catch {
    return null;
  }
}

export async function* streamGeminiDirect(
  prompt: string,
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

  for (const model of models) {
    try {
      const responseStream = await ai.models.generateContentStream({
        model,
        contents: [
          {
            role: "user",
            parts: [{ text: `[Инструкция советника: ${systemInstruction}]\n\nЗапрос пользователя: ${prompt}` }],
          },
        ],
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
