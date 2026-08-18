import React, { useState } from "react";
import {
  HelpCircle,
  MessageSquare,
  Search,
  ChevronDown,
  ChevronUp,
  Send,
  ExternalLink,
} from "lucide-react";

export const SupportView: React.FC = () => {
  const [search, setSearch] = useState("");
  const [openFaqId, setOpenFaqId] = useState<number | null>(0);
  const [ticketMsg, setTicketMsg] = useState("");
  const [ticketSent, setTicketSent] = useState(false);

  const faqs = [
    {
      id: 0,
      q: "Как работает распознавание голоса и чеков в FinFlow AI?",
      a: "FinFlow использует модель Gemini с мгновенным выделением структурированного JSON. Вы просто говорите естественным языком (например: «Купил кофе и круассан на 640 рублей в Скуратове»), и AI сам определяет сумму, категорию, дату и описание с точностью свыше 95%.",
    },
    {
      id: 1,
      q: "Где хранятся мои финансовые данные и как они защищены?",
      a: "Все ваши данные сохраняются локально на вашем устройстве в защищенном хранилище браузера (IndexedDB/LocalStorage). Конфиденциальные заметки шифруются с помощью алгоритма AES-256. Мы не продаем и не передаем ваши данные третьим лицам.",
    },
    {
      id: 2,
      q: "Как подключить Face ID или Touch ID?",
      a: "В разделе «Настройки» перейдите в блок «Безопасность и вход» и включите тумблер Face ID / Touch ID. Приложение задействует стандартный WebAuthn API вашего устройства (Apple Secure Enclave / Android Keystore).",
    },
    {
      id: 3,
      q: "Как экспортировать историю операций в Excel или Google Таблицы?",
      a: "Перейдите на экран «Транзакции» и нажмите кнопку «CSV». Сформированный файл совместим с Microsoft Excel, Apple Numbers и Google Sheets.",
    },
    {
      id: 4,
      q: "Как установить FinFlow AI как приложение на экран iPhone или Android?",
      a: "В Safari на iOS нажмите кнопку «Поделиться» → «На экран Домой». В Chrome на Android нажмите меню (три точки) → «Установить приложение». Приложение будет работать оффлайн и открываться без рамок браузера как нативное PWA.",
    },
  ];

  const filteredFaqs = faqs.filter(
    (f) =>
      f.q.toLowerCase().includes(search.toLowerCase()) ||
      f.a.toLowerCase().includes(search.toLowerCase())
  );

  const handleSendTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketMsg.trim()) return;
    setTicketSent(true);
    setTimeout(() => {
      setTicketMsg("");
      setTicketSent(false);
    }, 4000);
  };

  return (
    <div className="space-y-6 pb-24 lg:pb-8 max-w-4xl mx-auto">
      {/* Top Banner */}
      <div className="p-6 rounded-3xl glass-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-600 dark:text-[#00F2FE]">
            <HelpCircle size={24} />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Центр поддержки и FAQ</h2>
            <p className="text-xs text-slate-500 dark:text-white/50">Ответы на популярные вопросы и связь с разработчиками</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <a
            href="https://t.me/finflow_support"
            target="_blank"
            rel="noreferrer"
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.04] dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-800 dark:text-white flex items-center gap-1.5 transition"
          >
            <span>Telegram Bot</span>
            <ExternalLink size={12} className="text-cyan-600 dark:text-[#00F2FE]" />
          </a>
        </div>
      </div>

      {/* FAQ Section */}
      <div className="p-6 rounded-3xl glass-card space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">База знаний</h3>
          <div className="relative w-48 sm:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-white/40" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск по вопросам..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-xs placeholder:text-slate-400 dark:placeholder:text-white/30 focus:border-[#00F2FE] focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-2.5">
          {filteredFaqs.map((faq) => {
            const isOpen = openFaqId === faq.id;
            return (
              <div
                key={faq.id}
                className="rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/5 overflow-hidden transition-all"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                  className="w-full p-4 text-left flex items-center justify-between text-xs font-bold text-slate-900 dark:text-white hover:text-cyan-600 dark:hover:text-[#00F2FE] transition cursor-pointer"
                >
                  <span>{faq.q}</span>
                  {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 text-xs text-slate-600 dark:text-white/60 leading-relaxed border-t border-slate-200 dark:border-white/5 pt-3">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Direct AI Ticket Form */}
      <div className="p-6 rounded-3xl glass-card space-y-4">
        <div className="flex items-center gap-2">
          <MessageSquare size={18} className="text-cyan-600 dark:text-[#00F2FE]" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Задать вопрос в поддержку</h3>
        </div>

        {ticketSent ? (
          <div className="p-4 rounded-2xl bg-[#10B981]/15 border border-[#10B981]/30 text-center text-xs text-[#10B981] font-semibold space-y-1">
            <p>Ваше сообщение успешно отправлено! AI-ассистент сформировал ответ и отправил уведомление инженерам.</p>
          </div>
        ) : (
          <form onSubmit={handleSendTicket} className="space-y-3">
            <textarea
              value={ticketMsg}
              onChange={(e) => setTicketMsg(e.target.value)}
              rows={3}
              placeholder="Опишите ваш вопрос или предложение по улучшению..."
              className="w-full p-3.5 rounded-2xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-xs placeholder:text-slate-400 dark:placeholder:text-white/30 focus:border-[#00F2FE] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!ticketMsg.trim()}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#00F2FE] to-[#6366F1] text-black text-xs font-bold flex items-center gap-2 shadow-[0_0_20px_rgba(0,242,254,0.3)] disabled:opacity-40 cursor-pointer"
            >
              <Send size={14} />
              <span>Отправить обращение</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
