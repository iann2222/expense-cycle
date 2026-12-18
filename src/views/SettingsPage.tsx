import { prepareBackup, type PreparedBackup } from "../state/useBackup";
import { useModalBackHandler } from "../state/useModalBackHandler";
import { useRef, useState } from "react";
import type { SettingsV1 } from "../state/useSettings";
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
  actions: {
    setThemeMode: (mode: SettingsV1["themeMode"]) => void;

    setShowWeekdayInDayPicker: (v: boolean) => void;
    setStatusWindowDays: (days: number) => void;
    setAlertDays: (days: number) => void;

    setDefaultViewMode: (mode: SettingsV1["defaultViewMode"]) => void;
    setDefaultSortKey: (key: SettingsV1["defaultSortKey"]) => void;
    setDefaultSortOrder: (order: SettingsV1["defaultSortOrder"]) => void;
  };

  // ✅ 這裡改成 void：按一下就下載
  onExport: () => void;

  // ✅ 讓 App 處理匯入
  onImport: (backup: PreparedBackup, restore: boolean) => Promise<void>;
  backupDisabled: boolean;

  origin: string;
  dbName: string;
  storeName: string;
  itemsCount: { active: number; trash: number; total: number };
}) {
  // ✅ import confirm dialog state
  const [pending, setPending] = useState<{ name: string; data: PreparedBackup } | null>(null);
  const [restore, setRestore] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [importConfirmOpen, setImportConfirmOpen] = useState(false);

  // ✅ 為了能清掉 input value（避免同一檔案重選不觸發 onChange）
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
        themeMode={settings.themeMode}
        onToggleTheme={() =>
          actions.setThemeMode(
            settings.themeMode === "light" ? "dark" : "light"
          )
        }
        showWeekdayInDayPicker={settings.showWeekdayInDayPicker}
        onChangeShowWeekdayInDayPicker={actions.setShowWeekdayInDayPicker}
        statusWindowDays={settings.statusWindowDays}
        onChangeStatusWindowDays={actions.setStatusWindowDays}
        alertDays={settings.alertDays}
        onChangeAlertDays={actions.setAlertDays}
        defaultViewMode={settings.defaultViewMode}
        onChangeDefaultViewMode={actions.setDefaultViewMode}
        defaultSortKey={settings.defaultSortKey}
        onChangeDefaultSortKey={actions.setDefaultSortKey}
        defaultSortOrder={settings.defaultSortOrder}
        onChangeDefaultSortOrder={actions.setDefaultSortOrder}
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
