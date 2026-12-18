# ExpenseCycle 專案架構與檔案職責

## 程式入口

- `src/main.tsx`：掛載 React、載入全域樣式並註冊 PWA Service Worker。
- `src/Root.tsx`：讀取偏好、建立 MUI 主題與全域 Dialog 樣式，顯示偏好儲存錯誤。
- `src/App.tsx`：組合 AppBar、AppDrawer、頁面與對話框，串接資料和操作，不直接建立 IndexedDB 交易。

## 模組邊界

以下路徑相對於 `src/`。

| 目錄 | 職責 |
| --- | --- |
| types | models、tags、settings 定義跨層共用型別，不依賴 React。 |
| utils | 純計算與輸入驗證。日期、金額、標籤及備份規則可獨立測試。 |
| storage | IndexedDB 連線、升級、交易和偏好存取。 |
| state | Hooks 管理載入、使用者互動、非同步操作與 React 狀態。 |
| views | ItemsView、TrashView、TagsPage、SettingsPage、AnalysisPage 串接各頁資料和互動。 |
| components | 表單、選單、卡片與對話框等 UI。透過 props 回報動作，不直接操作資料庫。 |

## 啟動與資料來源

1. `storage/preferences.ts` 從 localStorage 讀取偏好，交由 `utils/settings.ts` 正規化。偏好寫入成功後，`useSettings` 才更新畫面。
2. `useItems` 透過 `storage/expenseRepository.ts` 載入項目與標籤。`storage/database.ts` 負責開啟 expense-cycle-db（版本 2），管理 items、tagSettings 兩個儲存區。
3. 首次升級由 `storage/migrations.ts` 讀取舊版標籤顏色與順序。正常升級成功才清除舊值。格式錯誤可重試或略過異常欄位；選擇略過會保留原始 localStorage 值，但升級完成後不再自動讀取舊值。無讀取權限時不能略過。
4. 啟動時在同一筆讀寫交易內判斷並清除逾期回收桶項目。載入失敗時首頁可重試，停用新增和備份操作。

## 主要資料流

### 清單、日期與報表

- `useNowUTC8` 提供 UTC+8 日期與時間；`useTzWarningUTC8` 處理裝置時差提示與當日略過設定。
- `useViewState` 管理當次搜尋、標籤篩選、排序與統計口徑。`useItemList` 先以 `recurrence.ts` 推算下次日期，再用 `search.ts` 和 `sort.ts` 產生首頁列表。回收桶另按移除日期排序。
- `money.ts` 對首頁篩選結果計算原週期與換算總額，並提供首頁與回收桶共用的金額格式。`paymentStatus.ts` 分開計算剩餘天數提示與到期警示；已繳費僅關閉當期警示。
- AnalysisPage 以未移除項目為基礎，排除條件只適用於報表。

### 新增、編輯與刪除

- 每次開啟 ItemDialog 建立獨立編輯工作階段。由 `useItemForm` 管理草稿、確認與儲存狀態，`itemDraft.ts` 處理草稿轉換及驗證。未改動的日期保留原始值，避免短月推算結果覆蓋原始設定。
- DateFieldPopover 和 TagInput 分別處理日期與標籤輸入。移至回收桶及永久刪除共用 ConfirmDialog，失敗時可查看錯誤並重試。回收桶明細唯讀。
- `useItems` 等待交易完成後再更新項目。移除與匯入的保留期限以 UTC+8 計算，清理判斷與匯入展期見 `trash.ts`。

### 標籤管理

- `tags.ts` 計算標籤計數、顯示順序與異動結果。TagsPage 串接 TagsView，SortableTagRow 處理拖曳列。`colors.ts` 提供顏色讀取與黑白文字對比計算。
- `persistTagChange` 在交易內讀取最新顏色、順序；更名或移除還會讀取所有項目（含回收桶）。項目與標籤一併提交。這不代表其他分頁的畫面會即時同步。

### 備份與還原

1. `useBackup` 匯出 v2 JSON，含項目、回收桶、標籤與偏好，不含永久刪除項目。
2. SettingsPage 讀取檔案，`backup.ts` 在顯示確認視窗前驗證內容。v1 不還原偏好及排序，缺少顏色時沿用本機值。v2 嚴格驗證偏好，不套用本機設定的容錯預設值。
3. 確認後，在同一筆 IndexedDB 交易中覆蓋項目與標籤。回收桶從匯入當天重新計算保留期限。
4. 若選擇還原偏好，待交易成功後另寫 localStorage。這一步失敗不會回滾 IndexedDB，ImportResultDialog 會分別說明結果。

## 返回操作與驗證

`useModalBackHandler` 與 `useViewState` 共用現有 History API 流程。優先順序為對話框、選單、子頁回首頁、首頁兩秒內連按返回退出。完整狀態機重構留待 Android PWA 實測後處理。

- `npm test`：執行 `tests/core.test.mjs`，驗證純邏輯與舊資料解析，不會操作使用者的資料庫。
- `npm run lint` 和 `npm run build`：檢查靜態規則、型別與打包。
- 瀏覽器整合驗證應使用獨立測試資料，涵蓋舊版升級、交易失敗、匯入還原、短月編輯與連續標籤操作。Android 安裝版另測返回順序與退出。

