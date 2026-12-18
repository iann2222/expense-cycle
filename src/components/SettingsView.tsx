import {
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  FormControlLabel,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography,
} from "@mui/material";
import type { SettingsV1 } from "../types/settings";
import type { SettingsActions } from "../state/useSettings";
import { reminderDays } from "../utils/settings";

function ReminderDaysField({ label, description, value, onChange }: {
  label: string;
  description: string;
  value: number;
  onChange: (days: number) => void;
}) {
  return (
    <Stack direction="row" spacing={2} alignItems="flex-start">
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="subtitle2">{label}</Typography>
        <Typography variant="body2" color="text.secondary">{description}</Typography>
      </Box>
      <TextField select size="small" value={value}
        slotProps={{ select: { SelectDisplayProps: { "aria-label": label } } }}
        onChange={(e) => onChange(Number(e.target.value))}
        sx={{ width: 140, flexShrink: 0, mt: 0.25 }}
      >
        {reminderDays.map((n) => (
          <MenuItem key={n} value={n}>{n === -1 ? "不顯示" : n}</MenuItem>
        ))}
      </TextField>
    </Stack>
  );
}

const notices = [
  ["時區限制", "本應用目前只支援 UTC+8（Asia/Taipei）。如裝置時區不屬此時區，計算與顯示仍均以 UTC+8 為準。"],
  ["週期限制", "本應用目前只支援以月 / 年為單位的週期。"],
  ["日期推算", "可繳日與截止日各依原設定日期推算。若當月無對應日期，暫取月底。例如每月 31 日在二月為 28 或 29 日，三月恢復為 31 日。"],
  ["金額換算", "總計先加總，再四捨五入顯示，因此可能與畫面上逐筆金額的加總略有差異。"],
  ["回收桶", "移除後完整保留後續 30 天，超過期限後於下次啟動時清除。匯入備份時，回收桶項目會重新保留 30 天。"],
] as const;

export function SettingsView({
  settings,
  actions,
  backupDisabled,
  onExport,
  onImportClick,

  origin,
  dbName,
  storeName,
  itemsCount,
}: {
  settings: SettingsV1;
  actions: SettingsActions;
  backupDisabled: boolean;
  onExport: () => void;
  onImportClick: () => void;

  origin: string;
  dbName: string;
  storeName: string;
  itemsCount: { active: number; trash: number; total: number };
}) {
  const { themeMode, showWeekdayInDayPicker, defaultSortKey, defaultSortOrder, defaultViewMode } = settings;

  return (
    <Stack spacing={2}>
      {/* 外觀 */}
      <Card variant="outlined">
        <CardContent>
          <Typography variant="h6">外觀</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            調整主題顏色偏好。
          </Typography>

          <Divider sx={{ my: 2 }} />

          <FormControlLabel
            control={<Switch checked={themeMode === "dark"} onChange={(_, dark) => actions.setThemeMode(dark ? "dark" : "light")} />}
            label={themeMode === "dark" ? "深色主題" : "淺色主題"}
          />
        </CardContent>
      </Card>

      {/* 顯示相關偏好 */}
      <Card variant="outlined">
        <CardContent>
          <Typography variant="h6">顯示相關偏好</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            設置日期選擇器與「即將到期」天數判定。
          </Typography>

          <Divider sx={{ my: 2 }} />

          <Stack spacing={2}>
            <FormControlLabel
              control={
                <Switch
                  checked={showWeekdayInDayPicker}
                  onChange={(e) => actions.setShowWeekdayInDayPicker(e.target.checked)}
                />
              }
              label="在「日」選單中顯示星期，如：2（一）。"
            />

            <ReminderDaysField
              label="剩餘天數提示（溫和）"
              description="在距離截止日的指定天數內，會顯示剩餘天數提示。"
              value={settings.statusWindowDays}
              onChange={actions.setStatusWindowDays}
            />
            <ReminderDaysField
              label="即將到期警示（強烈）"
              description="在距離截止日的指定天數內，會顯示標色的即將到期警示。"
              value={settings.alertDays}
              onChange={actions.setAlertDays}
            />
          </Stack>
        </CardContent>
      </Card>

      {/* 預設檢視 */}
      <Card variant="outlined">
        <CardContent>
          <Typography variant="h6">預設檢視</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            只影響每次打開 App 的初始狀態；仍可在左側選單隨時切換檢視與排序。
          </Typography>

          <Divider sx={{ my: 2 }} />

          {/* 預設排序 */}
          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            預設排序
          </Typography>

          <Stack spacing={1}>
            <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
              <Button
                variant={defaultSortKey === "dueDate" ? "contained" : "outlined"}
                onClick={() => actions.setDefaultSortKey("dueDate")}
              >
                到期日
              </Button>
              <Button
                variant={defaultSortKey === "amount" ? "contained" : "outlined"}
                onClick={() => actions.setDefaultSortKey("amount")}
              >
                金額
              </Button>
              <Button
                variant={defaultSortKey === "name" ? "contained" : "outlined"}
                onClick={() => actions.setDefaultSortKey("name")}
              >
                名稱
              </Button>
            </Stack>

            <Stack direction="row" spacing={1}>
              <Button
                variant={defaultSortOrder === "asc" ? "contained" : "outlined"}
                onClick={() => actions.setDefaultSortOrder("asc")}
              >
                小 → 大
              </Button>
              <Button
                variant={defaultSortOrder === "desc" ? "contained" : "outlined"}
                onClick={() => actions.setDefaultSortOrder("desc")}
              >
                大 → 小
              </Button>
            </Stack>
          </Stack>

          <Divider sx={{ my: 2 }} />

          {/* 預設統計口徑 */}
          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            預設統計口徑
          </Typography>

          <Stack direction="row" spacing={1}>
            <Button
              variant={defaultViewMode === "original" ? "contained" : "outlined"}
              onClick={() => actions.setDefaultViewMode("original")}
            >
              依原週期
            </Button>
            <Button
              variant={defaultViewMode === "monthly" ? "contained" : "outlined"}
              onClick={() => actions.setDefaultViewMode("monthly")}
            >
              月
            </Button>
            <Button
              variant={defaultViewMode === "yearly" ? "contained" : "outlined"}
              onClick={() => actions.setDefaultViewMode("yearly")}
            >
              年
            </Button>
          </Stack>
        </CardContent>
      </Card>

      {/* 聲明 */}
      <Card variant="outlined">
        <CardContent>
          <Typography variant="h6">聲明</Typography>
          <Stack divider={<Divider />} spacing={1} sx={{ mt: 1 }}>
            {notices.map(([title, description]) => (
              <Box key={title}>
                <Typography variant="subtitle2">{title}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {description}
                </Typography>
              </Box>
            ))}
          </Stack>
        </CardContent>
      </Card>

      {/* 資料 */}
      <Card variant="outlined">
        <CardContent>
          <Typography variant="h6">資料</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            資料僅儲存在本機瀏覽器。清除網站資料可能導致紀錄遺失，建議定期匯出備份。
          </Typography>
          <Divider sx={{ my: 1.5 }} />
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            筆數：全部 {itemsCount.total}（使用中 {itemsCount.active} | 回收桶 {itemsCount.trash}）
          </Typography>

          <Stack direction="row" spacing={1}>
            <Button disabled={backupDisabled} variant="outlined" onClick={onExport}>
              匯出
            </Button>
            <Button disabled={backupDisabled} variant="outlined" onClick={onImportClick}>
              匯入（覆蓋）
            </Button>
          </Stack>
        </CardContent>
      </Card>

      {/* 系統資訊 */}
      <Card variant="outlined">
        <CardContent sx={{ overflowWrap: "anywhere" }}>
          <Typography variant="h6">系統資訊</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            建置對應 commit SHA：{__APP_VERSION__}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            網站來源：{origin}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            IndexedDB：{dbName} / {storeName}
          </Typography>
        </CardContent>
      </Card>

      <Box />
    </Stack>
  );
}
