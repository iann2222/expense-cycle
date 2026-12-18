import { useState, useRef } from "react";
import type { SubscriptionItem } from "../types/models";
import { createDraft, normalizeDraft, prepareItem, type ItemDraft } from "../utils/itemDraft";
import { safeUUID } from "../utils/uuid";
import { errorMessage } from "../utils/errors";

type Confirmation = "discard" | "trash" | SubscriptionItem | null;

export function useItemForm(original: SubscriptionItem | undefined, today: string,
  onSubmit: (item: SubscriptionItem) => Promise<void>, onClose: () => void) {
  const [baseline] = useState(() => createDraft(original, today));
  const [draft, setDraft] = useState(baseline);
  const [confirmation, confirm] = useState<Confirmation>(null);
  const [saveError, setSaveError] = useState("");
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);

  function patch(fields: Partial<ItemDraft>) {
    setDraft((prev) => ({ ...prev, ...fields }));
  }

  function requestClose() {
    if (saving.current) return;
    if (JSON.stringify(normalizeDraft(draft)) === JSON.stringify(normalizeDraft(baseline))) onClose();
    else confirm("discard");
  }

  async function submit(item: SubscriptionItem) {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    confirm(null);
    setSaveError("");
    try {
      await onSubmit(item);
      onClose();
    } catch (error) {
      setSaveError("儲存失敗：" + errorMessage(error));
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  function handleSaveClick() {
    try {
      const { item, datesChanged } = prepareItem(draft, baseline, original?.id ?? safeUUID(), original);
      if (datesChanged) confirm(item);
      else void submit(item);
    } catch (error) {
      setSaveError(errorMessage(error));
    }
  }

  function doSubmit(applyDates: boolean) {
    if (!confirmation || typeof confirmation !== "object" || !original) return;
    return submit(applyDates ? confirmation : {
      ...confirmation, payableFromISO: original.payableFromISO, dueDateISO: original.dueDateISO,
    });
  }

  return { draft, patch, confirmation, confirm, saveError, busy, requestClose, handleSaveClick, doSubmit };
}
