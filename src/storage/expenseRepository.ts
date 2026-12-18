import type { SubscriptionItem } from "../types/models";
import type { TagSettings } from "../types/tags";
import { openDB, STORE_NAME, TAG_STORE } from "./database";
import { shouldPurge } from "../utils/trash";

export async function loadExpenseData(today: string, skipInvalid: boolean): Promise<TagSettings & { items: SubscriptionItem[] }> {
  const db = await openDB(skipInvalid);
  try {
    return await new Promise((resolve, reject) => {
      // 判斷與刪除共用交易，避免其他視窗還原後被舊快照刪除。
      const tx = db.transaction([STORE_NAME, TAG_STORE], "readwrite");
      const colors = tx.objectStore(TAG_STORE).get("tagColors");
      const order = tx.objectStore(TAG_STORE).get("tagOrder");
      const store = tx.objectStore(STORE_NAME);
      const request = store.getAll();
      const items: SubscriptionItem[] = [];
      request.onsuccess = () => {
        for (const item of request.result) {
          if (shouldPurge(item, today)) store.delete(item.id);
          else items.push(item);
        }
      };
      tx.oncomplete = () => resolve({ items, tagColors: colors.result, tagOrder: order.result });
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

async function writeItems(write: (store: IDBObjectStore, tags: IDBObjectStore) => void): Promise<void> {
  const db = await openDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE_NAME, TAG_STORE], "readwrite");
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error ?? new Error("資料寫入已中止"));
      try {
        write(tx.objectStore(STORE_NAME), tx.objectStore(TAG_STORE));
      } catch (error) {
        // A synchronous request error must also roll back preceding writes.
        tx.abort();
        reject(error);
      }
    });
  } finally {
    db.close();
  }
}

export function putItem(item: SubscriptionItem) {
  return writeItems((store) => store.put(item));
}

export function deleteItem(id: string) {
  return writeItems((store) => store.delete(id));
}

export function writeBatch(items: SubscriptionItem[], changes: Partial<TagSettings>, replace = false) {
  return writeItems((store, tags) => {
    if (changes.tagColors) tags.put(changes.tagColors, "tagColors");
    if (changes.tagOrder) tags.put(changes.tagOrder, "tagOrder");
    if (replace) store.clear();
    for (const item of items) store.put(item);
  });
}
