import type { TagSettings } from "../types/tags";
import { validateColors, validateOrder } from "../utils/tags.ts";

export class LegacyTagError extends Error {}

const colorsKey = "expenseCycle.tagColors";
const orderKey = "expenseCycle.tagOrder";

export function readLegacyTags(storage: Storage, skipInvalid = false): TagSettings {
  function read<T>(key: string, validate: (raw: unknown) => T, empty: T): T {
    const raw = storage.getItem(key);
    if (raw === null) return empty;
    try {
      return validate(JSON.parse(raw));
    } catch {
      if (skipInvalid) return empty;
      throw new LegacyTagError("舊版標籤設定異常。可重新嘗試，或略過異常欄位並保留原始設定。");
    }
  }
  return {
    tagColors: read(colorsKey, validateColors, {}),
    tagOrder: read(orderKey, validateOrder, []),
  };
}

export function clearLegacyTags() {
  try {
    localStorage.removeItem(colorsKey);
    localStorage.removeItem(orderKey);
  } catch {
    // 已完成升級，舊快取即使留存也不再讀取。
  }
}
