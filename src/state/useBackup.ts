import { validateColors, type TagSettings } from "./useTagColors";
import type { BackupPayload } from "./useItems";
import { todayISO_UTC8 } from "../utils/dates";
import { useCallback, useRef, useState } from "react";
import type { TagColors } from "../components/TagsView";

type ImportResult = {
  open: boolean;
  success: boolean;
  message: string;
};

function defaultResult(): ImportResult {
  return { open: false, success: true, message: "" };
}

export function useBackup(args: {
  exportBackup: () => BackupPayload;
  importBackupReplace: (raw: unknown, tags: Partial<TagSettings>) => Promise<void>;

  tagColors: TagColors;

  onImportDone?: () => void;
}) {
  const { exportBackup, importBackupReplace, tagColors, onImportDone } = args;

  const [result, setResult] = useState<ImportResult>(defaultResult);

  const closeResult = useCallback(() => {
    setResult((p) => ({ ...p, open: false }));
  }, []);

  const exportToFile = useCallback(() => {
    const payload = exportBackup();
    const wrapped = { ...payload, tagColors };

    const blob = new Blob([JSON.stringify(wrapped, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `expense-cycle-backup-${todayISO_UTC8()}.json`;
    a.click();

    URL.revokeObjectURL(url);
  }, [exportBackup, tagColors]);

  const importing = useRef(false);
  const importFromFile = useCallback(
    async (file: File) => {
      if (importing.current) return;
      importing.current = true;
      try {
        const text = await file.text();

        let raw: unknown;
        try {
          raw = JSON.parse(text);
        } catch {
          setResult({
            open: true,
            success: false,
            message: "匯入失敗：不是有效的 JSON",
          });
          return;
        }

        const colors = raw && typeof raw === "object" && "tagColors" in raw
          ? raw.tagColors : undefined;
        await importBackupReplace(raw, colors === undefined ? {} : { tagColors: validateColors(colors) });

        setResult({
          open: true,
          success: true,
          message: "匯入完成（已覆蓋本機資料）",
        });

        onImportDone?.();
      } catch (e) {
        setResult({
          open: true,
          success: false,
          message: `匯入失敗：${e instanceof Error ? e.message : String(e)}`,
        });
      } finally {
        importing.current = false;
      }
    },
    [importBackupReplace, onImportDone]
  );

  return {
    exportToFile,
    importFromFile,
    result,
    closeResult,
  };
}
