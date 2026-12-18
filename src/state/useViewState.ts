import { handleModalBack } from "./useModalBackHandler";
import * as React from "react";
import type {
  ViewMode,
  SortKey,
  SortOrder,
  SettingsV1,
} from "../types/settings";

export type View = "items" | "tags" | "analysis" | "settings" | "trash";

const EXIT_WINDOW_MS = 2000;

// 定義 History State 形狀，確保型別安全
type EcState =
  | { __ec: true; kind: "view"; view: View }
  | { __ec: true; kind: "guard"; view: "items" };

function makeViewState(view: View): EcState {
  return { __ec: true, kind: "view", view };
}
function makeGuardState(): EcState {
  return { __ec: true, kind: "guard", view: "items" };
}

// 判斷當前 state 是否為我們控制的
function isEcState(s: unknown): s is EcState {
  if (!s || typeof s !== "object" || !("__ec" in s) || s.__ec !== true ||
      !("kind" in s) || !("view" in s)) return false;
  if (s.kind === "guard") return s.view === "items";
  return s.kind === "view" && ["items", "tags", "analysis", "settings", "trash"].includes(String(s.view));
}

function pushGuard() {
  window.history.pushState(makeGuardState(), "", window.location.href);
}

function rebuildItemsGuard() {
  window.history.replaceState(makeViewState("items"), "", window.location.href);
  pushGuard();
}

export function useViewState(settings: SettingsV1) {
  const [view, setView] = React.useState<View>("items");
  const viewRef = React.useRef(view);
  React.useEffect(() => void (viewRef.current = view), [view]);

  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const drawerOpenRef = React.useRef(drawerOpen);
  React.useEffect(() => void (drawerOpenRef.current = drawerOpen), [drawerOpen]);

  // 設定與篩選狀態
  const [viewMode, setViewMode] = React.useState<ViewMode>(
    settings.defaultViewMode
  );
  const [sortKey, setSortKey] = React.useState<SortKey>(settings.defaultSortKey);
  const [sortOrder, setSortOrder] = React.useState<SortOrder>(
    settings.defaultSortOrder
  );
  const [searchText, setSearchText] = React.useState("");
  const [selectedTags, setSelectedTags] = React.useState<string[]>([]);

  const viewModeTouchedRef = React.useRef(false);
  const sortTouchedRef = React.useRef(false);

  // TODO: 將返回流程改為單一狀態機，先以 Android PWA 實測確認
  // 對話框 > 選單 > 子頁 > 首頁連按兩次退出的優先順序。
  const allowExitOnceRef = React.useRef(false);
  const lastBackAtRef = React.useRef(0);
  const interactedRef = React.useRef(false);

  const [backHintOpen, setBackHintOpen] = React.useState(false);

  // 初始化設定同步
  React.useEffect(() => {
    if (!viewModeTouchedRef.current) setViewMode(settings.defaultViewMode);
  }, [settings.defaultViewMode]);
  React.useEffect(() => {
    if (!sortTouchedRef.current) setSortKey(settings.defaultSortKey);
  }, [settings.defaultSortKey]);
  React.useEffect(() => {
    if (!sortTouchedRef.current) setSortOrder(settings.defaultSortOrder);
  }, [settings.defaultSortOrder]);

  // 提示視窗控制
  function closeBackHint() {
    setBackHintOpen(false);
  }

  // 監聽使用者互動以啟用 History API (Chrome 限制)
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const markInteracted = () => {
      if (interactedRef.current) return;
      interactedRef.current = true;
      rebuildItemsGuard();
    };
    window.addEventListener("pointerdown", markInteracted, { passive: true });
    window.addEventListener("touchstart", markInteracted, { passive: true });
    window.addEventListener("keydown", markInteracted);
    return () => {
      window.removeEventListener("pointerdown", markInteracted);
      window.removeEventListener("touchstart", markInteracted);
      window.removeEventListener("keydown", markInteracted);
    };
  }, []);

  // Drawer 控制
  function openDrawer() {
    setDrawerOpen(true);
  }
  function closeDrawer() {
    setDrawerOpen(false);
  }

  function goTo(next: View) {
    setView(next);
    setDrawerOpen(false);

    if (typeof window === "undefined") return;
    if (!interactedRef.current) return;

    if (next === "items") {
      rebuildItemsGuard();
      return;
    }

    const cur = window.history.state;
    if (isEcState(cur) && cur.kind === "view" && cur.view !== "items") {
      window.history.replaceState(makeViewState(next), "", window.location.href);
    } else {
      window.history.pushState(makeViewState(next), "", window.location.href);
    }
  }


  // 其他 UI 邏輯
  function changeViewMode(mode: ViewMode) {
    viewModeTouchedRef.current = true;
    setViewMode(mode);
  }
  function resetViewModeToDefault() {
    viewModeTouchedRef.current = false;
    setViewMode(settings.defaultViewMode);
  }
  function changeSortKey(key: SortKey) {
    sortTouchedRef.current = true;
    setSortKey(key);
  }
  function changeSortOrder(order: SortOrder) {
    sortTouchedRef.current = true;
    setSortOrder(order);
  }
  function resetSortToDefault() {
    sortTouchedRef.current = false;
    setSortKey(settings.defaultSortKey);
    setSortOrder(settings.defaultSortOrder);
  }
  function toggleTag(tag: string) {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  }
  function clearFilters() {
    setSearchText("");
    setSelectedTags([]);
  }

  React.useEffect(() => {
    if (typeof window === "undefined") return;

    const resetAllowExitSoon = () => {
      window.setTimeout(() => {
        allowExitOnceRef.current = false;
      }, 0);
    };

    const onPopState = () => {
      if (allowExitOnceRef.current) {
        resetAllowExitSoon();
        return;
      }

      if (!interactedRef.current) return;

      if (handleModalBack()) {
        const current = viewRef.current;
        if (current === "items") pushGuard();
        else window.history.pushState(makeViewState(current), "", window.location.href);
        return;
      }

      window.setTimeout(() => {
        // 1) Drawer 開啟：返回鍵先關 Drawer，並補 Guard 回來
        if (drawerOpenRef.current) {
          setDrawerOpen(false);
          pushGuard();
          return;
        }

        const v = viewRef.current;

        // 2) 非首頁：返回鍵先回首頁（不動 history，因為此時已經落在 Guard 上）
        if (v !== "items") {
          setView("items");
          return;
        }

        // 3) 首頁：雙擊退出
        const now = Date.now();
        const delta = now - lastBackAtRef.current;

        if (delta <= EXIT_WINDOW_MS) {
          closeBackHint();
          allowExitOnceRef.current = true;
          window.history.back(); // 放行：真正離開 standalone PWA / 回上一層
          resetAllowExitSoon();
          return;
        }

        // 第一次 back：提示 + 補 Guard（避免直接退出）
        lastBackAtRef.current = now;
        setBackHintOpen(true);
        pushGuard();
      }, 0);
    };


    window.addEventListener("popstate", onPopState);

    const onPageShow = () => {
      allowExitOnceRef.current = false;
    };
    window.addEventListener("pageshow", onPageShow);

    return () => {
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, []);

  return {
    view,
    drawerOpen,
    viewMode,
    sortKey,
    sortOrder,
    searchText,
    setSearchText,
    selectedTags,
    setSelectedTags,
    toggleTag,
    clearFilters,
    openDrawer,
    closeDrawer,
    goTo,
    changeViewMode,
    resetViewModeToDefault,
    changeSortKey,
    changeSortOrder,
    resetSortToDefault,
    backHintOpen,
    closeBackHint,
  };
}
