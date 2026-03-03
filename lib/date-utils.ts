/**
 * Converts a date string to its quarter identifier.
 * "2023-03-31" → "2023Q1", "2023-04-01" → "2023Q2"
 */
export function dateToQuarter(dateStr: string): string {
  const month = parseInt(dateStr.slice(5, 7), 10);
  const year = dateStr.slice(0, 4);
  const q = Math.ceil(month / 3);
  return `${year}Q${q}`;
}

/**
 * Returns the last 4 quarters ending AT the given quarter (inclusive), in chronological order.
 * "2023Q3" → ["2022Q4", "2023Q1", "2023Q2", "2023Q3"]
 */
export function getLastFourQuarters(quarter: string): string[] {
  const [yearStr, qStr] = quarter.split("Q");
  const year = parseInt(yearStr, 10);
  const q = parseInt(qStr, 10);

  const result: string[] = [];
  for (let i = 3; i >= 0; i--) {
    let offsetQ = q - i;
    let offsetYear = year;
    while (offsetQ <= 0) {
      offsetQ += 4;
      offsetYear -= 1;
    }
    result.push(`${offsetYear}Q${offsetQ}`);
  }
  return result;
}

/**
 * Returns [startDate, endDate] for a quarter.
 * "2023Q1" → ["2023-01-01", "2023-03-31"]
 */
export function quarterToDateRange(quarter: string): [string, string] {
  const [yearStr, qStr] = quarter.split("Q");
  const year = yearStr;
  const q = parseInt(qStr, 10);

  const startMonth = String((q - 1) * 3 + 1).padStart(2, "0");
  const endMonthMap: Record<number, string> = {
    1: `${year}-03-31`,
    2: `${year}-06-30`,
    3: `${year}-09-30`,
    4: `${year}-12-31`,
  };
  const startDate = `${year}-${startMonth}-01`;
  const endDate = endMonthMap[q];
  return [startDate, endDate];
}

/**
 * Gets all quarters between two quarter strings (inclusive), in chronological order.
 */
export function getQuarterRange(from: string, to: string): string[] {
  const quarters: string[] = [];
  const [fromYearStr, fromQStr] = from.split("Q");
  let year = parseInt(fromYearStr, 10);
  let q = parseInt(fromQStr, 10);
  const [toYear, toQ] = to.split("Q").map(Number);

  while (year < toYear || (year === toYear && q <= toQ)) {
    quarters.push(`${year}Q${q}`);
    q++;
    if (q > 4) {
      q = 1;
      year++;
    }
  }
  return quarters;
}

/**
 * Returns today's date as "YYYY-MM-DD".
 */
export function todayString(): string {
  return new Date().toISOString().slice(0, 10);
}
