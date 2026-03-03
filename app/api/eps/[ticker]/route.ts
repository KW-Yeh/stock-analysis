import { NextRequest, NextResponse } from "next/server";
import { FINMIND_BASE_URL, DATA_START_DATE } from "@/lib/constants";
import { extractQuarterlyEPS, calcTrailingEPS } from "@/lib/calculator";
import { dateToQuarter } from "@/lib/date-utils";
import type { FinMindFinancialRow } from "@/lib/types";

interface FinMindResponse<T> {
  msg: string;
  status: number;
  data: T[];
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ ticker: string }> }
) {
  const { ticker } = await params;
  const upperTicker = ticker.toUpperCase().trim();

  if (!upperTicker || !/^\d{4,6}$/.test(upperTicker)) {
    return NextResponse.json(
      { error: "股票代號格式錯誤，請輸入 4~6 位數字" },
      { status: 400 }
    );
  }

  const token = process.env.FINMIND_TOKEN ?? "";
  const qs = new URLSearchParams({
    dataset: "TaiwanStockFinancialStatements",
    data_id: upperTicker,
    start_date: DATA_START_DATE,
    ...(token ? { token } : {}),
  });

  const res = await fetch(`${FINMIND_BASE_URL}?${qs}`, {
    next: { revalidate: 900 },
  });
  const json: FinMindResponse<FinMindFinancialRow> = await res.json();

  if (json.status !== 200) {
    return NextResponse.json({ error: json.msg }, { status: 502 });
  }

  const quarterlyEPS = extractQuarterlyEPS(json.data);

  // Find the most recent quarter that has EPS data
  const quarters = Array.from(quarterlyEPS.keys()).sort();
  const latestQuarter = quarters.at(-1);

  if (!latestQuarter) {
    return NextResponse.json(
      { error: "查無 EPS 資料" },
      { status: 404 }
    );
  }

  const trailingEPS = calcTrailingEPS(quarterlyEPS, latestQuarter);

  // Return recent 8 quarters for reference
  const recentQuarters = quarters
    .slice(-8)
    .reverse()
    .map((q) => ({ period: q, eps: quarterlyEPS.get(q) ?? null }));

  return NextResponse.json({
    ticker: upperTicker,
    trailingEPS,
    latestQuarter,
    recentQuarters,
  });
}
