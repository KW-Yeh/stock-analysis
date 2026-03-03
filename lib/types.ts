// FinMind raw API types
export interface FinMindPERRow {
  date: string;
  stock_id: string;
  dividend_yield: number;
  PER: number;
  PBR: number;
}

export interface FinMindFinancialRow {
  date: string;
  stock_id: string;
  type: string;
  value: number;
  origin_name: string;
}

export interface FinMindPriceRow {
  date: string;
  stock_id: string;
  open: number;
  max: number;
  min: number;
  close: number;
  spread: number;
  Trading_Volume: number;
  Trading_money: number;
  Trading_turnover: number;
}

// Raw proxy response from Next.js API route
export interface StockRawData {
  ticker: string;
  name: string;
  per: FinMindPERRow[];
  financials: FinMindFinancialRow[];
  prices: FinMindPriceRow[];
}

// Computed analysis types
export interface QuarterlyPE {
  period: string;          // "2023Q1"
  quarterEndDate: string;  // "2023-03-31"
  trailingEPS: number;
  avgPER: number;
  estimatedPE: number;     // avgPrice / trailingEPS
  bias: number;            // (avgPER - estimatedPE) / estimatedPE, stored as decimal
}

export interface BiasStats {
  mean: number;
  stdDev: number;
  sampleCount: number;
  biases: number[];
}

export interface PriceTargets {
  cheap: number;
  fair: number;
  expensive: number;
}

export interface StockAnalysis {
  id: string;
  ticker: string;
  name: string;
  currentPrice: number;
  forecastEPS: number;
  forecastPE: number;
  history: QuarterlyPE[];
  stats: BiasStats;
  priceTargets: PriceTargets;
  sigma: number;
  updatedAt: string;
}

// State management types
export type LoadingState = { [ticker: string]: boolean };

export interface AppState {
  stocks: StockAnalysis[];
  loading: LoadingState;
  errors: { [ticker: string]: string };
}

export type AppAction =
  | { type: "ADD_STOCK"; payload: StockAnalysis }
  | { type: "REMOVE_STOCK"; payload: string }
  | { type: "REFRESH_STOCK"; payload: StockAnalysis }
  | { type: "SET_LOADING"; payload: string }
  | { type: "SET_ERROR"; payload: { ticker: string; message: string } }
  | { type: "CLEAR_ERROR"; payload: string };
