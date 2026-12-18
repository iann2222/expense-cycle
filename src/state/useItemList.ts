import { useMemo } from "react";
import type { SubscriptionItem, NextDates } from "../types/models";
import type { SortKey, SortOrder } from "../types/settings";
import { computeNextDates } from "../utils/recurrence";
import { compareItemsWithNext } from "../utils/sort";
import { matchesSearch, matchesTagsOR } from "../utils/search";
import { expenseTotals } from "../utils/money";

export function useItemList(
  activeItems: SubscriptionItem[],
  trashItems: SubscriptionItem[],
  nowISO: string,
  { searchText, selectedTags, sortKey, sortOrder }: {
    searchText: string;
    selectedTags: string[];
    sortKey: SortKey;
    sortOrder: SortOrder;
  },
) {
  // next dates map
  const nextDateMap = useMemo(() => {
    const map = new Map<string, NextDates>();
    for (const it of activeItems) {
      const { nextPayable, nextDue } = computeNextDates(it, nowISO);
      map.set(it.id, { nextPayable, nextDue });
    }
    return map;
  }, [activeItems, nowISO]);

  // visible items (search/filter/sort)
  const visibleActiveItems = useMemo(() => {
    return activeItems
      .filter((it) => matchesSearch(it, searchText) && matchesTagsOR(it, selectedTags))
      .sort((a, b) =>
        compareItemsWithNext(a, b, sortKey, sortOrder, nextDateMap),
      );
  }, [
    activeItems,
    searchText,
    selectedTags,
    sortKey,
    sortOrder,
    nextDateMap,
  ]);

  const visibleTrashItems = useMemo(() => {
    return trashItems
      .slice()
      .sort((a, b) =>
        (b.deletedAtISO || "").localeCompare(a.deletedAtISO || ""),
      );
  }, [trashItems]);

  const totals = useMemo(() => expenseTotals(visibleActiveItems), [visibleActiveItems]);

  return { nextDateMap, visibleActiveItems, visibleTrashItems, totals };
}
