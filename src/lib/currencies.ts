export interface Currency {
  code: string;
  symbol: string;
  name: string;
  rateToUSD: number; // For multi-currency calculations
  formatPrefix?: boolean;
}

export const SUPPORTED_CURRENCIES: Currency[] = [
  { code: "RUB", symbol: "₽", name: "Российский рубль (RUB)", rateToUSD: 0.011, formatPrefix: false },
  { code: "USD", symbol: "$", name: "Доллар США (USD)", rateToUSD: 1.0, formatPrefix: true },
  { code: "EUR", symbol: "€", name: "Евро (EUR)", rateToUSD: 1.08, formatPrefix: true },
  { code: "KZT", symbol: "₸", name: "Казахстанский тенге (KZT)", rateToUSD: 0.0021, formatPrefix: false },
  { code: "BYN", symbol: "Br", name: "Белорусский рубль (BYN)", rateToUSD: 0.31, formatPrefix: false },
  { code: "AED", symbol: "د.إ", name: "Дирхам ОАЭ (AED)", rateToUSD: 0.27, formatPrefix: false },
  { code: "GBP", symbol: "£", name: "Фунт стерлингов (GBP)", rateToUSD: 1.28, formatPrefix: true },
  { code: "TRY", symbol: "₺", name: "Турецкая лира (TRY)", rateToUSD: 0.029, formatPrefix: false },
];

export const formatMoney = (
  amount: number,
  currencyCode: string = "RUB",
  stealth: boolean = false
): string => {
  if (stealth) {
    return "••••••";
  }

  const curr = SUPPORTED_CURRENCIES.find((c) => c.code === currencyCode) || SUPPORTED_CURRENCIES[0];
  const formattedNumber = new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);

  if (curr.formatPrefix) {
    return `${curr.symbol} ${formattedNumber}`;
  }
  return `${formattedNumber} ${curr.symbol}`;
};
