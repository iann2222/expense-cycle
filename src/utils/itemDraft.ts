import type { SubscriptionItem, BillingCycle } from "../types/models";
import { computeNextDates } from "./recurrence.ts";
import { uniqTags } from "./tags.ts";

export function createDraft(item: SubscriptionItem | undefined, today: string) {
  const dates = item && computeNextDates(item, today);
  return {
    name: item?.name ?? "",
    amount: item ? String(item.amount) : "",
    cycle: item?.cycle ?? "monthly" as BillingCycle,
    payableFromISO: dates?.nextPayable ?? today,
    dueDateISO: dates?.nextDue ?? today,
    paymentMethod: item?.paymentMethod ?? "",
    needsAttention: item?.needsAttention ?? true,
    tags: uniqTags(item?.tags ?? []),
    notes: item?.notes ?? "",
  };
}

export type ItemDraft = ReturnType<typeof createDraft>;

export function normalizeDraft(draft: ItemDraft) {
  return {
    ...draft, name: draft.name.trim(), amount: draft.amount.trim(),
    paymentMethod: draft.paymentMethod.trim(), tags: uniqTags(draft.tags), notes: draft.notes.trim(),
  };
}

export function prepareItem(draft: ItemDraft, baseline: ItemDraft, id: string, original?: SubscriptionItem) {
  const normalized = normalizeDraft(draft);
  const amount = Number(normalized.amount);
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new Error("金額格式不正確，請輸入 0 或正整數。");
  }
  const item: SubscriptionItem = {
    ...normalized, id, amount, currency: "TWD", name: normalized.name || "(未命名)",
    notes: normalized.notes || undefined, paidForDueISO: original?.paidForDueISO,
  };
  let datesChanged = false;
  if (original) {
    for (const key of ["payableFromISO", "dueDateISO"] as const) {
      if (draft[key] === baseline[key]) item[key] = original[key];
      else datesChanged = true;
    }
  }
  return { item, datesChanged };
}
