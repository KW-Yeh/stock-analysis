export const FINMIND_BASE_URL = "https://api.finmindtrade.com/api/v4/data";
export const DATA_START_DATE = "2019-01-01";
export const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes

export const SIGMA_OPTIONS = [
  { label: "1σ (68%)", value: "1" },
  { label: "2σ (95%)", value: "2" },
];

export const BAND_COLORS = {
  cheap: "#22c55e",
  fair: "#eab308",
  expensive: "#ef4444",
};
