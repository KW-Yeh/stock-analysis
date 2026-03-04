"use client";

import { useState, useEffect, useCallback } from "react";
import {
  getRecentTickers,
  upsertRecentTicker,
  type RecentTicker,
} from "@/lib/idb";

export function useRecentTickers() {
  const [recentTickers, setRecentTickers] = useState<RecentTicker[]>([]);

  useEffect(() => {
    getRecentTickers().then(setRecentTickers).catch(() => {});
  }, []);

  const addRecent = useCallback(async (ticker: string, name: string) => {
    await upsertRecentTicker({ ticker, name, timestamp: Date.now() });
    getRecentTickers().then(setRecentTickers).catch(() => {});
  }, []);

  return { recentTickers, addRecent };
}
