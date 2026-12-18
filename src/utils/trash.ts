import type { SubscriptionItem } from "../types/models";
import { addDaysISO_UTC8, isISODate } from "./dates.ts";

export function renewTrash(items: SubscriptionItem[], today: string) {
  const purgeAfterISO = addDaysISO_UTC8(today, 30);
  return items.map((item) => item.deletedAtISO ? { ...item, purgeAfterISO } : item);
}

export function shouldPurge(item: SubscriptionItem, today: string) {
  return isISODate(item.deletedAtISO) && isISODate(item.purgeAfterISO) &&
    item.deletedAtISO <= item.purgeAfterISO && item.purgeAfterISO < today;
}
