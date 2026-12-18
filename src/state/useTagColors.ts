import type { TagColors } from "../components/TagsView";

export type TagSettings = { tagColors: TagColors; tagOrder: string[] };
const colorsKey = "expenseCycle.tagColors";
const orderKey = "expenseCycle.tagOrder";

export function validateColors(value: unknown): TagColors {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      Object.values(value).some((color) => typeof color !== "string")) {
    throw new Error("標籤顏色格式錯誤");
  }
  return value as TagColors;
}

export function validateOrder(value: unknown): string[] {
  if (!Array.isArray(value) || value.some((tag) => typeof tag !== "string" || !tag.trim())) {
    throw new Error("標籤排序格式錯誤");
  }
  return Array.from(new Set(value));
}

export function readLegacyTags(storage: Storage): TagSettings {
  return {
    tagColors: validateColors(JSON.parse(storage.getItem(colorsKey) ?? "{}")),
    tagOrder: validateOrder(JSON.parse(storage.getItem(orderKey) ?? "[]")),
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
