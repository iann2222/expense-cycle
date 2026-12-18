import * as React from "react";

export type ThemeMode = "light" | "dark";
export type DefaultViewMode = "original" | "monthly" | "yearly";
export type SortKey = "dueDate" | "amount" | "name";
export type SortOrder = "asc" | "desc";

export type SettingsV1 = {
  version: 1;

  // 外觀
  themeMode: ThemeMode;

  // 顯示相關偏好
  showWeekdayInDayPicker: boolean;
  statusWindowDays: number; // 低打擾狀態顯示
  alertDays: number; // 即將到期警示

  // 預設檢視
  defaultViewMode: DefaultViewMode;

  // 預設排序
  defaultSortKey: SortKey;
  defaultSortOrder: SortOrder;
};

const SETTINGS_KEY = "expenseCycle.settings";

const defaultSettings: SettingsV1 = {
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

function loadSettings(): SettingsV1 {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return defaultSettings;

    const parsed = JSON.parse(raw) as Partial<SettingsV1>;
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
  } catch {
    return defaultSettings;
  }
}

export function validateSettings(raw: unknown): SettingsV1 {
  const value = raw as Partial<SettingsV1> | null;
  if (!value || value.version !== 1 ||
      !["dark", "light"].includes(value.themeMode ?? "") ||
      !["monthly", "yearly", "original"].includes(value.defaultViewMode ?? "") ||
      !["name", "amount", "dueDate"].includes(value.defaultSortKey ?? "") ||
      !["asc", "desc"].includes(value.defaultSortOrder ?? "") ||
      typeof value.showWeekdayInDayPicker !== "boolean" ||
      value.alertDays !== clampReminderDays(Number(value.alertDays)) ||
      value.statusWindowDays !== clampReminderDays(Number(value.statusWindowDays))) {
    throw new Error("偏好設定格式錯誤");
  }
  return Object.fromEntries(Object.keys(defaultSettings).map((key) =>
    [key, value[key as keyof SettingsV1]]
  )) as SettingsV1;
}

function saveSettings(s: SettingsV1) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}

export function useSettings() {
  const [settings, setSettings] = React.useState<SettingsV1>(() =>
    loadSettings()
  );

  function patch(next: Partial<SettingsV1>) {
    setSettings((prev) => {
      const merged: SettingsV1 = {
        ...prev,
        ...next,
        statusWindowDays: clampReminderDays(
          Number(next.statusWindowDays ?? prev.statusWindowDays)
        ),
        alertDays: clampReminderDays(Number(next.alertDays ?? prev.alertDays)),
      };
      saveSettings(merged);
      return merged;
    });
  }

  const actions = React.useMemo(
    () => ({
      restoreSettings: (next: SettingsV1) => {
        saveSettings(next);
        setSettings(next);
      },
      setThemeMode: (mode: ThemeMode) => patch({ themeMode: mode }),

      setShowWeekdayInDayPicker: (v: boolean) =>
        patch({ showWeekdayInDayPicker: v }),
      setStatusWindowDays: (days: number) => patch({ statusWindowDays: days }),
      setAlertDays: (days: number) => patch({ alertDays: days }),

      setDefaultViewMode: (mode: DefaultViewMode) =>
        patch({ defaultViewMode: mode }),
      setDefaultSortKey: (key: SortKey) => patch({ defaultSortKey: key }),
      setDefaultSortOrder: (order: SortOrder) =>
        patch({ defaultSortOrder: order }),
    }),
    []
  );

  return { settings, actions };
}
