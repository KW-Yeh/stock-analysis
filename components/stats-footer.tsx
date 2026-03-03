import type { BiasStats } from "@/lib/types";

interface StatsFooterProps {
  stats: BiasStats;
  forecastEPS: number;
  forecastPE: number;
  updatedAt: string;
}

function fmt2(n: number): string {
  return n.toFixed(2);
}

function fmtPct(n: number): string {
  return `${(n * 100).toFixed(1)}%`;
}

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleString("zh-TW", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function StatsFooter({
  stats,
  forecastEPS,
  forecastPE,
  updatedAt,
}: StatsFooterProps) {
  const noData = stats.sampleCount === 0;

  return (
    <div className="w-full text-sm text-muted-foreground">
      <div className="grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-4">
        <div>
          <span className="font-medium">預估EPS</span>：{fmt2(forecastEPS)}
        </div>
        <div>
          <span className="font-medium">預估PE</span>：
          {noData ? "N/A" : fmt2(forecastPE)}
        </div>
        <div>
          <span className="font-medium">μ（均值）</span>：
          {noData ? "N/A" : fmtPct(stats.mean)}
        </div>
        <div>
          <span className="font-medium">σ（標準差）</span>：
          {noData ? "N/A" : fmtPct(stats.stdDev)}
        </div>
        <div>
          <span className="font-medium">樣本數</span>：
          {noData ? "N/A" : `${stats.sampleCount} 季`}
        </div>
        <div className="col-span-1 sm:col-span-3 sm:text-right">
          更新：{fmtDate(updatedAt)}
        </div>
      </div>
    </div>
  );
}
