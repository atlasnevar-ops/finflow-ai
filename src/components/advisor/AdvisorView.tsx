import React, { useState, useRef, useEffect } from "react";
import { ChatMessage } from "../../types";
import {
  Bot,
  Send,
  Sparkles,
  Loader2,
  Calculator,
  ArrowRight,
  RotateCcw,
  AlertCircle,
  X,
} from "lucide-react";
import { formatMoney } from "../../lib/currencies";
import { loadChatHistory, saveChatHistory, clearChatHistory } from "../../lib/storage";
import { generateSmartFinancialAdvice } from "../../lib/advisorFallback";
import { streamGeminiDirect, getClientGeminiAI } from "../../lib/geminiDirect";

interface AdvisorViewProps {
  financialContext: any;
  currency: string;
  initialPrompt?: string;
  onClearInitialPrompt?: () => void;
  userId?: string;
}

export const AdvisorView: React.FC<AdvisorViewProps> = ({
  financialContext,
  currency,
  initialPrompt,
  onClearInitialPrompt,
  userId,
}) => {
  const getWelcomeMessage = (): ChatMessage => ({
    id: "adv-welcome",
    role: "assistant",
    content: `Здравствуйте! Я **FinFlow AI** — ваш персональный финансовый архитектор.

Я проанализировал ваши текущие финансовые потоки:
- Совокупный баланс: **${formatMoney(financialContext.balance || 0, currency, false)}**
- Норма сбережений: **${
      financialContext.totalIncome > 0
        ? Math.max(0, Math.round(
            ((financialContext.totalIncome - financialContext.totalExpense) /
              financialContext.totalIncome) *
              100
          ))
        : 0
    }%**

Чем я могу помочь вам сегодня? Вы можете спросить о сокращении расходов, планировании крупных покупок, правиле 50/30/20 или инвестициях.`,
    timestamp: "только что",
  });

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = loadChatHistory(userId);
    if (saved && saved.length > 0) return saved;
    return [getWelcomeMessage()];
  });

  useEffect(() => {
    const saved = loadChatHistory(userId);
    if (saved && saved.length > 0) {
      setMessages(saved);
    } else {
      setMessages([getWelcomeMessage()]);
    }
  }, [userId]);

  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scenarioPresets = [
    {
      id: "sc-coffee",
      title: "Экономия на кафе и ресторанах",
      prompt: "Рассчитай, сколько денег я накоплю за 5 лет с доходностью 12% годовых, если сокращу траты на кофе и рестораны на 30%?",
    },
    {
      id: "sc-cushion",
      title: "Расчет подушки на 6 месяцев",
      prompt: "Каков должен быть идеальный размер моей финансовой подушки безопасности на 6 месяцев с учетом моих средних трат?",
    },
    {
      id: "sc-car",
      title: "Покупка авто vs Инвестиции",
      prompt: "Сравни: взять автомобиль за 2 500 000 ₽ в кредит или инвестировать эту сумму в индексный фонд на 3 года?",
    },
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isStreaming]);

  // Persist messages whenever they change
  useEffect(() => {
    if (messages.length > 0) {
      saveChatHistory(messages, userId);
    }
  }, [messages, userId]);

  const streamFallbackResponse = async (assistantMsgId: string, query: string) => {
    const adviceText = generateSmartFinancialAdvice(query, {
      ...financialContext,
      currency,
    });
    const words = adviceText.split(" ");
    let accumulated = "";
    for (const word of words) {
      accumulated += (accumulated ? " " : "") + word;
      setMessages((prev) => {
        const nextMsgs = prev.map((m) => (m.id === assistantMsgId ? { ...m, content: accumulated } : m));
        saveChatHistory(nextMsgs, userId);
        return nextMsgs;
      });
      await new Promise((r) => setTimeout(r, 20));
    }
  };

  const handleSend = async (customPrompt?: string) => {
    const query = customPrompt || input;
    if (!query.trim() || isStreaming) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: query.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const assistantMsgId = `asst-${Date.now()}`;
    const assistantMsg: ChatMessage = {
      id: assistantMsgId,
      role: "assistant",
      content: "",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const updated = [...messages, userMsg];
    setMessages([...updated, assistantMsg]);
    setInput("");
    setIsStreaming(true);

    try {
      const customPromptText = localStorage.getItem("finflow_admin_system_prompt") || undefined;
      const systemInstruction = customPromptText || `Ты — FinFlow AI, высокоинтеллектуальный персональный ИИ-ассистент с суперсилой главного финансового аналитика и стратега.
Твоя главная экспертная задача — анализировать финансовый дашборд пользователя:
- Валюта: ${currency}
- Баланс: ${financialContext?.balance || 0}
- Доходы: ${financialContext?.totalIncome || 0}
- Расходы: ${financialContext?.totalExpense || 0}
- Топ категории: ${JSON.stringify(financialContext?.topCategories || [])}
- Цель: ${financialContext?.savingsGoal ? JSON.stringify(financialContext?.savingsGoal) : "Не указана"}

При этом в диалоге ты ведешь себя как полноценный, эрудированный, остроумный и живой Gemini AI:
- Если пользователь пишет на любые жизненные или общие темы («Как дела?», «Чем займемся?», «Посоветуй фильм», «Помоги с кодом», любые вопросы по жизни, науке, работе или учебе) — отвечай полно, живо, тепло и содержательно без шаблонных заготовок.
- Если вопрос касается финансов, трат или планирования — давай точные, глубокие расчеты и практичные советы по оптимизации бюджета.
- Используй Markdown для красивого оформления.`;

      let streamed = "";

      const customApiKey = localStorage.getItem("finflow_custom_gemini_key") || undefined;

      // 1. Try Direct Gemini SDK on client if key is configured
      if (getClientGeminiAI(customApiKey)) {
        try {
          for await (const chunk of streamGeminiDirect(updated, systemInstruction, customApiKey)) {
            streamed += chunk;
            setMessages((prev) => {
              const nextMsgs = prev.map((m) => (m.id === assistantMsgId ? { ...m, content: streamed } : m));
              saveChatHistory(nextMsgs, userId);
              return nextMsgs;
            });
          }
        } catch (directErr) {
          console.warn("Direct client Gemini failed, falling back to server:", directErr);
        }
      }

      // 2. Try Server API if not yet streamed
      if (!streamed.trim()) {
        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: updated,
            context: financialContext,
            customSystemPrompt: customPromptText,
            customApiKey,
          }),
        });

        if (res.ok && res.body) {
          const reader = res.body.getReader();
          const decoder = new TextDecoder();

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split("\n");
            for (const line of lines) {
              if (line.startsWith("data: ")) {
                const dataStr = line.replace("data: ", "").trim();
                if (dataStr === "[DONE]") break;
                try {
                  const obj = JSON.parse(dataStr);
                  if (obj.text) {
                    streamed += obj.text;
                    setMessages((prev) => {
                      const nextMsgs = prev.map((m) => (m.id === assistantMsgId ? { ...m, content: streamed } : m));
                      saveChatHistory(nextMsgs, userId);
                      return nextMsgs;
                    });
                  }
                } catch {
                  // ignore parse errors
                }
              }
            }
          }
        }
      }

      // 3. If neither produced text, stream high-precision mathematical financial advice
      if (!streamed.trim()) {
        await streamFallbackResponse(assistantMsgId, query);
      }
    } catch (e) {
      console.warn("AI Chat stream unavailable, activating smart client advisor:", e);
      await streamFallbackResponse(assistantMsgId, query);
    } finally {
      setIsStreaming(false);
    }
  };

  // Auto-send if initialPrompt was passed from Dashboard Insights click
  useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      handleSend(initialPrompt);
      if (onClearInitialPrompt) {
        onClearInitialPrompt();
      }
    }
  }, [initialPrompt]);

  const confirmClearHistory = () => {
    clearChatHistory(userId);
    const fresh = [getWelcomeMessage()];
    setMessages(fresh);
    saveChatHistory(fresh, userId);
    setShowClearConfirm(false);
  };

  return (
    <div className="space-y-6 pb-24 lg:pb-8">
      {/* Top Banner */}
      <div className="p-6 rounded-3xl glass-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#00F2FE] via-[#6366F1] to-[#FF4B72] p-[1.5px] shadow-[0_0_30px_rgba(0,242,254,0.25)] shrink-0">
            <div className="w-full h-full bg-[#07090E] rounded-2xl flex items-center justify-center text-[#00F2FE]">
              <Bot size={28} />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">FinFlow AI Advisor</h2>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#00F2FE]/10 text-cyan-600 dark:text-[#00F2FE] border border-[#00F2FE]/30 font-bold">
                PRO ACTIVE
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-white/50 mt-0.5">
              Модель Gemini 3.7 Flash с контекстным анализом ваших транзакций и симулятором сценариев
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowClearConfirm(true)}
            title="Очистить историю диалога"
            className="p-2.5 rounded-2xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-500 dark:text-white/50 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer flex items-center gap-1.5 text-xs font-semibold"
          >
            <RotateCcw size={14} />
            <span className="hidden sm:inline">Очистить историю</span>
          </button>
        </div>
      </div>

      {/* Confirmation Dialog for Clearing History */}
      {showClearConfirm && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-xs text-rose-600 dark:text-rose-400 font-semibold">
            <AlertCircle size={18} className="shrink-0" />
            <span>Очистить всю историю переписки с AI-советником?</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowClearConfirm(false)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-600 dark:text-white/70 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Отмена
            </button>
            <button
              onClick={confirmClearHistory}
              className="px-3 py-1.5 rounded-xl bg-rose-500 text-white text-xs font-bold shadow-sm hover:bg-rose-600 cursor-pointer"
            >
              Да, очистить
            </button>
          </div>
        </div>
      )}

      {/* Scenario Simulation Chips */}
      <div className="space-y-2">
        <span className="text-xs font-semibold text-slate-600 dark:text-white/60 flex items-center gap-1.5">
          <Calculator size={14} className="text-[#00F2FE]" />
          Симуляции сценариев «Что, если...»:
        </span>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {scenarioPresets.map((sc) => (
            <button
              key={sc.id}
              onClick={() => handleSend(sc.prompt)}
              className="p-3.5 rounded-2xl glass-card hover:border-[#00F2FE]/50 text-left transition group cursor-pointer"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-slate-800 dark:text-white group-hover:text-cyan-600 dark:group-hover:text-[#00F2FE] transition-colors">
                  {sc.title}
                </span>
                <ArrowRight size={12} className="text-slate-400 dark:text-white/30 group-hover:text-cyan-600 dark:group-hover:text-[#00F2FE] transition-colors" />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-white/50 line-clamp-2 leading-relaxed">
                {sc.prompt}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Main Chat Dialogue Container */}
      <div className="p-6 rounded-3xl glass-card flex flex-col h-[540px]">
        {/* Messages list */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-2">
          {messages.map((msg) => {
            const isUser = msg.role === "user";
            return (
              <div
                key={msg.id}
                className={`flex items-start gap-3 ${isUser ? "justify-end" : "justify-start"}`}
              >
                {!isUser && (
                  <div className="w-8 h-8 rounded-xl bg-[#00F2FE]/20 border border-[#00F2FE]/40 flex items-center justify-center text-cyan-600 dark:text-[#00F2FE] shrink-0 mt-1">
                    <Bot size={16} />
                  </div>
                )}
                <div
                  className={`p-4 rounded-3xl text-xs sm:text-sm max-w-[85%] leading-relaxed ${
                    isUser
                      ? "bg-[#6366F1] text-white rounded-tr-sm shadow-md"
                      : "bg-slate-100 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 text-slate-800 dark:text-white/90 rounded-tl-sm shadow-sm"
                  }`}
                >
                  <div className="whitespace-pre-wrap">{msg.content || (isStreaming ? "Анализирую данные..." : "")}</div>
                  <span className={`text-[10px] block mt-2 text-right font-mono ${isUser ? "text-white/60" : "text-slate-400 dark:text-white/40"}`}>
                    {msg.timestamp}
                  </span>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            placeholder="Задайте вопрос: например, 'Как распределить зарплату по правилу 50/30/20?'..."
            disabled={isStreaming}
            className="flex-1 px-4 py-3 rounded-2xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-xs sm:text-sm placeholder:text-slate-400 dark:placeholder:text-white/30 focus:border-[#00F2FE] focus:outline-none transition"
          />
          <button
            onClick={() => handleSend()}
            disabled={isStreaming || !input.trim()}
            className="p-3.5 rounded-2xl bg-gradient-to-r from-[#00F2FE] to-[#6366F1] text-black disabled:opacity-30 active:scale-95 transition cursor-pointer flex items-center justify-center shadow-[0_0_20px_rgba(0,242,254,0.35)]"
          >
            {isStreaming ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
          </button>
        </div>
      </div>
    </div>
  );
};
