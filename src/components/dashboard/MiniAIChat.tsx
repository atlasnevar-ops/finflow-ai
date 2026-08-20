import React, { useState, useRef, useEffect } from "react";
import { Bot, Send, Sparkles, ChevronRight, Loader2 } from "lucide-react";
import { ChatMessage } from "../../types";
import { loadChatHistory, saveChatHistory } from "../../lib/storage";
import { generateSmartFinancialAdvice } from "../../lib/advisorFallback";
import { streamGeminiDirect, getClientGeminiAI } from "../../lib/geminiDirect";

interface MiniAIChatProps {
  financialContext: any;
  onOpenFullAdvisor: () => void;
  userId?: string;
}

export const MiniAIChat: React.FC<MiniAIChatProps> = ({
  financialContext,
  onOpenFullAdvisor,
  userId,
}) => {
  const getInitialWelcome = (): ChatMessage => ({
    id: "m-welcome",
    role: "assistant",
    content: "Привет! Я **FinFlow AI**. Готов рассчитать оптимальный бюджет, проверить скрытые утечки средств или помочь быстрее закрыть цель накоплений.",
    timestamp: "только что",
  });

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = loadChatHistory(userId);
    if (saved && saved.length > 0) return saved.slice(-6); // show latest messages
    return [getInitialWelcome()];
  });

  useEffect(() => {
    const saved = loadChatHistory(userId);
    if (saved && saved.length > 0) {
      setMessages(saved.slice(-6));
    } else {
      setMessages([getInitialWelcome()]);
    }
  }, [userId]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  const quickChips = [
    "Где я могу сэкономить 10 000 ₽?",
    "Какой прогноз трат до конца месяца?",
    "Сколько откладывать на подушку безопасности?",
  ];

  const scrollToChatBottom = () => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  };

  useEffect(() => {
    // Only scroll the internal chat container, never the whole page
    scrollToChatBottom();
  }, [messages.length, isStreaming]);

  const handleSendMessage = async (textToSend?: string) => {
    const query = textToSend || input;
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

    const allHistory = loadChatHistory(userId);
    const updatedMessages = [...allHistory, userMsg];
    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setInput("");
    setIsStreaming(true);

    let streamedContent = "";
    const customApiKey = localStorage.getItem("finflow_custom_gemini_key") || undefined;
    const systemPrompt = `Ты — FinFlow AI, высокоинтеллектуальный персональный финансовый ассистент и советник Gemini. Баланс: ${financialContext?.balance || 0} ${financialContext?.currency || "₽"}. Отвечай кратко, емко, по делу и живо.`;

    try {
      // 1. Try Direct client SDK if key is set
      if (getClientGeminiAI(customApiKey)) {
        try {
          for await (const chunk of streamGeminiDirect(updatedMessages, systemPrompt, customApiKey)) {
            streamedContent += chunk;
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantMsgId ? { ...m, content: streamedContent } : m))
            );
          }
        } catch (directErr) {
          console.warn("Direct MiniAI chat failed, trying server API:", directErr);
        }
      }

      // 2. Try Server API if not yet streamed
      if (!streamedContent.trim()) {
        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: updatedMessages,
            context: financialContext,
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
                  const dataObj = JSON.parse(dataStr);
                  if (dataObj.text) {
                    streamedContent += dataObj.text;
                    setMessages((prev) =>
                      prev.map((m) => (m.id === assistantMsgId ? { ...m, content: streamedContent } : m))
                    );
                  }
                } catch {
                  // ignore parse errors
                }
              }
            }
          }
        }
      }

      if (!streamedContent.trim()) {
        const fallbackText = generateSmartFinancialAdvice(query, financialContext);
        const words = fallbackText.split(" ");
        let accumulated = "";
        for (const word of words) {
          accumulated += (accumulated ? " " : "") + word;
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantMsgId ? { ...m, content: accumulated } : m))
          );
          await new Promise((r) => setTimeout(r, 20));
        }
        streamedContent = fallbackText;
      }

      // Save full chat history to localStorage
      const finalAssistant: ChatMessage = {
        id: assistantMsgId,
        role: "assistant",
        content: streamedContent,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      saveChatHistory([...updatedMessages, finalAssistant], userId);
    } catch (err) {
      console.warn("Chat API error, using smart local advisor:", err);
      const fallbackText = generateSmartFinancialAdvice(query, financialContext);
      const words = fallbackText.split(" ");
      let accumulated = "";
      for (const word of words) {
        accumulated += (accumulated ? " " : "") + word;
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantMsgId ? { ...m, content: accumulated } : m))
        );
        await new Promise((r) => setTimeout(r, 20));
      }
      const finalAssistant: ChatMessage = {
        id: assistantMsgId,
        role: "assistant",
        content: fallbackText,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      saveChatHistory([...updatedMessages, finalAssistant], userId);
    } finally {
      setIsStreaming(false);
    }
  };

  return (
    <div className="p-6 rounded-3xl glass-card space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#00F2FE] to-[#6366F1] flex items-center justify-center text-black shadow-[0_0_15px_rgba(0,242,254,0.3)] shrink-0">
            <Bot size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              FinFlow AI Консультант
              <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" />
            </h3>
            <p className="text-[10px] text-slate-500 dark:text-white/50">Персональные расчеты в реальном времени</p>
          </div>
        </div>

        <button
          onClick={onOpenFullAdvisor}
          className="text-xs text-cyan-600 dark:text-[#00F2FE] hover:underline flex items-center gap-1 font-semibold cursor-pointer"
        >
          <span>Полный экран</span>
          <ChevronRight size={14} />
        </button>
      </div>

      {/* Messages Scroll Area */}
      <div ref={chatScrollRef} className="max-h-56 overflow-y-auto space-y-3 pr-1">
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <div
              key={msg.id}
              className={`flex items-start gap-2.5 ${isUser ? "justify-end" : "justify-start"}`}
            >
              {!isUser && (
                <div className="w-6 h-6 rounded-lg bg-[#00F2FE]/20 border border-[#00F2FE]/40 flex items-center justify-center text-cyan-600 dark:text-[#00F2FE] shrink-0 mt-0.5">
                  <Bot size={12} />
                </div>
              )}
              <div
                className={`p-3 rounded-2xl text-xs max-w-[85%] leading-relaxed ${
                  isUser
                    ? "bg-[#6366F1] text-white rounded-tr-sm"
                    : "bg-slate-100 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 text-slate-800 dark:text-white/90 rounded-tl-sm"
                }`}
              >
                <div className="whitespace-pre-wrap">{msg.content || (isStreaming ? "..." : "")}</div>
                <span className={`text-[9px] block mt-1 text-right ${isUser ? "text-white/60" : "text-slate-400 dark:text-white/40"}`}>
                  {msg.timestamp}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Suggested Quick Question Chips */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {quickChips.map((chip, idx) => (
          <button
            key={idx}
            onClick={() => handleSendMessage(chip)}
            className="text-[11px] font-medium text-slate-700 dark:text-white/70 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 hover:border-[#00F2FE]/40 hover:text-cyan-600 dark:hover:text-white whitespace-nowrap transition cursor-pointer"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Input Box */}
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
          placeholder="Спросите AI советника о финансах..."
          disabled={isStreaming}
          className="flex-1 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-xs placeholder:text-slate-400 dark:placeholder:text-white/30 focus:border-[#00F2FE] focus:outline-none transition"
        />
        <button
          onClick={() => handleSendMessage()}
          disabled={isStreaming || !input.trim()}
          className="p-2.5 rounded-xl bg-gradient-to-r from-[#00F2FE] to-[#6366F1] text-black disabled:opacity-30 active:scale-95 transition cursor-pointer flex items-center justify-center shadow-[0_0_15px_rgba(0,242,254,0.3)]"
        >
          {isStreaming ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
        </button>
      </div>
    </div>
  );
};
