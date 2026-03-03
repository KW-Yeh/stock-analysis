"use client";

import {
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ReferenceArea,
  ResponsiveContainer,
} from "recharts";
import type { QuarterlyPE, BiasStats } from "@/lib/types";

interface BiasChartProps {
  history: QuarterlyPE[];
  stats: BiasStats;
  sigma: number;
}

interface ChartDataPoint {
  period: string;
  bias: number; // as percentage
}

interface TooltipProps {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: string;
}

function CustomTooltip({ active, payload, label }: TooltipProps) {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-md border bg-background p-2 text-sm shadow-md">
        <p className="font-medium">{label}</p>
        <p>Bias：{payload[0].value.toFixed(1)}%</p>
      </div>
    );
  }
  return null;
}

export function BiasChart({ history, stats, sigma }: BiasChartProps) {
  if (history.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
        資料不足，無法產生圖表
      </div>
    );
  }

  const data: ChartDataPoint[] = history.map((h) => ({
    period: h.period,
    bias: parseFloat((h.bias * 100).toFixed(2)),
  }));

  const meanPct = stats.mean * 100;
  const stdDevPct = stats.stdDev * 100;
  const upperBound = meanPct + sigma * stdDevPct;
  const lowerBound = meanPct - sigma * stdDevPct;

  return (
    <div>
      <h3 className="mb-2 text-sm font-medium text-muted-foreground">
        歷史本益比誤差（Bias）
      </h3>
      <ResponsiveContainer width="100%" height={240}>
        <ComposedChart
          data={data}
          margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
          <XAxis
            dataKey="period"
            tick={{ fontSize: 10 }}
            interval="preserveStartEnd"
          />
          <YAxis
            tickFormatter={(v: number) => `${v.toFixed(0)}%`}
            tick={{ fontSize: 10 }}
            width={45}
          />
          <Tooltip content={<CustomTooltip />} />

          {/* μ ± nσ shaded band */}
          <ReferenceArea
            y1={lowerBound}
            y2={upperBound}
            fill="#94a3b8"
            fillOpacity={0.15}
            stroke="none"
          />

          {/* Upper bound */}
          <ReferenceLine
            y={upperBound}
            stroke="#94a3b8"
            strokeDasharray="2 2"
            label={{
              value: `+${sigma}σ`,
              position: "insideTopRight",
              fontSize: 9,
              fill: "#94a3b8",
            }}
          />

          {/* Lower bound */}
          <ReferenceLine
            y={lowerBound}
            stroke="#94a3b8"
            strokeDasharray="2 2"
            label={{
              value: `-${sigma}σ`,
              position: "insideBottomRight",
              fontSize: 9,
              fill: "#94a3b8",
            }}
          />

          {/* μ mean line (dashed) */}
          <ReferenceLine
            y={meanPct}
            stroke="#64748b"
            strokeDasharray="4 4"
            label={{
              value: `μ=${meanPct.toFixed(1)}%`,
              position: "insideTopRight",
              fontSize: 10,
              fill: "#64748b",
            }}
          />

          {/* y = 0 baseline */}
          <ReferenceLine y={0} stroke="#374151" strokeWidth={1} />

          {/* Bias line */}
          <Line
            type="monotone"
            dataKey="bias"
            stroke="#3b82f6"
            strokeWidth={2}
            dot={{ r: 3, fill: "#3b82f6" }}
            activeDot={{ r: 5 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
