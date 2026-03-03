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
      className="flex flex-col gap-4 rounded-xl border bg-card p-6 shadow-sm sm:flex-row sm:items-end"
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="ticker">股票代號</Label>
        <Input
          id="ticker"
          placeholder="例：2330"
          value={ticker}
          onChange={(e) => setTicker(e.target.value)}
          className="w-36"
          maxLength={6}
        />
        {errors.ticker && (
          <p className="text-xs text-destructive">{errors.ticker}</p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="eps">預估 EPS</Label>
        <Input
          id="eps"
          placeholder="例：40.00"
          type="number"
          step="0.01"
          value={eps}
          onChange={(e) => setEps(e.target.value)}
          className="w-36"
        />
        {errors.eps && (
          <p className="text-xs text-destructive">{errors.eps}</p>
        )}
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

      <Button type="submit" disabled={isLoading} className="sm:self-end">
        {isLoading ? "查詢中…" : "查詢分析"}
      </Button>
    </form>
  );
}
