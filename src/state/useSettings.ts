import * as React from "react";
import type { SettingsV1, SortKey, SortOrder, ThemeMode, ViewMode } from "../types/settings";
import { loadSettings, saveSettings } from "../storage/preferences";
import { normalizeSettings } from "../utils/settings";

export type SettingsActions = ReturnType<typeof useSettings>["actions"];

export function useSettings() {
  const [settings, setSettings] = React.useState(loadSettings);
  const latest = React.useRef(settings);
  const [saveError, setSaveError] = React.useState("");

  const actions = React.useMemo(() => {
    function restoreSettings(next: SettingsV1) {
      saveSettings(next);
      latest.current = next;
      setSettings(next);
    }

    function patch(next: Partial<SettingsV1>) {
      try {
        restoreSettings(normalizeSettings({ ...latest.current, ...next }));
      } catch {
        setSaveError("無法儲存偏好設定，請確認瀏覽器允許本機儲存。");
      }
    }

    return {
      restoreSettings,
      setThemeMode: (mode: ThemeMode) => patch({ themeMode: mode }),

      setShowWeekdayInDayPicker: (v: boolean) =>
        patch({ showWeekdayInDayPicker: v }),
      setStatusWindowDays: (days: number) => patch({ statusWindowDays: days }),
      setAlertDays: (days: number) => patch({ alertDays: days }),

      setDefaultViewMode: (mode: ViewMode) =>
        patch({ defaultViewMode: mode }),
      setDefaultSortKey: (key: SortKey) => patch({ defaultSortKey: key }),
      setDefaultSortOrder: (order: SortOrder) =>
        patch({ defaultSortOrder: order }),
    };
  }, []);

  return { settings, actions, saveError, clearError: () => setSaveError("") };
}
