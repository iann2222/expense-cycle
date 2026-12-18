import type { SubscriptionItem } from "../types/models";
import type { SettingsV1 } from "../types/settings";
import { diffDays } from "./dates.ts";

export function getPaymentStatus(
  item: SubscriptionItem,
  dueISO: string,
  today: string,
  settings: Pick<SettingsV1, "statusWindowDays" | "alertDays">,
) {
  const daysLeft = diffDays(today, dueISO);
  const within = (days: number) => daysLeft >= 0 && daysLeft <= days;
  const alert = (item.needsAttention ?? true) &&
    item.paidForDueISO !== dueISO && within(settings.alertDays);
  const statusText = within(settings.statusWindowDays)
    ? daysLeft === 0 ? "今天到期" : `剩 ${daysLeft} 天`
    : undefined;
  return { alert, statusText };
}
