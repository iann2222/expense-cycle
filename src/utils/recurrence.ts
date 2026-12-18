// src/utils/recurrence.ts
import type { SubscriptionItem } from "../types/models";

import { daysInMonth, isISODate, parseISO, toISO, type ISODate } from "./dates.ts";

/**
 * 月底對齊：如果目標月沒有該日，改用該月最後一天
 */
export function addMonthsClamped(iso: string, months: number): ISODate {
  const { y, m, d } = parseISO(iso);
  const index = m - 1 + months;
  const ny = y + Math.floor(index / 12);
  const nm = ((index % 12) + 12) % 12 + 1;
  const nd = Math.min(d, daysInMonth(ny, nm));
  return toISO(ny, nm, nd);
}

export function addYearsClamped(iso: string, years: number): ISODate {
  return addMonthsClamped(iso, years * 12);
}

/**
 * 從 anchor（通常是你存的「下一次」日期）往後推，
 * 找到第一個 >= fromISO 的日期。
 */
export function nextOccurrenceISO(
  anchorISO: string,
  cycle: SubscriptionItem["cycle"],
  fromISO: string
): ISODate {
  // 防呆：如果 anchor 格式怪，直接回傳 fromISO
  if (!isISODate(anchorISO)) return fromISO as ISODate;
  if (!isISODate(fromISO)) return anchorISO as ISODate;

  if (anchorISO >= fromISO) return anchorISO;
  const n = periodsBetween(anchorISO, fromISO, cycle);
  const candidate = addCycleClamped(anchorISO, cycle, n);
  return candidate >= fromISO ? candidate : addCycleClamped(anchorISO, cycle, n + 1);
}

// 每次從原始日期推算，短月份不改變後續期別的日期。
function periodsBetween(anchor: string, target: string, cycle: SubscriptionItem["cycle"]) {
  const a = parseISO(anchor);
  const b = parseISO(target);
  const years = b.y - a.y;
  return cycle === "monthly" ? years * 12 + b.m - a.m : years;
}

function addCycleClamped(
  iso: string,
  cycle: SubscriptionItem["cycle"],
  n: number
): ISODate {
  if (n === 0) return iso as ISODate;
  return cycle === "monthly" ? addMonthsClamped(iso, n) : addYearsClamped(iso, n);
}

/**
 * 對某個 item 計算「本期/下一期的可繳日與截止日」
 * 規則：
 * 1) 本期是否輪替以「截止日」為準：只有 today > 截止日 才輪替到下一期
 * 2) payable 必須對齊到截止日所屬的那一期：取 <= due 的最近一次 payable
 */
export function computeNextDates(item: SubscriptionItem, fromISO: string) {
  // 防呆：格式不對就回 fromISO
  if (
    !isISODate(item.payableFromISO) ||
    !isISODate(item.dueDateISO) ||
    !isISODate(fromISO)
  ) {
    const f = fromISO as ISODate;
    return { nextPayable: f, nextDue: f };
  }

  const { cycle, payableFromISO } = item;
  const nextDue = nextOccurrenceISO(item.dueDateISO, cycle, fromISO);
  const n = periodsBetween(payableFromISO, nextDue, cycle);
  const candidate = addCycleClamped(payableFromISO, cycle, n);
  const nextPayable = candidate <= nextDue ? candidate : addCycleClamped(payableFromISO, cycle, n - 1);
  return { nextPayable, nextDue };
}
