import { clearLegacyTags, readLegacyTags } from "./migrations";
export const DB_NAME = "expense-cycle-db";
export const STORE_NAME = "items";
const DB_VERSION = 2;
export const TAG_STORE = "tagSettings";

export function openDB(skipInvalid = false): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    let blocked = false;
    let migrated = false;
    req.onblocked = () => {
      blocked = true;
      reject(new Error("請關閉其他 ExpenseCycle 分頁或視窗後重新載入"));
    };
    req.onupgradeneeded = () => {
      if (blocked) {
        req.transaction?.abort();
        return;
      }
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
      try {
        const tags = db.createObjectStore(TAG_STORE);
        const legacy = readLegacyTags(localStorage, skipInvalid);
        tags.put(legacy.tagColors, "tagColors");
        tags.put(legacy.tagOrder, "tagOrder");
        migrated = true;
      } catch (error) {
        req.transaction?.abort();
        reject(error);
      }
    };

    req.onsuccess = () => {
      if (blocked) return req.result.close();
      if (migrated && !skipInvalid) clearLegacyTags();
      req.result.onversionchange = () => req.result.close();
      resolve(req.result);
    };
    req.onerror = () => reject(req.error);
  });
}
