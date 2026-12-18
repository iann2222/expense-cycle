import type { TagColors } from "../types/tags";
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

export function uniqTags(tags: string[]) {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const t of tags) {
    const v = t.trim();
    if (!v) continue;
    if (seen.has(v)) continue;
    seen.add(v);
    out.push(v);
  }
  return out;
}
