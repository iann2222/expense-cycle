import type { TagChange } from "../utils/tags";
import { persistTagChange } from "../storage/expenseRepository";
import { useEffect, useMemo, useState } from "react";
import type { SubscriptionItem } from "../types/models";
import type { TagSettings } from "../types/tags";
import { addDaysISO_UTC8, todayISO_UTC8 } from "../utils/dates";
import { renewTrash } from "../utils/trash";
import { LegacyTagError } from "../storage/migrations";
import { loadExpenseData, putItem, deleteItem, writeBatch } from "../storage/expenseRepository";

export function useItems() {
  const [items, setItems] = useState<SubscriptionItem[]>([]);
  const [tags, setTags] = useState<TagSettings>({ tagColors: {}, tagOrder: [] });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [canSkip, setCanSkip] = useState(false);
  const [attempt, setAttempt] = useState({ skipInvalid: false });

  function retry(skipInvalid = false) {
    setLoading(true);
    setLoadError(null);
    setAttempt({ skipInvalid });
  }

  useEffect(() => {
    let active = true;
    loadExpenseData(todayISO_UTC8(), attempt.skipInvalid).then((data) => {
      if (!active) return;
      setItems(data.items);
      setTags({ tagColors: data.tagColors, tagOrder: data.tagOrder });
    }).catch((error) => {
      if (!active) return;
      setCanSkip(error instanceof LegacyTagError);
      setLoadError(`本機資料載入失敗：${String(error)}`);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [attempt]);

  const activeItems = useMemo(() => items.filter((item) => !item.deletedAtISO), [items]);
  const trashItems = useMemo(() => items.filter((item) => !!item.deletedAtISO), [items]);

  async function add(item: SubscriptionItem) {
    await putItem(item);
    setItems((prev) => [item, ...prev]);
  }

  async function update(item: SubscriptionItem) {
    await putItem(item);
    setItems((prev) => prev.map((x) => (x.id === item.id ? item : x)));
  }

  async function updateTags(change: TagChange) {
    const { changes, tagColors, tagOrder } = await persistTagChange(change);
    setTags({ tagColors, tagOrder });
    if (!changes.length) return;
    const byId = new Map(changes.map((item) => [item.id, item]));
    setItems((prev) => prev.map((item) => byId.get(item.id) ?? item));
  }

  async function softDelete(id: string) {
    const target = items.find((x) => x.id === id);
    if (!target) return;

    const today = todayISO_UTC8();
    const deleted: SubscriptionItem = {
      ...target,
      deletedAtISO: today,
      purgeAfterISO: addDaysISO_UTC8(today, 30),
    };

    await putItem(deleted);
    setItems((prev) => prev.map((x) => (x.id === id ? deleted : x)));
  }

  async function restore(id: string) {
    const target = items.find((x) => x.id === id);
    if (!target) return;

    const restored: SubscriptionItem = { ...target };
    delete restored.deletedAtISO;
    delete restored.purgeAfterISO;

    await putItem(restored);
    setItems((prev) => prev.map((x) => (x.id === id ? restored : x)));
  }

  async function removeForever(id: string) {
    await deleteItem(id);
    setItems((prev) => prev.filter((x) => x.id !== id));
  }

  async function importBackupReplace(items: SubscriptionItem[], nextTags: Partial<TagSettings>) {
    const nextItems = renewTrash(items, todayISO_UTC8());

    // 覆蓋策略：驗證完成後，用單一 transaction 清空並寫入，避免部分匯入。
    await writeBatch(nextItems, nextTags, true);
    setTags((prev) => ({ ...prev, ...nextTags }));
    setItems(nextItems);
  }

  return {
    ...tags,
    loading,
    loadError,
    items,
    activeItems, trashItems,

    add,
    update,
    updateTags,
    softDelete,
    restore,
    removeForever,

    retry, canSkip,
    importBackupReplace,
  };
}
