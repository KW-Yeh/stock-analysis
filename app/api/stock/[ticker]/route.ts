import { NextRequest, NextResponse } from "next/server";
import { fetchStockData } from "@/lib/finmind";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ ticker: string }> }
) {
  const { ticker } = await params;
  const upperTicker = ticker.toUpperCase().trim();

  if (!upperTicker || !/^\d{4,6}$/.test(upperTicker)) {
    return NextResponse.json(
      { error: "股票代號格式錯誤，請輸入 4~6 位數字（如 2330）" },
      { status: 400 }
    );
  }

  const token = process.env.FINMIND_TOKEN ?? "";

  try {
    const data = await fetchStockData(upperTicker, token);
    return NextResponse.json({
      ticker: upperTicker,
      name: data.name,
      per: data.per,
      financials: data.financials,
      prices: data.prices,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
