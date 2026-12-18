import type { SettingsV1 } from "../types/settings";
import { defaultSettings, normalizeSettings } from "../utils/settings";

const SETTINGS_KEY = "expenseCycle.settings";

export function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? normalizeSettings(JSON.parse(raw)) : defaultSettings;
  } catch {
    return defaultSettings;
  }
}

export function saveSettings(settings: SettingsV1) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
