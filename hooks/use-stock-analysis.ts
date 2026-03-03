"use client";

import { useReducer, useCallback } from "react";
import type { AppState, AppAction, StockAnalysis } from "@/lib/types";
import { computeStockAnalysis } from "@/lib/calculator";

function reducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case "SET_LOADING":
      return {
        ...state,
        loading: { ...state.loading, [action.payload]: true },
        errors: { ...state.errors, [action.payload]: "" },
      };

    case "ADD_STOCK": {
      const exists = state.stocks.some(
        (s) => s.ticker === action.payload.ticker
      );
      if (exists) {
        return {
          ...state,
          stocks: state.stocks.map((s) =>
            s.ticker === action.payload.ticker ? action.payload : s
          ),
          loading: { ...state.loading, [action.payload.ticker]: false },
        };
      }
      return {
        ...state,
        stocks: [...state.stocks, action.payload],
        loading: { ...state.loading, [action.payload.ticker]: false },
      };
    }

    case "REMOVE_STOCK":
      return {
        ...state,
        stocks: state.stocks.filter((s) => s.ticker !== action.payload),
        loading: { ...state.loading, [action.payload]: false },
        errors: { ...state.errors, [action.payload]: "" },
      };

    case "REFRESH_STOCK":
      return {
        ...state,
        stocks: state.stocks.map((s) =>
          s.ticker === action.payload.ticker ? action.payload : s
        ),
        loading: { ...state.loading, [action.payload.ticker]: false },
      };

    case "SET_ERROR":
      return {
        ...state,
        loading: { ...state.loading, [action.payload.ticker]: false },
        errors: {
          ...state.errors,
          [action.payload.ticker]: action.payload.message,
        },
      };

    case "CLEAR_ERROR":
      return {
        ...state,
        errors: { ...state.errors, [action.payload]: "" },
      };

    default:
      return state;
  }
}

const initialState: AppState = {
  stocks: [],
  loading: {},
  errors: {},
};

export function useStockAnalysis() {
  const [state, dispatch] = useReducer(reducer, initialState);

  const fetchAndAdd = useCallback(
    async (ticker: string, forecastEPS: number, sigma: number) => {
      dispatch({ type: "SET_LOADING", payload: ticker });
      try {
        const res = await fetch(`/api/stock/${ticker}`);
        if (!res.ok) {
          const body = await res.json();
          throw new Error(body.error ?? `HTTP ${res.status}`);
        }
        const raw = await res.json();
        const analysis: StockAnalysis = computeStockAnalysis(
          raw,
          forecastEPS,
          sigma
        );
        dispatch({ type: "ADD_STOCK", payload: analysis });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "查詢失敗，請稍後再試";
        dispatch({ type: "SET_ERROR", payload: { ticker, message } });
      }
    },
    []
  );

  const removeStock = useCallback((ticker: string) => {
    dispatch({ type: "REMOVE_STOCK", payload: ticker });
  }, []);

  const refreshStock = useCallback(
    async (ticker: string) => {
      const existing = state.stocks.find((s) => s.ticker === ticker);
      if (!existing) return;

      dispatch({ type: "SET_LOADING", payload: ticker });
      try {
        const res = await fetch(`/api/stock/${ticker}`);
        if (!res.ok) {
          const body = await res.json();
          throw new Error(body.error ?? `HTTP ${res.status}`);
        }
        const raw = await res.json();
        const analysis: StockAnalysis = computeStockAnalysis(
          raw,
          existing.forecastEPS,
          existing.sigma
        );
        dispatch({ type: "REFRESH_STOCK", payload: analysis });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "重新整理失敗，請稍後再試";
        dispatch({ type: "SET_ERROR", payload: { ticker, message } });
      }
    },
    [state.stocks]
  );

  return { state, fetchAndAdd, removeStock, refreshStock };
}
