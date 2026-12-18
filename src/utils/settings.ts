import type { SettingsV1 } from "../types/settings";

export const reminderDays = Array.from({ length: 11 }, (_, i) => i - 1);

export const defaultSettings: SettingsV1 = {
  version: 1,
  themeMode: "dark",

  showWeekdayInDayPicker: true,
  statusWindowDays: 7,
  alertDays: 3,

  defaultViewMode: "original",
  defaultSortKey: "dueDate",
  defaultSortOrder: "asc",
};

function clampReminderDays(n: number) {
  // -1 = 不顯示；其餘限制在 0~9
  if (!Number.isFinite(n)) return 0;
  const v = Math.trunc(n);
  if (v === -1) return -1;
  return Math.min(9, Math.max(0, v));
}

export function normalizeSettings(value: unknown): SettingsV1 {
  const parsed = value as Partial<SettingsV1> | null;
  if (!parsed || parsed.version !== 1) return defaultSettings;

  return {
    ...defaultSettings,
    themeMode: parsed.themeMode === "light" ? "light" : defaultSettings.themeMode,
    defaultViewMode: parsed.defaultViewMode === "monthly" || parsed.defaultViewMode === "yearly"
      ? parsed.defaultViewMode : defaultSettings.defaultViewMode,
    defaultSortKey: parsed.defaultSortKey === "name" || parsed.defaultSortKey === "amount"
      ? parsed.defaultSortKey : defaultSettings.defaultSortKey,
    defaultSortOrder: parsed.defaultSortOrder === "desc" ? "desc" : defaultSettings.defaultSortOrder,
    // 數字欄位做保護（避免 localStorage 被亂寫）
    statusWindowDays: clampReminderDays(
      typeof parsed.statusWindowDays === "number" ? parsed.statusWindowDays : defaultSettings.statusWindowDays
    ),
    alertDays: clampReminderDays(
      typeof parsed.alertDays === "number" ? parsed.alertDays : defaultSettings.alertDays
    ),
    showWeekdayInDayPicker: typeof parsed.showWeekdayInDayPicker === "boolean"
      ? parsed.showWeekdayInDayPicker : defaultSettings.showWeekdayInDayPicker,
  };
}

export function validateSettings(raw: unknown): SettingsV1 {
  const normalized = normalizeSettings(raw);
  const value = raw as Partial<SettingsV1> | null;
  const keys = Object.keys(normalized) as (keyof SettingsV1)[];
  if (!value || keys.some((key) => value[key] !== normalized[key])) {
    throw new Error("偏好設定格式錯誤");
  }
  return normalized;
}
