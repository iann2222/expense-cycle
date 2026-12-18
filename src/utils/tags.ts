import type { SubscriptionItem } from "../types/models";
import type { TagSettings } from "../types/tags";
import { hexToRgb, getTagColor } from "./colors.ts";
import type { TagColors } from "../types/tags";
export function validateColors(value: unknown): TagColors {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      Object.values(value).some((color) => typeof color !== "string" || !hexToRgb(color))) {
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

export function summarizeTags(items: SubscriptionItem[], order: string[] = []) {
  const counts = new Map<string, number>();
  for (const item of items) {
    for (const tag of item.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  const existing = order.filter((tag) => counts.has(tag));
  const known = new Set(existing);
  const tags = [...counts.keys()].sort((a, b) => a.localeCompare(b, "zh-Hant"));
  const missing = tags.filter((tag) => !known.has(tag));
  if (!existing.length) missing.sort((a, b) => counts.get(b)! - counts.get(a)!);
  return { tags, counts, order: [...existing, ...missing] };
}

export type TagChange =
  | { kind: "color"; tag: string; color: string }
  | { kind: "order"; order: string[] }
  | { kind: "rename"; tag: string; to: string }
  | { kind: "remove"; tag: string };

export function changeTags(items: SubscriptionItem[], settings: TagSettings, change: TagChange) {
  const tagColors = { ...settings.tagColors };
  let tagOrder = settings.tagOrder;
  const changes: SubscriptionItem[] = [];
  if (change.kind === "order") {
    tagOrder = validateOrder(change.order);
  } else if (change.kind === "color") {
    if (change.color) Object.defineProperty(tagColors, change.tag, {
      value: change.color, enumerable: true, configurable: true, writable: true,
    });
    else delete tagColors[change.tag];
  } else {
    const from = change.tag;
    const to = change.kind === "rename" ? change.to.trim() : undefined;
    if (change.kind === "rename" && (!to || to === from)) return { changes, tagColors, tagOrder };
    const transform = (tags: string[]) => uniqTags(tags.map((tag) => tag === from ? to ?? "" : tag));
    for (const item of items) {
      if (item.tags.includes(from)) changes.push({ ...item, tags: transform(item.tags) });
    }
    const color = getTagColor(tagColors, from);
    delete tagColors[from];
    if (to && color && !Object.hasOwn(tagColors, to)) {
      Object.defineProperty(tagColors, to, { value: color, enumerable: true });
    }
    tagOrder = transform(tagOrder);
  }
  return { changes, tagColors, tagOrder };
}
