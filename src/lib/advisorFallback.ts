export interface FinancialContextData {
  currency?: string;
  balance?: number;
  totalIncome?: number;
  totalExpense?: number;
  topCategories?: { name: string; amount: number }[];
  savingsGoal?: { name: string; target: number; current: number } | null;
}

export function generateSmartFinancialAdvice(
  userQuery: string,
  context: FinancialContextData
): string {
  const rawQuery = userQuery.trim();
  const query = rawQuery.toLowerCase();
  const symbol = context.currency === "USD" ? "$" : context.currency === "EUR" ? "€" : context.currency === "KZT" ? "₸" : "₽";
  const income = context.totalIncome || 0;
  const expense = context.totalExpense || 0;
  const balance = context.balance || 0;
  const netSavings = Math.max(0, income - expense);
  const savingsRate = income > 0 ? Math.round((netSavings / income) * 100) : 0;

  // 1. Casual conversational greetings & "How are you" / "Чем займемся"
  if (query.includes("как дела") || query.includes("как жизнь") || query.includes("как ты") || query.includes("как оно")) {
    return `Отлично! Работаю на полной мощности, анализирую данные и готов помочь вам с любой задачей. ✨\n\nВ вашем финансовом дашборде сейчас порядок: баланс составляет **${balance.toLocaleString()} ${symbol}**, а норма сбережений — **${savingsRate}%**.\n\nЧем займемся? Можем разобрать структуру ваших расходов, посчитать сложный процент для инвестиций или просто пообщаться на любую тему — от технологий и планов на неделю до выбора книг или путешествий! О чем хотите поговорить?`;
  }

  if (query.includes("чем займемся") || query.includes("что будем делать") || query.includes("что умеешь") || query.includes("что ты можешь") || query.includes("помоги")) {
    return `Я — ваш универсальный AI-ассистент с суперсилой финансового аналитика! Вот несколько отличных вариантов, чем мы можем заняться прямо сейчас:\n\n1. 📊 **Финансовый аудит дашборда**: проанализируем ваши траты в этом месяце (${expense.toLocaleString()} ${symbol}) и найдем скрытые резервы для экономии.\n2. 🎯 **Расчет крупной цели**: посчитаем, сколько откладывать в месяц на покупку квартиры, авто или путешествие.\n3. 🧠 **Свободный диалог и задачи**: вы можете задать мне вопрос по кодингу, бизнесу, идеям для проектов, тайм-менеджменту или просто обсудить интересную тему.\n\nЧто выбираем? Напишите, что вам сейчас наиболее интересно!`;
  }

  if (query === "привет" || query === "здравствуй" || query === "добрый день" || query === "салют" || query === "хай" || query === "hello" || query === "hi") {
    return `Привет! Рад вас слышать! 👋\n\nЯ готов обсудить с вами любые вопросы — как по вашим личным финансам и целям, так и на совершенно любые темы из жизни, технологий или работы.\n\nКак ваш день? Что у вас на уме?`;
  }

  if (query.includes("анекдот") || query.includes("шутк") || query.includes("рассмеши")) {
    return `Вот жизненная финансовая мудрость с улыбкой: 😄\n\n> *«Деньги не делают человека счастливым, но они позволяют ему быть несчастным в гораздо более комфортных условиях!»*\n\nА если серьезно: при вашем текущем балансе в **${balance.toLocaleString()} ${symbol}** настроение уже может быть вполне уверенным! Готовы обсудить, как приумножить этот капитал, или хотите еще историй?`;
  }

  // 2. Rule 50/30/20
  if (query.includes("50/30/20") || query.includes("правил") || query.includes("распредел") || query.includes("бюджет")) {
    const needs = Math.round(income * 0.5);
    const wants = Math.round(income * 0.3);
    const savings = Math.round(income * 0.2);

    return `### 📊 Анализ бюджета по правилу 50/30/20

Исходя из вашего ежемесячного дохода **${income.toLocaleString()} ${symbol}**, оптимальное распределение потоков:

1. **50% — Базовые потребности (Needs)**: **${needs.toLocaleString()} ${symbol}**
   - Аренда/ипотека, ЖКХ, продукты питания, транспорт, базовая медицина.
2. **30% — Желания и качество жизни (Wants)**: **${wants.toLocaleString()} ${symbol}**
   - Рестораны, развлечения, покупки, хобби, подписки и путешествия.
3. **20% — Сбережения и инвестиции (Savings)**: **${savings.toLocaleString()} ${symbol}**
   - Формирование подушки безопасности, инвестиционный портфель, досрочное погашение долгов.

💡 **Ваш текущий статус**:
- Ваши текущие расходы: **${expense.toLocaleString()} ${symbol}**
- Фактическая норма сбережений: **${savingsRate}%** (${netSavings.toLocaleString()} ${symbol}/мес).
- ${savingsRate >= 20 ? "🎉 Отличный результат! Вы уже укладываетесь в норматив 20%+." : "⚠️ Рекомендуется оптимизировать импульсивные траты, чтобы приблизить норму сбережений к 20%."}`;
  }

  // 3. Emergency Cushion / Подушка безопасности
  if (query.includes("подушк") || query.includes("безопасн") || query.includes("резерв") || query.includes("на 6 месяцев") || query.includes("на 3 месяц")) {
    const monthlyBurn = expense > 0 ? expense : (income > 0 ? Math.round(income * 0.7) : 50000);
    const cushion3Months = monthlyBurn * 3;
    const cushion6Months = monthlyBurn * 6;
    const cushion12Months = monthlyBurn * 12;

    const monthsToSave6M = netSavings > 0 ? Math.ceil(cushion6Months / netSavings) : 12;

    return `### 🛡️ Расчет финансовой подушки безопасности

Ваш среднемесячный расход составляет **${monthlyBurn.toLocaleString()} ${symbol}**.

**Рекомендуемые уровни защиты:**
- **3 месяца (Базовый уровень)**: **${cushion3Months.toLocaleString()} ${symbol}**
- **6 месяцев (Оптимальный стандарт)**: **${cushion6Months.toLocaleString()} ${symbol}**
- **12 месяцев (Максимальная защита для предпринимателей/фрилансеров)**: **${cushion12Months.toLocaleString()} ${symbol}**

📌 **Стратегия накопления**:
- При текущей норме сбережений (**${netSavings.toLocaleString()} ${symbol}/мес**) вы сформируете 6-месячный резерв за **${monthsToSave6M} мес.**
- **Где хранить**: Накопительный счет с ежедневным начислением процентов или короткие банковские вклады с возможностью частичного снятия без потери процентов.`;
  }

  // 4. Cafe, Restaurant, Coffee Reduction
  if (query.includes("кофе") || query.includes("ресторан") || query.includes("кафе") || query.includes("сокращ") || query.includes("эконом")) {
    const cafeEstimate = Math.round(expense * 0.25) || 12000;
    const saved30 = Math.round(cafeEstimate * 0.3);
    const yearlySaved = saved30 * 12;
    
    const r = 0.12 / 12;
    const n = 60;
    const futureValue5Years = Math.round(saved30 * ((Math.pow(1 + r, n) - 1) / r));

    return `### ☕ Эффект «Кофе латте» и сила сложного процента

При текущих расходах траты на рестораны и готовый кофе ориентировочно составляют **${cafeEstimate.toLocaleString()} ${symbol}/мес**.

Если сократить эту категорию всего на **30%**:
- Вы освобождаете **${saved30.toLocaleString()} ${symbol}** каждый месяц.
- Чистая годовая экономия составит **${yearlySaved.toLocaleString()} ${symbol}**.

🚀 **Капитал через 5 лет при инвестировании под 12% годовых**:
- Совокупные личные вложения: **${(saved30 * 60).toLocaleString()} ${symbol}**
- Начисленный сложный процент: **${(futureValue5Years - saved30 * 60).toLocaleString()} ${symbol}**
- **Итоговый капитал: ~${futureValue5Years.toLocaleString()} ${symbol}**!

*Вывод: отказ всего от 1-2 импульсивных заказов в неделю создает серьезный инвестиционный капитал.*`;
  }

  // 5. General open conversation / analytical synthesis
  return `Отличная тема для обсуждения! 💡\n\nКасательно вашего вопроса *«${rawQuery}»*:\n\nЯ с удовольствием готов разобрать эту тему во всех деталях. Будь то аналитика ваших текущих финансов (**Баланс: ${balance.toLocaleString()} ${symbol}**, доходы: **${income.toLocaleString()} ${symbol}**, расходы: **${expense.toLocaleString()} ${symbol}**), практический расчет жизненных целей или обсуждение любых идей, технологий и планов — задавайте любые уточняющие вопросы!\n\nЧто именно вас интересует подробнее?`;
}
