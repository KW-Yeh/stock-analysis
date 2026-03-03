import { FINMIND_BASE_URL, DATA_START_DATE } from "@/lib/constants";
import type {
  FinMindPERRow,
  FinMindFinancialRow,
  FinMindPriceRow,
} from "@/lib/types";

interface FinMindResponse<T> {
  msg: string;
  status: number;
  data: T[];
}

function buildURL(
  dataset: string,
  ticker: string,
  token: string,
  startDate = DATA_START_DATE
): string {
  const qs = new URLSearchParams({
    dataset,
    data_id: ticker,
    start_date: startDate,
    ...(token ? { token } : {}),
  });
  return `${FINMIND_BASE_URL}?${qs}`;
}

export async function fetchStockData(ticker: string, token = "") {
  const [perRes, financialsRes, pricesRes, infoRes] = await Promise.all([
    fetch(buildURL("TaiwanStockPER", ticker, token), {
      next: { revalidate: 900 },
    }),
    fetch(buildURL("TaiwanStockFinancialStatements", ticker, token), {
      next: { revalidate: 900 },
    }),
    fetch(buildURL("TaiwanStockPrice", ticker, token), {
      next: { revalidate: 900 },
    }),
    fetch(buildURL("TaiwanStockInfo", ticker, token, "1900-01-01"), {
      next: { revalidate: 3600 },
    }),
  ]);

  const [perJson, financialsJson, pricesJson, infoJson] = await Promise.all([
    perRes.json() as Promise<FinMindResponse<FinMindPERRow>>,
    financialsRes.json() as Promise<FinMindResponse<FinMindFinancialRow>>,
    pricesRes.json() as Promise<FinMindResponse<FinMindPriceRow>>,
    infoRes.json(),
  ]);

  if (
    perJson.status !== 200 ||
    financialsJson.status !== 200 ||
    pricesJson.status !== 200
  ) {
    const errMsg =
      perJson.msg || financialsJson.msg || pricesJson.msg || "FinMind API error";
    throw new Error(errMsg);
  }

  // TaiwanStockInfo may return all stocks; filter by stock_id
  const infoRow = infoJson?.data?.find(
    (r: { stock_id: string }) => r.stock_id === ticker
  );
  const name: string = infoRow?.company_name ?? ticker;

  return {
    per: perJson.data,
    financials: financialsJson.data,
    prices: pricesJson.data,
    name,
  };
}
