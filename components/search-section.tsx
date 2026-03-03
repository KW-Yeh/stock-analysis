"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SIGMA_OPTIONS } from "@/lib/constants";

interface SearchSectionProps {
  onSearch: (ticker: string, forecastEPS: number, sigma: number) => void;
  isLoading: boolean;
}

export function SearchSection({ onSearch, isLoading }: SearchSectionProps) {
  const [ticker, setTicker] = useState("");
  const [eps, setEps] = useState("");
  const [sigma, setSigma] = useState("1");
  const [errors, setErrors] = useState<{ ticker?: string; eps?: string }>({});
  const [epsLoading, setEpsLoading] = useState(false);
  const [epsHint, setEpsHint] = useState<string | null>(null);

  async function fetchTrailingEPS(t: string) {
    if (!/^\d{4,6}$/.test(t)) return;
    setEpsLoading(true);
    setEpsHint(null);
    try {
      const res = await fetch(`/api/eps/${t}`);
      const data = await res.json();
      if (!res.ok || data.trailingEPS == null) return;
      const value = parseFloat(data.trailingEPS.toFixed(2));
      setEps(String(value));
      setEpsHint(`近四季累計（${data.latestQuarter}）`);
    } catch {
      // silently ignore — user can still type EPS manually
    } finally {
      setEpsLoading(false);
    }
  }

  function handleTickerBlur() {
    const t = ticker.trim().toUpperCase();
    if (t) fetchTrailingEPS(t);
  }

  function validate(): boolean {
    const newErrors: { ticker?: string; eps?: string } = {};

    if (!ticker.trim()) {
      newErrors.ticker = "請輸入股票代號";
    } else if (!/^\d{4,6}$/.test(ticker.trim())) {
      newErrors.ticker = "股票代號應為 4~6 位數字";
    }

    const epsNum = parseFloat(eps);
    if (!eps.trim()) {
      newErrors.eps = "請輸入預估 EPS";
    } else if (isNaN(epsNum) || epsNum === 0) {
      newErrors.eps = "請輸入有效的 EPS 數值（不可為 0）";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    onSearch(ticker.trim().toUpperCase(), parseFloat(eps), parseInt(sigma, 10));
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 rounded-xl border bg-card p-6 shadow-sm"
    >
      {/* Input row — height never changes regardless of errors */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="ticker">股票代號</Label>
          <Input
            id="ticker"
            placeholder="例：2330"
            value={ticker}
            onChange={(e) => {
              setTicker(e.target.value);
              setEpsHint(null);
            }}
            onBlur={handleTickerBlur}
            className="w-36"
            maxLength={6}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between">
            <Label htmlFor="eps">預估 EPS</Label>
            {epsHint && (
              <span className="text-xs text-muted-foreground">{epsHint}</span>
            )}
          </div>
          <Input
            id="eps"
            placeholder={epsLoading ? "查詢中…" : "例：40.00"}
            type="number"
            step="0.01"
            value={eps}
            onChange={(e) => {
              setEps(e.target.value);
              setEpsHint(null);
            }}
            disabled={epsLoading}
            className="w-36"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="sigma">信心區間</Label>
          <Select value={sigma} onValueChange={setSigma}>
            <SelectTrigger id="sigma" className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SIGMA_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button type="submit" disabled={isLoading || epsLoading}>
          {isLoading ? "查詢中…" : "查詢分析"}
        </Button>
      </div>

      {/* Error row — appears below inputs, never shifts them */}
      {(errors.ticker || errors.eps) && (
        <div className="flex flex-col gap-1 sm:flex-row sm:gap-4">
          <p className="w-36 text-xs text-destructive">{errors.ticker}</p>
          <p className="w-36 text-xs text-destructive">{errors.eps}</p>
        </div>
      )}
    </form>
  );
}
