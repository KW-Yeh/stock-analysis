"use client";

import type { PriceTargets } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface PriceTargetBandProps {
  currentPrice: number;
  targets: PriceTargets;
}

function fmt(n: number): string {
  return n.toFixed(2);
}

export function PriceTargetBand({ currentPrice, targets }: PriceTargetBandProps) {
  const { cheap, fair, expensive } = targets;

  // Buffer so the price marker is visible even at extremes
  const buffer = (expensive - cheap) * 0.15;
  const min = cheap - buffer;
  const max = expensive + buffer;
  const range = max - min;

  // Positions as percentages
  const cheapPct = ((cheap - min) / range) * 100;
  const fairPct = ((fair - min) / range) * 100;
  const expensivePct = ((expensive - min) / range) * 100;

  const rawPricePct = ((currentPrice - min) / range) * 100;
  const pricePct = Math.max(2, Math.min(98, rawPricePct));

  const isAboveExpensive = currentPrice > expensive;
  const isBelowCheap = currentPrice < cheap;

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-medium text-muted-foreground">合理股價區間</h3>

      {/* Labels */}
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>便宜 {fmt(cheap)}</span>
        <span>合理 {fmt(fair)}</span>
        <span>昂貴 {fmt(expensive)}</span>
      </div>

      {/* Color band */}
      <div className="relative h-7 w-full overflow-hidden rounded-full">
        {/* Green: below cheap */}
        <div
          className="absolute left-0 top-0 h-full bg-green-500"
          style={{ width: `${cheapPct}%` }}
        />
        {/* Yellow: cheap → fair */}
        <div
          className="absolute top-0 h-full bg-yellow-400"
          style={{ left: `${cheapPct}%`, width: `${fairPct - cheapPct}%` }}
        />
        {/* Orange: fair → expensive */}
        <div
          className="absolute top-0 h-full bg-orange-400"
          style={{ left: `${fairPct}%`, width: `${expensivePct - fairPct}%` }}
        />
        {/* Red: above expensive */}
        <div
          className="absolute right-0 top-0 h-full bg-red-500"
          style={{ left: `${expensivePct}%` }}
        />

        {/* Current price marker */}
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <div
                className="absolute top-0 h-full w-1 cursor-pointer bg-white shadow-lg"
                style={{
                  left: `${pricePct}%`,
                  transform: "translateX(-50%)",
                }}
              />
            </TooltipTrigger>
            <TooltipContent>
              <p>現價 {fmt(currentPrice)}</p>
              {isAboveExpensive && (
                <p className="text-red-400">高於昂貴價</p>
              )}
              {isBelowCheap && (
                <p className="text-green-400">低於便宜價</p>
              )}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      {/* Current price badge */}
      <div className="flex items-center justify-center gap-2">
        <Badge
          variant={
            isAboveExpensive
              ? "destructive"
              : isBelowCheap
              ? "outline"
              : "secondary"
          }
        >
          現價：{fmt(currentPrice)}
        </Badge>
        {isAboveExpensive && (
          <span className="text-xs text-destructive">偏貴</span>
        )}
        {isBelowCheap && (
          <span className="text-xs text-green-600">低估</span>
        )}
      </div>
    </div>
  );
}
