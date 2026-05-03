import { logger } from "./logger";

const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
const NISAB_GOLD_GRAMS = 85;
const TROY_OZ_PER_GRAM = 1 / 31.1035;

const GCC_USD_PEGS: Record<string, number> = {
  SAR: 3.75,
  AED: 3.6725,
  KWD: 0.3067,
  BHD: 0.376,
  QAR: 3.64,
  OMR: 0.3845,
};

interface CachedPrice {
  goldUsdPerOz: number;
  fetchedAt: number;
}

let cache: CachedPrice | null = null;

async function fetchGoldPriceUsd(): Promise<number> {
  const sources = [
    { url: "https://api.metals.live/v1/spot/gold", parse: (d: unknown) => (Array.isArray(d) ? d[0]?.gold : (d as Record<string, number>)?.gold) },
    { url: "https://data-asg.goldprice.org/dbXRates/USD", parse: (d: unknown) => (d as { items?: { xauPrice?: number }[] })?.items?.[0]?.xauPrice },
  ];

  for (const source of sources) {
    try {
      const res = await fetch(source.url, { signal: AbortSignal.timeout(5000) });
      if (res.ok) {
        const data = await res.json() as unknown;
        const price = source.parse(data);
        if (typeof price === "number" && price > 500) {
          logger.info({ price, source: source.url }, "Gold price fetched");
          return price;
        }
      }
    } catch (err) {
      logger.warn({ err, source: source.url }, "Gold price source failed, trying next");
    }
  }
  throw new Error("All gold price sources failed");
}

export async function getLiveGoldPrice(): Promise<{
  goldUsdPerOz: number;
  goldSarPerGram: number;
  nisabByCurrency: Record<string, number>;
  lastUpdated: string;
  isFallback: boolean;
}> {
  const FALLBACK_PRICE_USD_PER_OZ = 2650;

  let goldUsdPerOz: number;
  let isFallback = false;

  const now = Date.now();
  if (cache && now - cache.fetchedAt < CACHE_TTL_MS) {
    goldUsdPerOz = cache.goldUsdPerOz;
  } else {
    try {
      goldUsdPerOz = await fetchGoldPriceUsd();
      cache = { goldUsdPerOz, fetchedAt: now };
    } catch {
      logger.warn("Using fallback gold price");
      goldUsdPerOz = cache?.goldUsdPerOz ?? FALLBACK_PRICE_USD_PER_OZ;
      isFallback = true;
    }
  }

  const goldUsdPerGram = goldUsdPerOz * TROY_OZ_PER_GRAM;
  const goldSarPerGram = goldUsdPerGram * GCC_USD_PEGS.SAR;

  const nisabByCurrency: Record<string, number> = {};
  for (const [currency, usdPeg] of Object.entries(GCC_USD_PEGS)) {
    nisabByCurrency[currency] = Math.round(NISAB_GOLD_GRAMS * goldUsdPerGram * usdPeg);
  }

  return {
    goldUsdPerOz: Math.round(goldUsdPerOz * 100) / 100,
    goldSarPerGram: Math.round(goldSarPerGram * 100) / 100,
    nisabByCurrency,
    lastUpdated: new Date(cache?.fetchedAt ?? now).toISOString(),
    isFallback,
  };
}
