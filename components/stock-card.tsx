"use client";

import { RefreshCw, Trash2 } from "lucide-react";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import type { StockAnalysis } from "@/lib/types";
import { PriceTargetBand } from "./price-target-band";
import { BiasChart } from "./bias-chart";
import { StatsFooter } from "./stats-footer";

interface StockCardProps {
  analysis: StockAnalysis;
  onRefresh: (ticker: string) => void;
  onRemove: (ticker: string) => void;
  isLoading: boolean;
}

export function StockCard({
  analysis,
  onRefresh,
  onRemove,
  isLoading,
}: StockCardProps) {
  return (
    <Card className="w-full">
      <CardHeader className="flex flex-row items-start justify-between pb-2">
        <div>
          <h2 className="text-xl font-bold">{analysis.name}</h2>
          <p className="text-sm text-muted-foreground">{analysis.ticker}</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => onRefresh(analysis.ticker)}
            disabled={isLoading}
            title="重新整理"
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
            />
          </Button>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" size="icon" title="刪除">
                <Trash2 className="h-4 w-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>確認刪除</AlertDialogTitle>
                <AlertDialogDescription>
                  確定要刪除 {analysis.ticker}（{analysis.name}）的分析卡片嗎？
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>取消</AlertDialogCancel>
                <AlertDialogAction onClick={() => onRemove(analysis.ticker)}>
                  確認刪除
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        <PriceTargetBand
          currentPrice={analysis.currentPrice}
          targets={analysis.priceTargets}
        />
        <BiasChart
          history={analysis.history}
          stats={analysis.stats}
          sigma={analysis.sigma}
        />
      </CardContent>

      <CardFooter>
        <StatsFooter
          stats={analysis.stats}
          forecastEPS={analysis.forecastEPS}
          forecastPE={analysis.forecastPE}
          updatedAt={analysis.updatedAt}
        />
      </CardFooter>
    </Card>
  );
}
