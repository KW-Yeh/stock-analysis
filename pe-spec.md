# 本益比分析工具 — 實作規格書 v2

> **技術棧**：Next.js (App Router) + React + TailwindCSS + shadcn/ui  
> **資料來源**：FinMind API v4（台股）  
> **架構**：前端 SPA + Next.js API Route 代理 FinMind

---

## 一、產品概述

單頁應用（SPA），使用者輸入台股代號與預估 EPS，系統自動從 FinMind 抓取歷史 PER、財報 EPS、股價資料，計算預估本益比並與歷史數據比對，產出合理進出場價格區間。

---

## 二、核心概念與計算邏輯

### 2-1. 基礎公式

- **預估本益比** = 現價 ÷ 預估 EPS
- **合理股價** = 預估 EPS × 合理本益比
- **本益比誤差 (Bias)** = (實際 PE − 預估 PE) ÷ 預估 PE × 100%

### 2-2. 合理區間推導

從歷史誤差的統計分佈（平均值 μ、標準差 σ）來修正預估本益比：

| 區間   | 計算方式                              | 意義               |
| ------ | ------------------------------------- | ------------------ |
| 便宜價 | 預估 EPS × 預估 PE × (1 + μ − nσ)    | 偏低估，適合進場   |
| 合理價 | 預估 EPS × 預估 PE × (1 + μ)          | 歷史中位修正值     |
| 昂貴價 | 預估 EPS × 預估 PE × (1 + μ + nσ)    | 偏高估，考慮出場   |

使用者可自行選擇 n = 1 或 n = 2 作為信心區間。

### 2-3. 歷史 Bias 近似方法

FinMind 沒有法人預估 EPS（consensus estimate），這是所有免費 API 的共同限制。替代做法：用「前一季公佈時的 trailing 4Q EPS」當作當時市場上可得的最佳預估，與實際季末 PER 比對來計算歷史 Bias。不是真正的 consensus estimate，但在免費資料的限制下是最合理的近似。

「未來預估 EPS」則由使用者手動輸入（可從券商 App、財報狗、CMoney 等來源取得）。

---

## 三、FinMind API 對接

### 3-1. 使用的資料集

| 資料集                            | 用途                    | 回傳欄位                                                   |
| --------------------------------- | ----------------------- | ---------------------------------------------------------- |
| `TaiwanStockPER`                  | 歷史每日 PER / PBR      | `date`, `stock_id`, `dividend_yield`, `PER`, `PBR`         |
| `TaiwanStockFinancialStatements`  | 季度財報（含 EPS）       | `date`, `stock_id`, `type`, `value`, `origin_name`         |
| `TaiwanStockPrice`               | 股價日成交資訊           | `date`, `stock_id`, `open`, `max`, `min`, `close`, `spread`, `Trading_Volume`, `Trading_money`, `Trading_turnover` |

### 3-2. API 呼叫格式

統一端點：

```
GET https://api.finmindtrade.com/api/v4/data
```

共用 query params：

```typescript
interface FinMindQuery {
  dataset: string;       // 資料集名稱
  data_id?: string;      // 股票代號，如 "2330"
  start_date: string;    // "YYYY-MM-DD"
  end_date?: string;     // 可選
  token?: string;        // 可選，有 token 提高上限
}
```

統一回傳格式：

```typescript
interface FinMindResponse<T> {
  msg: string;
  status: number;
  data: T[];
}
```

### 3-3. Rate Limit

- 未帶 token：300 次 / 小時
- 註冊後帶 token：600 次 / 小時
- 每查一檔股票需打 3 個 API（PER + 財報 + 股價），免費帳號一小時約可查 100 檔
- 建議在 API Route 層做簡易 rate limit 和快取

---

## 四、資料流設計

```
前端輸入股票代號 + 預估 EPS
        ↓
Next.js API Route (/api/stock/[ticker])
        ↓ Promise.all 同時發出三個請求
  ┌────────────────────────────────────────────────┐
  │ 1. TaiwanStockPER             → 歷史每日 PER   │
  │ 2. TaiwanStockFinancialStatements → 季度 EPS   │
  │ 3. TaiwanStockPrice           → 每日股價       │
  └────────────────────────────────────────────────┘
        ↓ 整理後回傳前端
前端 calculator.ts 計算：
  → 季度 trailing EPS
  → 歷史本益比誤差 (Bias)
  → 統計 μ / σ
  → 合理股價區間
        ↓
渲染 StockCard（圖表 + 區間 + 統計）
```

---

## 五、資料結構設計

### 5-1. FinMind 原始回傳型別

```typescript
interface FinMindPERRow {
  date: string;
  stock_id: string;
  dividend_yield: number;
  PER: number;
  PBR: number;
}

interface FinMindFinancialRow {
  date: string;
  stock_id: string;
  type: string;        // "EPS", "Revenue", etc.
  value: number;
  origin_name: string;
}

interface FinMindPriceRow {
  date: string;
  stock_id: string;
  open: number;
  max: number;
  min: number;
  close: number;
  spread: number;
  Trading_Volume: number;
  Trading_money: number;
  Trading_turnover: number;
}
```

### 5-2. 前端分析用型別

```typescript
interface QuarterlyPE {
  period: string;          // "2023Q1"
  quarterEndDate: string;  // 季末日期
  trailingEPS: number;     // 該季公佈時的近四季累計 EPS
  avgPER: number;          // 該季期間的平均 PER（從 TaiwanStockPER）
  estimatedPE: number;     // 用 trailing EPS 推算的 PE
  bias: number;            // (avgPER - estimatedPE) / estimatedPE
}

interface BiasStats {
  mean: number;            // μ — 歷史誤差平均
  stdDev: number;          // σ — 歷史誤差標準差
  sampleCount: number;     // 樣本數
  biases: number[];        // 各季 bias 原始值
}

interface PriceTargets {
  cheap: number;           // 便宜價
  fair: number;            // 合理價
  expensive: number;       // 昂貴價
}

interface StockAnalysis {
  id: string;              // 唯一識別（用 ticker）
  ticker: string;          // 股票代號
  name: string;            // 公司名稱
  currentPrice: number;    // 最新收盤價
  forecastEPS: number;     // 使用者手動輸入的預估 EPS
  forecastPE: number;      // currentPrice / forecastEPS
  history: QuarterlyPE[];  // 歷年(季)紀錄
  stats: BiasStats;        // 統計摘要
  priceTargets: PriceTargets;
  updatedAt: string;       // ISO timestamp
}
```

---

## 六、頁面結構與元件樹

```
page.tsx（主頁面）
├── SearchSection
│   ├── TickerInput（shadcn Input — 股票代號）
│   ├── ForecastEPSInput（shadcn Input — 預估 EPS）
│   ├── SigmaSelect（shadcn Select — 1σ / 2σ）
│   └── 查詢按鈕（shadcn Button）
├── ResultsGrid
│   └── StockCard[]（每檔股票一張卡）
│       ├── CardHeader（股票名稱、代號、刷新 / 刪除按鈕）
│       ├── PriceTargetBand（合理區間視覺化）
│       ├── BiasChart（歷年誤差圖表）
│       └── StatsFooter（μ、σ、樣本數、更新時間）
```

### 6-1. 元件與 shadcn 組件對應

| 自訂元件          | shadcn 組件                                     | 說明                                    |
| ----------------- | ----------------------------------------------- | --------------------------------------- |
| `SearchSection`   | `Input`, `Button`, `Select`, `Label`            | 查詢輸入區                              |
| `StockCard`       | `Card`, `CardHeader`, `CardContent`, `CardFooter` | 結果卡片容器                           |
| `PriceTargetBand` | `Badge`, `Tooltip`                              | 色塊標示便宜/合理/昂貴區間，標註現價位置 |
| `BiasChart`       | —（用 Recharts）                                 | 歷年誤差走勢圖，標示 ±nσ 範圍帶         |
| `StatsFooter`     | `Table` 或純文字                                 | 顯示統計摘要                            |
| `ConfirmDelete`   | `AlertDialog`                                   | 刪除確認                                |

### 6-2. BiasChart 規格（Recharts `ComposedChart`）

- **X 軸**：期別（2020Q1, 2020Q2...）
- **Y 軸**：Bias (%)
- **資料線**：每期的 bias 值（折線 + 散點）
- **參考帶**：`ReferenceArea` 畫出 μ ± nσ 的灰色區域
- **參考線**：`ReferenceLine` 畫 μ（虛線）和 y = 0（基準線）

### 6-3. PriceTargetBand 規格

水平價格尺（gauge-like），用 div + Tailwind 手刻：

```
|--- 便宜（綠）---|--- 合理（黃）---|--- 昂貴（紅）---|
          ▲ 現價位置（絕對定位箭頭標示）
```

---

## 七、狀態管理

單頁面，無需跨頁共享，用 `useReducer` 管理：

```typescript
type Action =
  | { type: "ADD_STOCK"; payload: StockAnalysis }
  | { type: "REMOVE_STOCK"; payload: string }         // by ticker
  | { type: "REFRESH_STOCK"; payload: StockAnalysis }  // 更新整張卡
  | { type: "SET_LOADING"; payload: string };           // ticker

function reducer(state: StockAnalysis[], action: Action): StockAnalysis[]
```

**重複判斷**：`ADD_STOCK` 時檢查 `state` 中是否已存在相同 `ticker`，若有則走 `REFRESH_STOCK` 路徑，不會重複新增卡片。

---

## 八、API Route 實作

```typescript
// app/api/stock/[ticker]/route.ts

const FINMIND_BASE = "https://api.finmindtrade.com/api/v4/data";

export async function GET(
  req: Request,
  { params }: { params: { ticker: string } }
) {
  const { ticker } = params;
  const token = process.env.FINMIND_TOKEN || "";
  const startDate = "2019-01-01"; // 近 5~6 年資料

  const headers: Record<string, string> = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const buildURL = (dataset: string) => {
    const qs = new URLSearchParams({
      dataset,
      data_id: ticker,
      start_date: startDate,
    });
    return `${FINMIND_BASE}?${qs}`;
  };

  const [perRes, epsRes, priceRes] = await Promise.all([
    fetch(buildURL("TaiwanStockPER"), { headers }),
    fetch(buildURL("TaiwanStockFinancialStatements"), { headers }),
    fetch(buildURL("TaiwanStockPrice"), { headers }),
  ]);

  const [perData, epsData, priceData] = await Promise.all([
    perRes.json(),
    epsRes.json(),
    priceRes.json(),
  ]);

  return Response.json({
    ticker,
    per: perData.data,          // FinMindPERRow[]
    financials: epsData.data,   // FinMindFinancialRow[]
    prices: priceData.data,     // FinMindPriceRow[]
  });
}
```

**快取建議**：可用 `Map<string, { data; timestamp }>` 做簡易 in-memory cache，或搭配 Next.js `unstable_cache`，設定 TTL 為 10~30 分鐘。

---

## 九、計算邏輯（calculator.ts）

```typescript
// lib/calculator.ts

/** 從財報資料中提取每季 EPS */
function extractQuarterlyEPS(
  financials: FinMindFinancialRow[]
): Map<string, number> {
  return financials
    .filter(row => row.type === "EPS")
    .reduce((map, row) => {
      const q = dateToQuarter(row.date); // "2023-03-31" → "2023Q1"
      map.set(q, row.value);
      return map;
    }, new Map<string, number>());
}

/** 計算近四季累計 EPS（trailing 12M） */
function calcTrailingEPS(
  quarterlyEPS: Map<string, number>,
  targetQuarter: string
): number | null {
  const quarters = getLastFourQuarters(targetQuarter);
  const values = quarters.map(q => quarterlyEPS.get(q));
  if (values.some(v => v === undefined)) return null;
  return values.reduce((sum, v) => sum! + v!, 0);
}

/** 從 TaiwanStockPER 日資料中取該季所有交易日 PER 的平均 */
function calcQuarterlyAvgPER(
  perDaily: FinMindPERRow[],
  quarter: string
): number {
  const [start, end] = quarterToDateRange(quarter);
  const rows = perDaily.filter(
    r => r.date >= start && r.date <= end && r.PER > 0
  );
  if (rows.length === 0) return 0;
  return rows.reduce((s, r) => s + r.PER, 0) / rows.length;
}

/** 計算歷史本益比誤差統計 */
function calcBiasStats(biases: number[]): BiasStats {
  const mean = biases.reduce((s, b) => s + b, 0) / biases.length;
  const stdDev = Math.sqrt(
    biases.reduce((s, b) => s + (b - mean) ** 2, 0) / biases.length
  );
  return { mean, stdDev, sampleCount: biases.length, biases };
}

/** 計算合理股價區間 */
function calcPriceTargets(
  forecastEPS: number,
  forecastPE: number,
  stats: BiasStats,
  sigma: number = 1
): PriceTargets {
  return {
    cheap:     forecastEPS * forecastPE * (1 + stats.mean - sigma * stats.stdDev),
    fair:      forecastEPS * forecastPE * (1 + stats.mean),
    expensive: forecastEPS * forecastPE * (1 + stats.mean + sigma * stats.stdDev),
  };
}
```

**工具函式**（`dateToQuarter`, `getLastFourQuarters`, `quarterToDateRange`）負責日期與季度之間的轉換，獨立成 `lib/date-utils.ts`。

---

## 十、檔案結構

```
src/
├── app/
│   ├── page.tsx                              // 主頁面
│   ├── layout.tsx                            // 全域 layout
│   └── api/
│       └── stock/
│           └── [ticker]/
│               └── route.ts                  // 代理 FinMind API
├── components/
│   ├── search-section.tsx                    // 查詢輸入區
│   ├── stock-card.tsx                        // 結果卡片
│   ├── price-target-band.tsx                 // 合理區間視覺化
│   ├── bias-chart.tsx                        // 歷年誤差圖表
│   └── stats-footer.tsx                      // 統計摘要
├── lib/
│   ├── types.ts                              // 所有 TypeScript 型別
│   ├── calculator.ts                         // 核心計算邏輯（純函式）
│   ├── finmind.ts                            // FinMind API 呼叫封裝
│   ├── date-utils.ts                         // 日期 / 季度轉換工具
│   └── constants.ts                          // 預設值、色碼等
└── hooks/
    └── use-stock-analysis.ts                 // 封裝 reducer + 資料載入
```

---

## 十一、開發順序

| 階段 | 內容                                          | 產出                              |
| ---- | --------------------------------------------- | --------------------------------- |
| 1    | 型別定義 + 日期工具                            | `types.ts`, `date-utils.ts`       |
| 2    | FinMind API 封裝 + API Route                  | `finmind.ts`, `route.ts`          |
| 3    | 計算邏輯 + 單元測試                            | `calculator.ts` + tests           |
| 4    | 查詢 UI（SearchSection）                       | `search-section.tsx`              |
| 5    | 結果卡片骨架（StockCard）                      | `stock-card.tsx`                  |
| 6    | 圖表元件（BiasChart + PriceTargetBand）        | `bias-chart.tsx`, `price-target-band.tsx` |
| 7    | 狀態管理 + 整合                                | `use-stock-analysis.ts`, `page.tsx` |
| 8    | 快取 / Rate Limit / 錯誤處理                  | API Route 優化                    |

---

## 十二、環境變數

```env
# .env.local
FINMIND_TOKEN=your_finmind_api_token   # 可選，有則提高 rate limit
```

---

## 十三、注意事項

1. **FinMind Rate Limit**：免費 300/hr，帶 token 600/hr。建議加 API Route 層快取。
2. **預估 EPS 來源**：FinMind 無 consensus estimate，需使用者手動輸入。
3. **歷史 Bias 近似**：用前季 trailing EPS 替代歷史預估值，非精確但為免費資料下的最佳近似。
4. **PER 異常值**：TaiwanStockPER 中 PER ≤ 0 的資料（虧損股）應過濾，避免污染統計。
5. **財報公佈時差**：台股季報公佈有延遲（Q1 約 5 月中、Q2 約 8 月中、Q3 約 11 月中、Q4/年報約隔年 3 月底），計算 trailing EPS 時需考慮資料可得性。
