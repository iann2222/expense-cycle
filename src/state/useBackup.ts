import { useState, useRef } from "react";
import type { BackupV2, PreparedBackup } from "../utils/backup";
import type { TagSettings } from "../types/tags";
import type { SettingsV1 } from "../types/settings";
import { todayISO_UTC8 } from "../utils/dates";
import { DB_NAME, STORE_NAME } from "../storage/database";

export function useBackup(args: {
  items: BackupV2["items"];
  tags: TagSettings;
  importBackupReplace: (items: BackupV2["items"], tags: Partial<TagSettings>) => Promise<void>;
  settings: SettingsV1;
  restoreSettings: (settings: SettingsV1) => void;
  onImportDone: () => void;
}) {
  const [result, setResult] = useState({ open: false, success: true, warning: false, message: "" });
  const importing = useRef(false);

  function exportToFile() {
    const payload: BackupV2 = {
      version: 2, exportedAtISO: new Date().toISOString(),
      origin: window.location.origin, dbName: DB_NAME, storeName: STORE_NAME,
      items: args.items, ...args.tags, settings: args.settings,
    };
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
