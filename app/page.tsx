"use client";

import { useStockAnalysis } from "@/hooks/use-stock-analysis";
import { SearchSection } from "@/components/search-section";
import { StockCard } from "@/components/stock-card";

export default function Home() {
  const { state, fetchAndAdd, removeStock, refreshStock } = useStockAnalysis();

  const isAnyLoading = Object.values(state.loading).some(Boolean);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-6">
          <h1 className="text-2xl font-bold">台股本益比分析</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            輸入股票代號與預估 EPS，分析歷史本益比誤差與合理股價區間
          </p>
        </div>
      </header>

      <main className="container mx-auto space-y-8 px-4 py-8">
        <SearchSection onSearch={fetchAndAdd} isLoading={isAnyLoading} />

        {/* Error messages */}
        {Object.entries(state.errors).map(([ticker, msg]) =>
          msg ? (
            <div
              key={ticker}
              className="rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive"
            >
              <span className="font-medium">{ticker}</span>：{msg}
            </div>
          ) : null
        )}

        {/* Results grid */}
        {state.stocks.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {state.stocks.map((analysis) => (
              <StockCard
                key={analysis.ticker}
                analysis={analysis}
                onRefresh={refreshStock}
                onRemove={removeStock}
                isLoading={state.loading[analysis.ticker] ?? false}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-24 text-muted-foreground">
            <p className="text-lg">尚未查詢任何股票</p>
            <p className="mt-2 text-sm">請在上方輸入股票代號開始分析</p>
          </div>
        )}
      </main>
    </div>
  );
}
