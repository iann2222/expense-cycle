export type ThemeMode = "light" | "dark";
export type ViewMode = "original" | "monthly" | "yearly";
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
  defaultViewMode: ViewMode;

  // 預設排序
  defaultSortKey: SortKey;
  defaultSortOrder: SortOrder;
};
