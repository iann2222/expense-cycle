import type { SettingsActions } from "../state/useSettings";
import { prepareBackup, type PreparedBackup } from "../utils/backup";
import { useModalBackHandler } from "../state/useModalBackHandler";
import { useRef, useState } from "react";
import type { SettingsV1 } from "../types/settings";
import { SettingsView } from "../components/SettingsView";

import {
  Alert, Checkbox, FormControlLabel, Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from "@mui/material";

export function SettingsPage({
  settings,
  actions,
  onExport,
  onImport, backupDisabled,
  origin,
  dbName,
  storeName,
  itemsCount,
}: {
  settings: SettingsV1;
  actions: SettingsActions;

  onExport: () => void;

  onImport: (backup: PreparedBackup, restore: boolean) => Promise<void>;
  backupDisabled: boolean;

  origin: string;
  dbName: string;
  storeName: string;
  itemsCount: { active: number; trash: number; total: number };
}) {
  const [pending, setPending] = useState<{ name: string; data: PreparedBackup } | null>(null);
  const [restore, setRestore] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [importConfirmOpen, setImportConfirmOpen] = useState(false);

  const importInputRef = useRef<HTMLInputElement | null>(null);

  function closeImportConfirm() {
    if (busy) return;
    setImportConfirmOpen(false);
  }

  useModalBackHandler(importConfirmOpen, closeImportConfirm);

  return (
    <>
      <input
        ref={importInputRef}
        type="file"
        accept="application/json"
        style={{ display: "none" }}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          setBusy(true);
          setError("");
          try {
            const data = prepareBackup(JSON.parse(await file.text()));
            setPending({ name: file.name, data });
            setRestore(!!data.settings);
            setImportConfirmOpen(true);
          } catch (cause) {
            setError(cause instanceof SyntaxError ? "備份檔不是有效的 JSON" : String(cause));
          } finally {
            setBusy(false);
          }
        }}
      />

      {error && <Alert severity="error">{error}</Alert>}
      <SettingsView
        backupDisabled={busy || backupDisabled}
        settings={settings}
        actions={actions}
        onExport={onExport}
        onImportClick={() => importInputRef.current?.click()}
        origin={origin}
        dbName={dbName}
        storeName={storeName}
        itemsCount={itemsCount}
      />

      <Dialog open={importConfirmOpen} onClose={closeImportConfirm}>
        <DialogTitle>確認匯入並覆蓋</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ whiteSpace: "pre-line" }}>
            此操作將覆蓋本機支出項目、回收桶及標籤資料，請先備份。回收桶項目會從匯入當天起重新保留 30 天。
          </DialogContentText>

          {pending ? (
            <DialogContentText sx={{ mt: 1 }} color="text.secondary">
              匯入檔案：{pending.name}
            </DialogContentText>
          ) : null}
          {pending?.data.settings && (
            <FormControlLabel
              control={<Checkbox disabled={busy} checked={restore} onChange={(e) => setRestore(e.target.checked)} />}
              label="同時還原使用者偏好設定"
            />
          )}
        </DialogContent>

        <DialogActions>
          <Button disabled={busy} onClick={closeImportConfirm}>取消</Button>

          <Button
            variant="contained"
            color="error"
            disabled={busy}
            onClick={async () => {
              if (!pending || busy) return;
              setBusy(true);
              try {
                await onImport(pending.data, restore);
              } finally {
                setBusy(false);
                setImportConfirmOpen(false);
              }
            }}
          >
            匯入並覆蓋
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
