export interface GccCurrency {
  code: string;
  name: string;
  nameAr: string;
  symbol: string;
  usdPeg: number;
  country: string;
  countryAr: string;
  flag: string;
}

export const GCC_CURRENCIES: GccCurrency[] = [
  { code: "SAR", name: "Saudi Riyal",    nameAr: "ريال سعودي",    symbol: "ر.س",   usdPeg: 3.75,   country: "Saudi Arabia", countryAr: "المملكة العربية السعودية", flag: "🇸🇦" },
  { code: "AED", name: "UAE Dirham",     nameAr: "درهم إماراتي",  symbol: "د.إ",   usdPeg: 3.6725, country: "UAE",          countryAr: "الإمارات العربية المتحدة", flag: "🇦🇪" },
  { code: "KWD", name: "Kuwaiti Dinar",  nameAr: "دينار كويتي",   symbol: "د.ك",   usdPeg: 0.3067, country: "Kuwait",       countryAr: "الكويت",                  flag: "🇰🇼" },
  { code: "BHD", name: "Bahraini Dinar", nameAr: "دينار بحريني",  symbol: ".د.ب",  usdPeg: 0.376,  country: "Bahrain",      countryAr: "البحرين",                 flag: "🇧🇭" },
  { code: "QAR", name: "Qatari Riyal",   nameAr: "ريال قطري",     symbol: "ر.ق",   usdPeg: 3.64,   country: "Qatar",        countryAr: "قطر",                     flag: "🇶🇦" },
  { code: "OMR", name: "Omani Rial",     nameAr: "ريال عماني",    symbol: "ر.ع.",  usdPeg: 0.3845, country: "Oman",         countryAr: "عُمان",                   flag: "🇴🇲" },
];

export const GCC_CURRENCY_CODES = GCC_CURRENCIES.map(c => c.code);

export function getCurrencyByCode(code: string): GccCurrency | undefined {
  return GCC_CURRENCIES.find(c => c.code === code);
}

export function convertToUsd(amount: number, fromCurrency: string): number {
  const currency = getCurrencyByCode(fromCurrency);
  if (!currency) return amount;
  return amount / currency.usdPeg;
}

export function convertFromUsd(amountUsd: number, toCurrency: string): number {
  const currency = getCurrencyByCode(toCurrency);
  if (!currency) return amountUsd;
  return amountUsd * currency.usdPeg;
}

export function formatGccCurrency(amount: number, currencyCode: string, locale = "en-US"): string {
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency: currencyCode }).format(amount);
  } catch {
    const c = getCurrencyByCode(currencyCode);
    return `${c?.symbol ?? currencyCode} ${amount.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
}

export const NISAB_GOLD_GRAMS = 85;
