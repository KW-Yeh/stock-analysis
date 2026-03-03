import type {
  FinMindPERRow,
  FinMindFinancialRow,
  FinMindPriceRow,
  QuarterlyPE,
  BiasStats,
  PriceTargets,
  StockAnalysis,
  StockRawData,
} from "@/lib/types";
import {
  dateToQuarter,
  getLastFourQuarters,
  quarterToDateRange,
} from "@/lib/date-utils";

/**
 * Extracts quarterly EPS from FinMind financial statements.
 * Filters to type === "EPS" only. If the same quarter has multiple rows
 * (restated financials), the last entry wins (data sorted ascending by date).
 */
export function extractQuarterlyEPS(
  financials: FinMindFinancialRow[]
): Map<string, number> {
  const map = new Map<string, number>();
  financials
    .filter((row) => row.type === "EPS")
    .sort((a, b) => a.date.localeCompare(b.date))
    .forEach((row) => {
      const q = dateToQuarter(row.date);
      map.set(q, row.value);
    });
  return map;
}

/**
 * Computes trailing 4Q EPS (trailing twelve months) as of a given quarter.
 * Returns null if any of the 4 quarters is missing.
 */
export function calcTrailingEPS(
  quarterlyEPS: Map<string, number>,
  targetQuarter: string
): number | null {
  const quarters = getLastFourQuarters(targetQuarter);
  const values = quarters.map((q) => quarterlyEPS.get(q));
  if (values.some((v) => v === undefined)) return null;
  return (values as number[]).reduce((sum, v) => sum + v, 0);
}

/**
 * Computes average PER for a quarter from daily PER data.
 * Filters out PER <= 0 (losses or missing data).
 */
export function calcQuarterlyAvgPER(
  perDaily: FinMindPERRow[],
  quarter: string
): number | null {
  const [start, end] = quarterToDateRange(quarter);
  const rows = perDaily.filter(
    (r) => r.date >= start && r.date <= end && r.PER > 0
  );
  if (rows.length === 0) return null;
  return rows.reduce((s, r) => s + r.PER, 0) / rows.length;
}

/**
 * Computes average close price for a quarter from daily price data.
 * estimatedPE = avgPrice / trailingEPS.
 */
export function calcQuarterlyAvgPrice(
  prices: FinMindPriceRow[],
  quarter: string
): number | null {
  const [start, end] = quarterToDateRange(quarter);
  const rows = prices.filter((r) => r.date >= start && r.date <= end);
  if (rows.length === 0) return null;
  return rows.reduce((s, r) => s + r.close, 0) / rows.length;
}

/**
 * Computes bias statistics using population standard deviation.
 */
export function calcBiasStats(biases: number[]): BiasStats {
  if (biases.length === 0) {
    return { mean: 0, stdDev: 0, sampleCount: 0, biases: [] };
  }
  const mean = biases.reduce((s, b) => s + b, 0) / biases.length;
  const variance =
    biases.reduce((s, b) => s + Math.pow(b - mean, 2), 0) / biases.length;
  const stdDev = Math.sqrt(variance);
  return { mean, stdDev, sampleCount: biases.length, biases };
}

/**
 * Computes cheap / fair / expensive price targets.
 * sigma is the n in (μ ± nσ). Bias values are decimals (0.15 = 15%).
 */
export function calcPriceTargets(
  forecastEPS: number,
  forecastPE: number,
  stats: BiasStats,
  sigma: number = 1
): PriceTargets {
  const base = forecastEPS * forecastPE;
  return {
    cheap: base * (1 + stats.mean - sigma * stats.stdDev),
    fair: base * (1 + stats.mean),
    expensive: base * (1 + stats.mean + sigma * stats.stdDev),
  };
}

/**
 * Main orchestrator: takes raw API data + user inputs and produces StockAnalysis.
 */
export function computeStockAnalysis(
  raw: StockRawData,
  forecastEPS: number,
  sigma: number
): StockAnalysis {
  const quarterlyEPS = extractQuarterlyEPS(raw.financials);
  const epsQuarters = Array.from(quarterlyEPS.keys()).sort();

  const history: QuarterlyPE[] = [];

  for (const quarter of epsQuarters) {
    const trailingEPS = calcTrailingEPS(quarterlyEPS, quarter);
    if (trailingEPS === null || trailingEPS <= 0) continue;

    const avgPER = calcQuarterlyAvgPER(raw.per, quarter);
    if (avgPER === null) continue;

    const avgPrice = calcQuarterlyAvgPrice(raw.prices, quarter);
    if (avgPrice === null) continue;

    const estimatedPE = avgPrice / trailingEPS;
    const bias = (avgPER - estimatedPE) / estimatedPE;

    const [, quarterEndDate] = quarterToDateRange(quarter);

    history.push({
      period: quarter,
      quarterEndDate,
      trailingEPS,
      avgPER,
      estimatedPE,
      bias,
    });
  }

  const stats = calcBiasStats(history.map((h) => h.bias));

  const sortedPrices = [...raw.prices].sort((a, b) =>
    b.date.localeCompare(a.date)
  );
  const currentPrice = sortedPrices[0]?.close ?? 0;
  const forecastPE = forecastEPS > 0 ? currentPrice / forecastEPS : 0;

  const priceTargets = calcPriceTargets(forecastEPS, forecastPE, stats, sigma);

  return {
    id: raw.ticker,
    ticker: raw.ticker,
    name: raw.name,
    currentPrice,
    forecastEPS,
    forecastPE,
    history,
    stats,
    priceTargets,
    sigma,
    updatedAt: new Date().toISOString(),
  };
}
