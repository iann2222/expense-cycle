import type { ViewMode } from "../types/settings";
import type { SubscriptionItem } from "../types/models";

export function formatNTD(n: number) {
  if (n > 0 && n < 0.5) return "< 1 NTD";
  const v = Number.isFinite(n) ? Math.round(n) : 0;
  return `${v.toLocaleString("zh-TW")} NTD`;
}

export function toMonthlyAmount(item: SubscriptionItem) {
  return item.cycle === "monthly" ? item.amount : item.amount / 12;
}

export function toYearlyAmount(item: SubscriptionItem) {
  return item.cycle === "yearly" ? item.amount : item.amount * 12;
}

export function formatOriginalLabel(item: SubscriptionItem) {
  const unit = item.cycle === "monthly" ? "月" : "年";
  return `${formatNTD(item.amount)} / ${unit}`;
}

export function expenseTotals(items: SubscriptionItem[]) {
  let monthly = 0;
  let yearly = 0;
  for (const item of items) {
    if (item.cycle === "monthly") monthly += item.amount;
    else yearly += item.amount;
  }
  return { monthly, yearly, monthlyEq: monthly + yearly / 12, yearlyEq: yearly + monthly * 12 };
}

export function formatItemAmount(item: SubscriptionItem, mode: ViewMode) {
  if (mode === "original") return formatOriginalLabel(item);
  return formatNTD(mode === "monthly" ? toMonthlyAmount(item) : toYearlyAmount(item));
}
