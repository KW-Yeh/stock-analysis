export interface RecentTicker {
  ticker: string;
  name: string;
  timestamp: number;
}

const DB_NAME = "stock-analysis";
const STORE = "recentTickers";
const VERSION = 1;
const MAX = 10;

function openDB(): Promise<IDBDatabase> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("IndexedDB not available (SSR)"));
  }
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, VERSION);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE, { keyPath: "ticker" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function getRecentTickers(): Promise<RecentTicker[]> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const req = tx.objectStore(STORE).getAll();
      req.onsuccess = () => {
        const rows: RecentTicker[] = req.result;
        rows.sort((a, b) => b.timestamp - a.timestamp);
        resolve(rows);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function upsertRecentTicker(entry: RecentTicker): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      const store = tx.objectStore(STORE);
      store.put(entry);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    // Trim to MAX: delete oldest entries beyond the limit
    const all = await getRecentTickers(); // already sorted newest-first
    if (all.length > MAX) {
      const toDelete = all.slice(MAX);
      const db2 = await openDB();
      await new Promise<void>((resolve, reject) => {
        const tx = db2.transaction(STORE, "readwrite");
        const store = tx.objectStore(STORE);
        toDelete.forEach((r) => store.delete(r.ticker));
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    }
  } catch {
    // silently ignore — IndexedDB failure must not break the main flow
  }
}
