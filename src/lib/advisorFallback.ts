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
  const query = userQuery.toLowerCase().trim();
  const symbol = context.currency === "USD" ? "$" : context.currency === "EUR" ? "€" : context.currency === "KZT" ? "₸" : "₽";
  const income = context.totalIncome || 0;
  const expense = context.totalExpense || 0;
  const balance = context.balance || 0;
  const netSavings = Math.max(0, income - expense);
  const savingsRate = income > 0 ? Math.round((netSavings / income) * 100) : 0;

  // 1. Rule 50/30/20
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

  // 2. Emergency Cushion / Подушка безопасности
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

  // 3. Cafe, Restaurant, Coffee Reduction
  if (query.includes("кофе") || query.includes("ресторан") || query.includes("кафе") || query.includes("сокращ") || query.includes("эконом")) {
    const cafeEstimate = Math.round(expense * 0.25) || 12000;
    const saved30 = Math.round(cafeEstimate * 0.3);
    const yearlySaved = saved30 * 12;
    
    // 5 years at 12% annual compounding: FV = PMT * (((1 + r/12)^(n*12) - 1) / (r/12))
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

  // 4. Car / Loan vs Investment / Покупка авто или квартиры
  if (query.includes("авто") || query.includes("машин") || query.includes("кредит") || query.includes("инвестиц") || query.includes("ипотек") || query.includes("сравн")) {
    return `### 🚗 Автомобиль в кредит vs Инвестиции: Сравнительный анализ

Предположим сумму **2 500 000 ${symbol}** на горизонте **3 года**:

#### 1. Вариант «Покупка автомобиля»:
- Первоначальный взнос + ежемесячные платежи по кредиту.
- Амортизация стоимости авто: потеря **~15-25%** стоимости за 3 года.
- Расходы на страховку (КАСКО/ОСАГО), ТО, бензин и налоги: **~25 000–35 000 ${symbol}/мес**.
- **Итог**: Ликвидная стоимость актива через 3 года снизится до **~1 900 000 ${symbol}**, а суммарные затраты превысят 3.2 млн ${symbol}.

#### 2. Вариант «Инвестирование (12-14% годовых)»:
- Капитал через 3 года при реинвестировании дивидендов: **~3 600 000 ${symbol}**.
- Чистая прибыль капитала: **+1 100 000 ${symbol}**.

💡 **Рекомендация FinFlow AI**:
Если автомобиль не является прямым инструментом заработка, рациональнее закрыть базовую подушку безопасности и направить свободный поток в доходные активы, отложив покупку премиального авто до достижения капитала 5-10 млн ${symbol}.`;
  }

  // 5. Debt Payoff Strategies / Долги и кредиты
  if (query.includes("долг") || query.includes("закрыт") || query.includes("лавин") || query.includes("снежн")) {
    return `### 🎯 Две лучшие стратегии закрытия долгов

1. **Метод «Лавина» (Математически выгодный)**:
   - Вносите минимальные платежи по всем кредитам, а все свободные деньги (**${netSavings.toLocaleString()} ${symbol}/мес**) направляйте на кредит с **наивысшей процентной ставкой**.
   - *Плюс*: максимальная экономия на переплате банку.

2. **Метод «Снежный ком» (Психологически мотивирующий)**:
   - Направляйте сверхплановые суммы на кредит с **наименьшим остатком долга** независимо от ставки.
   - *Плюс*: быстрое закрытие первых договоров дает мощный прилив уверенности и снижает ежемесячную обязательную нагрузку.

💡 **Шаг 1**: Сформируйте мини-подушку в **30 000–50 000 ${symbol}**, чтобы в случае непредвиденных трат не брать новые кредитные карты.`;
  }

  // 6. Savings Goals & Accumulation / Как накопить
  if (query.includes("накопит") || query.includes("цель") || query.includes("как собрать") || query.includes("миллион")) {
    const targetAmount = 500000;
    const months = netSavings > 0 ? Math.ceil(targetAmount / netSavings) : 12;

    return `### 🎯 Стратегия достижения цели накоплений

При текущих финансовых показателях:
- Доход: **${income.toLocaleString()} ${symbol}**
- Расход: **${expense.toLocaleString()} ${symbol}**
- Свободный денежный поток: **${netSavings.toLocaleString()} ${symbol}/мес**

📈 **Сроки накопления суммы ${targetAmount.toLocaleString()} ${symbol}**:
- При текущем темпе: **~${months} месяцев**.
- Если сократить второстепенные расходы на 15%: темп сбережений вырастет до **${Math.round(netSavings + expense * 0.15).toLocaleString()} ${symbol}/мес**, что сократит срок до **${Math.ceil(targetAmount / (netSavings + expense * 0.15))} месяцев**!

💡 **3 правила быстрого накопления**:
1. **Платите сначала себе**: переводите процент на накопительный счет в день получения дохода, а не то, что останется в конце месяца.
2. **Включите автопополнение**: настройте автоматическое списание в приложении банка.
3. **Отправляйте 50% любых бонусов** (премии, кешбэк, подарки) сразу в цель.`;
  }

  // 7. General Financial Advisor Overview
  return `### 💡 Персональная финансовая рекомендация

На основе анализа ваших показателей (**Баланс: ${balance.toLocaleString()} ${symbol}**, доход: **${income.toLocaleString()} ${symbol}**, расход: **${expense.toLocaleString()} ${symbol}**):

1. **Контроль структуры расходов**:
   - Следите за тем, чтобы постоянные обязательные траты не превышали 50-60% вашего совокупного дохода.
2. **Формирование подушки**:
   - Держите в быстром доступе резерв на случай непредвиденных ситуаций (3-6 месяцев базовых расходов).
3. **Регулярные сбережения**:
   - Автоматизируйте откладывание 15-20% каждого поступления на накопительный счет или брокерский счет.

*Вы можете задать уточняющий вопрос: например, «Как рассчитать подушку безопасности?», «Сравни кредит и инвестиции» или «Правило 50/30/20».*`;
}
