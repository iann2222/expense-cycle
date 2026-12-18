import { useState, useRef } from "react";
import { validateColors, validateOrder, type TagSettings } from "./useTagColors.ts";
import { validateBackupPayload, type BackupPayload } from "./useItems.ts";
import { validateSettings, type SettingsV1 } from "./useSettings.ts";
import { todayISO_UTC8 } from "../utils/dates.ts";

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

export function useBackup(args: {
  exportBackup: () => BackupPayload;
  importBackupReplace: (items: BackupPayload["items"], tags: Partial<TagSettings>) => Promise<void>;
  settings: SettingsV1;
  restoreSettings: (settings: SettingsV1) => void;
  onImportDone: () => void;
}) {
  const [result, setResult] = useState({ open: false, success: true, warning: false, message: "" });
  const importing = useRef(false);

  function exportToFile() {
    const payload = { ...args.exportBackup(), settings: args.settings };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `expense-cycle-backup-${todayISO_UTC8()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function importBackup(data: PreparedBackup, restore: boolean) {
    if (importing.current) return;
    importing.current = true;
    try {
      await args.importBackupReplace(data.items, data.tags);
    } catch (error) {
      setResult({ open: true, success: false, warning: false, message: `匯入失敗：${String(error)}` });
      return;
    } finally {
      importing.current = false;
    }

    let warning = false;
    let message = "已匯入項目、回收桶與標籤資料，保留本機偏好設定。";
    if (restore && data.settings) {
      try {
        args.restoreSettings(data.settings);
        message = "已匯入項目、回收桶與標籤資料，並還原偏好設定。";
      } catch {
        warning = true;
        message = "項目、回收桶與標籤資料已匯入，但無法儲存偏好設定，已保留本機偏好。";
      }
    }
    setResult({ open: true, success: true, warning, message });
    args.onImportDone();
  }

  return {
    exportToFile, importBackup, result,
    closeResult: () => setResult((prev) => ({ ...prev, open: false })),
  };
}
