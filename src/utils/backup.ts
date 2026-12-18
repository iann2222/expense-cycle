import type { SubscriptionItem } from "../types/models";
import type { TagSettings } from "../types/tags";
import { validateColors, validateOrder } from "./tags.ts";
import { validateSettings } from "./settings.ts";
import type { SettingsV1 } from "../types/settings";
import { isISODate } from "./dates.ts";

export type BackupV2 = TagSettings & {
  version: 2;
  settings: SettingsV1;
  exportedAtISO: string;
  origin: string;
  dbName: string;
  storeName: string;
  items: SubscriptionItem[];
};


function isOptionalString(value: unknown) {
  return value === undefined || typeof value === "string";
}

function validateBackupItem(raw: unknown, index: number): SubscriptionItem {
  if (!raw || typeof raw !== "object") {
    throw new Error(`備份內容格式錯誤（items[${index}]）`);
  }

  const item = raw as Partial<SubscriptionItem>;
  const prefix = `備份內容格式錯誤（items[${index}]`;

  if (typeof item.id !== "string" || !item.id.trim()) {
    throw new Error(`${prefix}.id）`);
  }
  if (typeof item.name !== "string") {
    throw new Error(`${prefix}.name）`);
  }
  if (typeof item.amount !== "number" || !Number.isSafeInteger(item.amount) || item.amount < 0) {
    throw new Error(`${prefix}.amount）`);
  }
  if (item.currency !== "TWD") {
    throw new Error(`${prefix}.currency）`);
  }
  if (item.cycle !== "monthly" && item.cycle !== "yearly") {
    throw new Error(`${prefix}.cycle）`);
  }
  if (!isISODate(item.payableFromISO)) {
    throw new Error(`${prefix}.payableFromISO）`);
  }
  if (!isISODate(item.dueDateISO)) {
    throw new Error(`${prefix}.dueDateISO）`);
  }
  if (typeof item.paymentMethod !== "string") {
    throw new Error(`${prefix}.paymentMethod）`);
  }
  if (!Array.isArray(item.tags) || item.tags.some((t) => typeof t !== "string")) {
    throw new Error(`${prefix}.tags）`);
  }
  if (
    item.needsAttention !== undefined &&
    typeof item.needsAttention !== "boolean"
  ) {
    throw new Error(`${prefix}.needsAttention）`);
  }
  if (item.paidForDueISO !== undefined && !isISODate(item.paidForDueISO)) {
    throw new Error(`${prefix}.paidForDueISO）`);
  }
  if (!isOptionalString(item.notes)) {
    throw new Error(`${prefix}.notes）`);
  }
  if (item.deletedAtISO !== undefined && !isISODate(item.deletedAtISO)) {
    throw new Error(`${prefix}.deletedAtISO）`);
  }
  if (item.purgeAfterISO !== undefined && !isISODate(item.purgeAfterISO)) {
    throw new Error(`${prefix}.purgeAfterISO）`);
  }

  if ((item.deletedAtISO === undefined) !== (item.purgeAfterISO === undefined) ||
      (item.deletedAtISO && item.purgeAfterISO && item.purgeAfterISO < item.deletedAtISO)) {
    throw new Error(`${prefix} 回收桶日期不一致）`);
  }

  return {
    id: item.id as string,
    name: item.name as string,
    amount: item.amount as number,
    currency: item.currency as "TWD",
    cycle: item.cycle as SubscriptionItem["cycle"],
    payableFromISO: item.payableFromISO as string,
    dueDateISO: item.dueDateISO as string,
    needsAttention: item.needsAttention,
    paidForDueISO: item.paidForDueISO,
    paymentMethod: item.paymentMethod as string,
    tags: item.tags as string[],
    notes: item.notes,
    deletedAtISO: item.deletedAtISO,
    purgeAfterISO: item.purgeAfterISO,
  };
}

export function validateBackupPayload(payload: unknown): SubscriptionItem[] {
  if (!payload || typeof payload !== "object") {
    throw new Error("備份內容格式錯誤");
  }
  if (!("version" in payload) || (payload.version !== 1 && payload.version !== 2)) throw new Error("不支援的備份格式");
  if (!("items" in payload) || !Array.isArray(payload.items)) throw new Error("備份內容格式錯誤（items）");

  const items = payload.items.map(validateBackupItem);
  if (new Set(items.map((item) => item.id)).size !== items.length) {
    throw new Error("備份內容含有重複的項目 ID");
  }
  return items;
}

export function prepareBackup(raw: unknown) {
  const items = validateBackupPayload(raw);
  const payload = raw as Record<string, unknown>;
  const tags: Partial<TagSettings> = {};
  if (payload.version === 2 || payload.tagColors !== undefined) {
    tags.tagColors = validateColors(payload.tagColors);
  }
  if (payload.version === 2) tags.tagOrder = validateOrder(payload.tagOrder);
  const settings = payload.version === 2 ? validateSettings(payload.settings) : undefined;
  return { items, tags, settings };
}

export type PreparedBackup = ReturnType<typeof prepareBackup>;
