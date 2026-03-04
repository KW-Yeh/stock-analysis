"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import type { RecentTicker } from "@/lib/idb";

interface RecentSearchesProps {
  tickers: RecentTicker[];
  onAnalyze: (ticker: string, eps: number, sigma: number) => void;
  loadingMap: { [ticker: string]: boolean };
}

export function RecentSearches({
  tickers,
  onAnalyze,
  loadingMap,
}: RecentSearchesProps) {
  const [epsLoading, setEpsLoading] = useState<{ [ticker: string]: boolean }>(
    {}
  );

  if (tickers.length === 0) return null;

  async function handleClick(ticker: string) {
    if (epsLoading[ticker] || loadingMap[ticker]) return;

    setEpsLoading((prev) => ({ ...prev, [ticker]: true }));
    try {
      const res = await fetch(`/api/eps/${ticker}`);
      if (!res.ok) return;
      const data = await res.json();
      if (data.trailingEPS == null) return;
      onAnalyze(ticker, data.trailingEPS, 1);
    } catch {
      // silently ignore
    } finally {
      setEpsLoading((prev) => ({ ...prev, [ticker]: false }));
    }
  }

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-muted-foreground">近期查詢</p>
      <div className="flex flex-wrap gap-2">
        {tickers.map((t) => {
          const busy = epsLoading[t.ticker] || loadingMap[t.ticker];
          return (
            <button
              key={t.ticker}
              onClick={() => handleClick(t.ticker)}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-full border bg-background px-3 py-1 text-sm transition-colors hover:bg-accent hover:text-accent-foreground disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy && <Loader2 className="h-3 w-3 animate-spin" />}
              {t.name !== t.ticker ? (
                <>
                  <span>{t.name}</span>
                  <span className="text-muted-foreground">{t.ticker}</span>
                </>
              ) : (
                <span>{t.ticker}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
