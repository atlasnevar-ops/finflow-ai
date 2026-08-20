import React, { useState, useEffect, useRef } from "react";
import {
  Mic,
  MicOff,
  Sparkles,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Volume2,
  Plus,
  Tag,
  Check,
  Send,
  AlertCircle,
  Edit3,
} from "lucide-react";
import { Transaction, TransactionType, Category } from "../../types";
import { formatMoney } from "../../lib/currencies";
import { loadCategories, saveCategories } from "../../lib/categories";
import { parseTransactionFromText } from "../../lib/nlpParser";
import { parseTransactionDirect } from "../../lib/geminiDirect";
import confetti from "canvas-confetti";

interface VoiceAddTabProps {
  currency: string;
  onAddTransaction: (tx: Omit<Transaction, "id">) => void;
  onClose: () => void;
}

export const VoiceAddTab: React.FC<VoiceAddTabProps> = ({
  currency,
  onAddTransaction,
  onClose,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [inputText, setInputText] = useState("");
  const [isParsing, setIsParsing] = useState(false);
  const [userCategories, setUserCategories] = useState<Category[]>(() => loadCategories());
  const [isNewCategoryProposed, setIsNewCategoryProposed] = useState(false);
  const [createdNewCategoryNotice, setCreatedNewCategoryNotice] = useState(false);
  const [isSpeechSupported, setIsSpeechSupported] = useState(true);

  const [parsedResult, setParsedResult] = useState<{
    isValid?: boolean;
    type: TransactionType;
    amount: number;
    category: string;
    subcategory?: string;
    description: string;
    date: string;
    confidence?: number;
    errorReason?: string;
  } | null>(null);

  const [manualAmountInput, setManualAmountInput] = useState("");

  const recognitionRef = useRef<any>(null);
  const autoParseTimeoutRef = useRef<any>(null);
  const safetyTimeoutRef = useRef<any>(null);

  const demoVoiceSamples = [
    "Купил кофе и круассан в кофейне на 640 рублей",
    "Купил продукты в магазине на 3 450 руб",
    "Заправил полный бак бензина на 2 800 рублей",
    "Оплатил абонемент в бассейн 4 500 руб",
    "Получил зарплату 180 000 рублей",
    "Купил кроссовки в шоппинге за 12 900 руб",
  ];

  useEffect(() => {
    if (typeof window === "undefined") return;

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setIsSpeechSupported(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = "ru-RU";

      recognition.onstart = () => {
        setIsListening(true);
        if (safetyTimeoutRef.current) clearTimeout(safetyTimeoutRef.current);
        safetyTimeoutRef.current = setTimeout(() => {
          try {
            recognition.stop();
          } catch {}
          setIsListening(false);
        }, 8000);
      };

      recognition.onresult = (event: any) => {
        if (safetyTimeoutRef.current) clearTimeout(safetyTimeoutRef.current);
        const current = event.resultIndex;
        const text = event.results[current][0].transcript;
        if (text) {
          setTranscript(text);
          setInputText(text);

          if (autoParseTimeoutRef.current) clearTimeout(autoParseTimeoutRef.current);
          autoParseTimeoutRef.current = setTimeout(() => {
            handleParseText(text);
          }, 1200);
        }
      };

      recognition.onerror = (event: any) => {
        console.warn("Speech recognition error:", event.error);
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
        if (safetyTimeoutRef.current) clearTimeout(safetyTimeoutRef.current);
      };

      recognitionRef.current = recognition;
    } catch {
      setIsSpeechSupported(false);
    }

    return () => {
      if (safetyTimeoutRef.current) clearTimeout(safetyTimeoutRef.current);
      if (autoParseTimeoutRef.current) clearTimeout(autoParseTimeoutRef.current);
      try {
        recognitionRef.current?.stop();
      } catch {}
    };
  }, []);

  const toggleListening = () => {
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {}
      setIsListening(false);
    } else {
      setTranscript("");
      setParsedResult(null);
      setIsNewCategoryProposed(false);
      try {
        recognitionRef.current?.start();
        setIsListening(true);
      } catch (err) {
        console.warn("Speech recognition start failed:", err);
        setIsListening(false);
      }
    }
  };

  const handleParseText = async (text: string) => {
    const cleanText = text.trim();
    if (!cleanText) return;

    setIsParsing(true);
    setIsNewCategoryProposed(false);
    setCreatedNewCategoryNotice(false);

    try {
      let parsedData: any = null;
      const customApiKey = localStorage.getItem("finflow_custom_gemini_key") || undefined;
      
      // 1. Try Direct Gemini SDK on client first if key available
      try {
        parsedData = await parseTransactionDirect(cleanText, currency, customApiKey);
      } catch {
        // continue
      }

      // 2. Try Server API if not parsed directly
      if (!parsedData) {
        try {
          const res = await fetch("/api/ai/parse-transaction", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: cleanText, currency, customApiKey }),
          });
          if (res.ok) {
            parsedData = await res.json();
          }
        } catch {
          // Fallback silently if offline
        }
      }

      // 3. Fallback to smart rule-based parser
      if (!parsedData) {
        parsedData = parseTransactionFromText(cleanText, currency);
      }

      const parsedCat = parsedData.category || "Прочее";

      // Check if this category exists in user categories
      const allCats = loadCategories();
      const exists = allCats.some(
        (c) => c.name.toLowerCase().trim() === parsedCat.toLowerCase().trim()
      );

      if (!exists && parsedCat && parsedCat !== "Прочее") {
        setIsNewCategoryProposed(true);
      }

      const numAmount = Number(parsedData.amount) || 0;

      setParsedResult({
        isValid: parsedData.isValid !== false && numAmount > 0,
        type: parsedData.type || "expense",
        amount: numAmount,
        category: parsedCat,
        subcategory: parsedData.subcategory || undefined,
        description: parsedData.description || cleanText,
        date: parsedData.date || new Date().toISOString().split("T")[0],
        confidence: parsedData.confidence || (numAmount > 0 ? 0.95 : 0.3),
        errorReason: parsedData.errorReason,
      });

      if (numAmount > 0) {
        setManualAmountInput(String(numAmount));
      } else {
        setManualAmountInput("");
      }
    } catch (e) {
      console.error("AI Parse failed:", e);
      const fallback = parseTransactionFromText(cleanText, currency);
      setParsedResult(fallback);
      setManualAmountInput(fallback.amount > 0 ? String(fallback.amount) : "");
    } finally {
      setIsParsing(false);
    }
  };

  const handleCreateSuggestedCategory = () => {
    if (!parsedResult?.category) return;
    const catName = parsedResult.category.trim();
    const colors = ["#00F2FE", "#6366F1", "#EC4899", "#10B981", "#F59E0B", "#8B5CF6", "#FF6B6B"];
    const randomColor = colors[Math.floor(Math.random() * colors.length)];

    const newCat: Category = {
      id: `cat-custom-${Date.now()}`,
      name: catName,
      type: parsedResult.type || "expense",
      icon: "Tag",
      color: randomColor,
      budgetLimit: parsedResult.type === "expense" ? 15000 : undefined,
    };

    const currentList = loadCategories();
    const updated = [...currentList, newCat];
    saveCategories(updated);
    setUserCategories(updated);
    setIsNewCategoryProposed(false);
    setCreatedNewCategoryNotice(true);
  };

  const handleSelectSample = (sample: string) => {
    setTranscript(sample);
    setInputText(sample);
    handleParseText(sample);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputText.trim()) {
      handleParseText(inputText);
    }
  };

  const handleApplyManualAmount = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(manualAmountInput.replace(/\s+/g, "").replace(",", "."));
    if (!isNaN(num) && num > 0 && parsedResult) {
      setParsedResult({
        ...parsedResult,
        amount: num,
        isValid: true,
      });
    }
  };

  const handleConfirm = () => {
    if (!parsedResult || parsedResult.amount <= 0) return;

    try {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.7 },
        colors: ["#00F2FE", "#6366F1", "#10B981"],
      });
    } catch {}

    onAddTransaction({
      type: parsedResult.type,
      amount: parsedResult.amount,
      category: parsedResult.category,
      subcategory: parsedResult.subcategory,
      description: parsedResult.description,
      date: parsedResult.date,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      source: "voice_ai",
      confidence: parsedResult.confidence,
    });
    onClose();
  };

  return (
    <div className="space-y-6">
      {/* Microphone Central Hub */}
      <div className="flex flex-col items-center justify-center pt-2 pb-4">
        <div className="relative flex items-center justify-center">
          {isListening && (
            <>
              <div className="absolute w-36 h-36 rounded-full bg-[#00F2FE]/20 animate-ping pointer-events-none" />
              <div className="absolute w-44 h-44 rounded-full bg-[#6366F1]/15 animate-pulse pointer-events-none" />
            </>
          )}

          <button
            id="voice-mic-main-btn"
            type="button"
            onClick={toggleListening}
            className={`w-28 h-28 sm:w-32 sm:h-32 rounded-full p-[3px] shadow-[0_0_40px_rgba(0,242,254,0.35)] transition-all active:scale-90 cursor-pointer ${
              isListening
                ? "bg-gradient-to-tr from-[#FF4B72] via-[#6366F1] to-[#00F2FE] animate-pulse scale-105"
                : "bg-gradient-to-tr from-[#00F2FE] via-[#6366F1] to-[#FF4B72] hover:scale-105"
            }`}
          >
            <div className="w-full h-full bg-[#07090E] rounded-full flex flex-col items-center justify-center text-white">
              {isListening ? (
                <>
                  <Mic size={36} className="text-[#FF4B72] animate-bounce" />
                  <span className="text-[10px] font-mono text-[#00F2FE] mt-1 font-bold">Слушаю...</span>
                </>
              ) : (
                <>
                  <Mic size={36} className="text-[#00F2FE]" />
                  <span className="text-[10px] font-mono text-white/70 mt-1 font-bold">Нажмите и говорите</span>
                </>
              )}
            </div>
          </button>
        </div>

        {/* Audio Wave Visualizer Bars */}
        <div className="flex items-center gap-1.5 mt-5 h-5">
          {[40, 75, 100, 60, 90, 45, 80, 55, 95, 35].map((h, i) => (
            <div
              key={i}
              className={`w-1 rounded-full transition-all duration-150 ${
                isListening ? "bg-[#00F2FE]" : "bg-slate-300 dark:bg-white/10"
              }`}
              style={{
                height: isListening ? `${Math.max(20, Math.round(h * (0.4 + Math.random() * 0.6)))}%` : "20%",
              }}
            />
          ))}
        </div>

        <p className="text-xs text-slate-500 dark:text-white/50 text-center mt-2 font-medium">
          {isListening
            ? "Скажите, например: «Запиши зарплату 50 000 рублей» или «Такси 850 руб»"
            : "Нажмите на микрофон или введите фразу текстом ниже:"}
        </p>
      </div>

      {/* Manual text input / Dictation bar (100% reliable on iOS & Desktop) */}
      <form onSubmit={handleManualSubmit} className="space-y-2">
        <div className="relative flex items-center">
          <input
            id="voice-manual-text-input"
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Например: Запиши в доходы зарплату 50000 рублей"
            className="w-full pl-4 pr-28 py-3.5 rounded-2xl bg-slate-100 dark:bg-white/[0.05] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 font-medium placeholder:text-slate-400"
          />
          <button
            id="voice-submit-parse-btn"
            type="submit"
            disabled={!inputText.trim() || isParsing}
            className="absolute right-2 px-3 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 text-white text-xs font-bold shadow-md hover:opacity-90 disabled:opacity-40 transition flex items-center gap-1.5 cursor-pointer"
          >
            {isParsing ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <>
                <Sparkles size={14} />
                <span>AI Парсинг</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Quick Demo Voice Phrases */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-white/50 font-medium">
          <Volume2 size={12} />
          <span>Быстрые примеры для проверки:</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {demoVoiceSamples.map((sample, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSelectSample(sample)}
              className="p-2.5 rounded-xl bg-slate-100 dark:bg-white/[0.03] hover:bg-slate-200 dark:hover:bg-white/[0.07] border border-slate-200 dark:border-white/5 hover:border-cyan-500/40 text-left text-xs text-slate-700 dark:text-white/70 hover:text-slate-950 dark:hover:text-white transition flex items-center justify-between group cursor-pointer"
            >
              <span className="truncate">{sample}</span>
              <Sparkles size={12} className="text-cyan-600 dark:text-[#00F2FE] opacity-0 group-hover:opacity-100 transition-opacity shrink-0 ml-1" />
            </button>
          ))}
        </div>
      </div>

      {/* State 1: Amount Missing or Invalid Warning */}
      {parsedResult && (!parsedResult.isValid || parsedResult.amount <= 0) && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200 space-y-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle size={18} className="text-amber-500 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-xs font-bold">Сумма не обнаружена в фразе</p>
              <p className="text-xs text-slate-600 dark:text-white/70">
                AI распознал категорию как «<strong>{parsedResult.category}</strong>», но не нашел точную сумму. Укажите сумму вручную ниже:
              </p>
            </div>
          </div>
          <form onSubmit={handleApplyManualAmount} className="flex gap-2">
            <input
              type="number"
              value={manualAmountInput}
              onChange={(e) => setManualAmountInput(e.target.value)}
              placeholder="Введите сумму (например 50000)"
              className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-amber-500/30 text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
            />
            <button
              type="submit"
              disabled={!manualAmountInput || Number(manualAmountInput) <= 0}
              className="px-4 py-2 rounded-xl bg-amber-500 text-black font-bold text-xs hover:bg-amber-400 disabled:opacity-40 transition cursor-pointer"
            >
              Применить
            </button>
          </form>
        </div>
      )}

      {/* State 2: Parsed Result Preview Card with Valid Amount */}
      {parsedResult && parsedResult.isValid && parsedResult.amount > 0 && (
        <div className="p-5 rounded-2xl glass-card border border-cyan-500/40 dark:border-[#00F2FE]/30 shadow-[0_0_30px_rgba(0,242,254,0.15)] space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
              <span className="text-xs font-bold text-slate-900 dark:text-white">AI структурировал операцию</span>
            </div>
            {parsedResult.confidence && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/30 font-bold">
                Точность {(parsedResult.confidence * 100).toFixed(0)}%
              </span>
            )}
          </div>

          {/* New Category Suggestion Banner */}
          {isNewCategoryProposed && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <Tag size={16} className="text-amber-500 shrink-0" />
                <p className="text-xs text-amber-900 dark:text-amber-200">
                  Категория <strong className="text-amber-600 dark:text-amber-300">«{parsedResult.category}»</strong> новая и еще не существует.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCreateSuggestedCategory}
                className="px-3 py-1.5 rounded-lg bg-amber-500 text-black text-xs font-bold hover:bg-amber-400 active:scale-95 transition flex items-center justify-center gap-1 shrink-0 cursor-pointer shadow-sm"
              >
                <Plus size={14} />
                <span>Создать категорию</span>
              </button>
            </div>
          )}

          {createdNewCategoryNotice && (
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
              <Check size={14} />
              <span>Категория «{parsedResult.category}» успешно сохранена в вашем профиле!</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/5">
              <span className="text-slate-400 dark:text-white/40 block mb-1">Сумма:</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  value={parsedResult.amount}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0;
                    setParsedResult((prev) => (prev ? { ...prev, amount: val } : null));
                  }}
                  className="w-full bg-transparent text-base font-bold font-mono text-slate-900 dark:text-white focus:outline-none"
                />
                <span className="text-xs text-slate-500 dark:text-white/50 font-bold">{currency}</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/5">
              <span className="text-slate-400 dark:text-white/40 block mb-1">Тип операции:</span>
              <select
                value={parsedResult.type}
                onChange={(e) => {
                  const newType = e.target.value as TransactionType;
                  setParsedResult((prev) => (prev ? { ...prev, type: newType } : null));
                }}
                className={`font-bold uppercase bg-transparent focus:outline-none cursor-pointer ${
                  parsedResult.type === "expense" ? "text-[#FF4B72]" : "text-[#10B981]"
                }`}
              >
                <option value="expense" className="bg-slate-900 text-[#FF4B72]">Расход</option>
                <option value="income" className="bg-slate-900 text-[#10B981]">Доход</option>
              </select>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/5">
              <span className="text-slate-400 dark:text-white/40 block mb-1">Категория:</span>
              <select
                value={parsedResult.category}
                onChange={(e) => {
                  const newCat = e.target.value;
                  const catObj = userCategories.find((c) => c.name === newCat);
                  setParsedResult((prev) =>
                    prev
                      ? {
                          ...prev,
                          category: newCat,
                          subcategory: catObj?.subcategories?.[0] || undefined,
                        }
                      : null
                  );
                }}
                className="w-full bg-transparent text-slate-900 dark:text-white font-semibold focus:outline-none cursor-pointer"
              >
                {userCategories
                  .filter((c) => c.type === parsedResult.type)
                  .map((c) => (
                    <option key={c.id} value={c.name} className="bg-slate-900 text-white">
                      {c.name}
                    </option>
                  ))}
                {!userCategories.some((c) => c.name === parsedResult.category) && (
                  <option value={parsedResult.category} className="bg-slate-900 text-white">
                    {parsedResult.category} (новая)
                  </option>
                )}
              </select>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/5">
              <span className="text-slate-400 dark:text-white/40 block mb-1">Дата:</span>
              <input
                type="date"
                value={parsedResult.date}
                onChange={(e) =>
                  setParsedResult((prev) => (prev ? { ...prev, date: e.target.value } : null))
                }
                className="w-full bg-transparent text-slate-900 dark:text-white font-mono focus:outline-none"
              />
            </div>
          </div>

          {/* Subcategory Picker */}
          {(() => {
            const currentCatObj = userCategories.find((c) => c.name === parsedResult.category);
            const subs = currentCatObj?.subcategories || [];
            if (subs.length === 0) return null;
            return (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/5">
                <span className="text-[11px] text-slate-400 dark:text-white/40 block mb-1.5 font-medium">
                  Подкатегория:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {subs.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() =>
                        setParsedResult((prev) =>
                          prev ? { ...prev, subcategory: prev.subcategory === s ? undefined : s } : null
                        )
                      }
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-medium transition cursor-pointer border ${
                        parsedResult.subcategory === s
                          ? "bg-cyan-500/20 text-cyan-600 dark:text-[#00F2FE] border-cyan-500/40"
                          : "bg-slate-100 dark:bg-white/[0.04] text-slate-600 dark:text-white/60 border-slate-200 dark:border-white/5 hover:bg-slate-200 dark:hover:bg-white/10"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/5">
            <span className="text-[11px] text-slate-400 dark:text-white/40 block mb-0.5">Описание:</span>
            <input
              id="voice-parsed-description"
              type="text"
              value={parsedResult.description}
              onChange={(e) =>
                setParsedResult((prev) => (prev ? { ...prev, description: e.target.value } : null))
              }
              className="w-full bg-transparent text-xs text-slate-900 dark:text-white focus:outline-none border-b border-slate-200 dark:border-white/10 pb-0.5 font-medium"
            />
          </div>

          <button
            id="voice-confirm-save-btn"
            type="button"
            onClick={handleConfirm}
            className="w-full py-3.5 rounded-xl font-bold text-sm bg-gradient-to-r from-[#00F2FE] via-[#6366F1] to-[#10B981] text-black shadow-[0_0_25px_rgba(0,242,254,0.4)] flex items-center justify-center gap-2 hover:opacity-95 active:scale-95 transition cursor-pointer"
          >
            <CheckCircle2 size={18} />
            <span>Подтвердить и сохранить</span>
          </button>
        </div>
      )}
    </div>
  );
};
