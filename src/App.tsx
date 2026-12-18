import { useItemList } from "./state/useItemList";
import { errorMessage } from "./utils/errors";
import type { SettingsActions } from "./state/useSettings";
import { useEffect, useMemo, useRef, useState } from "react";
import type { SubscriptionItem } from "./types/models";
import type { SettingsV1 } from "./types/settings";
import { useItems } from "./state/useItems";
import { DB_NAME, STORE_NAME } from "./storage/database";
import { useViewState } from "./state/useViewState";

import {
  AppBar,
  Box,
  Container,
  IconButton,
  Snackbar,
  Toolbar,
  Typography,
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";

import { AppDrawer } from "./components/AppDrawer";
import { ItemDialog } from "./components/ItemDialog";
import { TagsPage } from "./views/TagsPage";
import { ItemsView } from "./views/ItemsView";
import { TrashView } from "./views/TrashView";
import { AnalysisPage } from "./views/AnalysisPage";

import { SettingsPage } from "./views/SettingsPage";

import { summarizeTags } from "./utils/tags";
import { useNowUTC8 } from "./state/useNowUTC8";
import { ImportResultDialog } from "./components/ImportResultDialog";

import { useTzWarningUTC8 } from "./state/useTzWarningUTC8";
import { TzWarningDialog } from "./components/TzWarningDialog";

import { useBackup } from "./state/useBackup";

const PWA_SYSTEM_COLOR = "#000000";

export default function App({
  settings,
  actions,
}: {
  settings: SettingsV1;
  actions: SettingsActions;
}) {
  const {
    tagColors, tagOrder,
    loading,
    loadError,
    items,
    activeItems,
    trashItems,
    add,
    update,
    updateTags,
    softDelete,
    restore,
    removeForever,
    retry, canSkip,
    importBackupReplace,
  } = useItems();

  const viewState = useViewState(settings);

  // Android PWA 狀態列固定使用黑色，避免系統分隔線在深色模式露出異色。
  useEffect(() => {
    document
      .querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')
      .forEach((meta) => {
        meta.setAttribute("content", PWA_SYSTEM_COLOR);
      });
  }, []);

  // dialog state
  const [session, setSession] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<SubscriptionItem | undefined>(
    undefined,
  );

  const { nowISO, timeHM } = useNowUTC8();

  async function renameTag(tag: string, to: string) {
    await updateTags({ kind: "rename", tag, to });
    viewState.setSelectedTags((tags) => Array.from(new Set(tags.map((t) => t === tag ? to : t))));
  }

  const tz = useTzWarningUTC8();

  const backup = useBackup({
    items, tags: { tagColors, tagOrder },
    importBackupReplace,
    settings,
    restoreSettings: actions.restoreSettings,
    onImportDone: () => {
      viewState.goTo("items");
    },
  });

  // tags
  const availableTags = useMemo(() => summarizeTags(activeItems).tags, [activeItems]);

  const { setSelectedTags } = viewState;
  useEffect(() => {
    setSelectedTags((prev) => {
      if (prev.every((tag) => availableTags.includes(tag))) return prev;
      return prev.filter((tag) => availableTags.includes(tag));
    });
  }, [availableTags, setSelectedTags]);

  const [writeError, setWriteError] = useState("");
  const pending = useRef(new Set<string>());
  async function reportFailure(operation: string, task: () => Promise<void>, id?: string) {
    if (id && pending.current.has(id)) return;
    if (id) pending.current.add(id);
    try {
      await task();
    } catch (error) {
      setWriteError(`${operation}失敗：${errorMessage(error)}`);
    } finally {
      if (id) pending.current.delete(id);
    }
  }

  const { nextDateMap, visibleActiveItems, visibleTrashItems, totals } =
    useItemList(activeItems, trashItems, nowISO, viewState);

  const appTitle = {
    items: "ExpenseCycle",
    tags: "標籤管理",
    analysis: "分析報表",
    settings: "設定",
    trash: "回收桶",
  }[viewState.view];

  function handleTopLeftClick() {
    // tags / analysis / settings / trash：左上角 = 回首頁
    if (viewState.view !== "items") {
      viewState.goTo("items");
      return;
    }
    // items：左上角 = 開選單
    viewState.openDrawer();
  }

  return (
    <>
      <AppBar
        position="fixed"
        elevation={0}
        sx={(theme) => ({
          bgcolor:
            theme.palette.mode === "dark"
              ? "rgba(255,255,255,0.04)" // 深色主題：保留你原本的霧面效果
              : "#4d83daff",

          color: "#ffffffff",

          backdropFilter:
            theme.palette.mode === "dark" ? "saturate(180%) blur(6px)" : "none",

          borderBottom: "1px solid",
          borderColor:
            theme.palette.mode === "dark" ? "divider" : "transparent",
        })}
      >
        <Toolbar>
          <IconButton
            edge="start"
            sx={{
              mr: 1,
              color: "#fff",
            }}
            onClick={handleTopLeftClick}
          >
            {viewState.view !== "items" ? <ArrowBackIcon /> : <MenuIcon />}
          </IconButton>

          <Typography
            variant="h6"
            sx={{
              position: "absolute",
              left: "50%",
              transform: "translateX(-50%)",
            }}
          >
            {appTitle}
          </Typography>
        </Toolbar>
      </AppBar>

      <Toolbar />

      <AppDrawer
        open={viewState.drawerOpen}
        onClose={viewState.closeDrawer}
        nowISO={nowISO}
        timeHM={timeHM}
        searchText={viewState.searchText}
        onSearchChange={viewState.setSearchText}
        availableTags={availableTags}
        selectedTags={viewState.selectedTags}
        onToggleTag={viewState.toggleTag}
        onClearFilters={viewState.clearFilters}
        tagColors={tagColors}
        sortKey={viewState.sortKey}
        sortOrder={viewState.sortOrder}
        onChangeSortKey={viewState.changeSortKey}
        onChangeSortOrder={viewState.changeSortOrder}
        onResetSortToDefault={viewState.resetSortToDefault}
        viewMode={viewState.viewMode}
        onChangeViewMode={viewState.changeViewMode}
        onResetViewModeToDefault={viewState.resetViewModeToDefault}
        view={viewState.view}
        onNavigate={viewState.goTo}
      />

      <Box sx={{ py: 3 }}>
        <Container maxWidth="sm">
          {viewState.view === "tags" && (
            <TagsPage
              items={items}
              tagColors={tagColors}
              tagOrder={tagOrder}
              onReorderTags={(order) => reportFailure("更新標籤排序", () => updateTags({ kind: "order", order }))}
              onSetTagColor={(tag, color) => updateTags({ kind: "color", tag, color })}
              onRenameTag={renameTag}
              onRemoveTag={(tag) => updateTags({ kind: "remove", tag })}
            />
          )}

          {viewState.view === "items" && (
            <ItemsView
              loading={loading}
              loadError={loadError}
              retry={retry}
              canSkip={canSkip}
              items={visibleActiveItems}
              nowISO={nowISO}
              nextDateMap={nextDateMap}
              tagColors={tagColors}
              settings={settings}
              viewMode={viewState.viewMode}
              totalMonthlyRaw={totals.monthly}
              totalYearlyRaw={totals.yearly}
              totalMonthlyEq={totals.monthlyEq}
              totalYearlyEq={totals.yearlyEq}
              onChangeViewMode={viewState.changeViewMode}
              onClickItem={(it) => {
                setEditing(it);
                setSession((id) => id + 1);
                setDialogOpen(true);
              }}
              onAdd={() => {
                setEditing(undefined);
                setSession((id) => id + 1);
                setDialogOpen(true);
              }}
              onMarkPaid={(id, dueISO) => {
                const target = activeItems.find((x) => x.id === id);
                if (!target) return;
                reportFailure("標記已繳費", () => update({ ...target, paidForDueISO: dueISO }), id);
              }}
            />
          )}

          {viewState.view === "analysis" && <AnalysisPage items={activeItems} />}

          {viewState.view === "trash" && (
            <TrashView
              items={visibleTrashItems}
              viewMode={viewState.viewMode}
              onRestore={(id) => reportFailure("還原", () => restore(id), id)}
              onRemoveForever={removeForever}
            />
          )}

          {viewState.view === "settings" && (
            <SettingsPage
              settings={settings}
              actions={actions}
              onExport={backup.exportToFile}
              onImport={backup.importBackup}
              backupDisabled={loading || !!loadError}
              origin={window.location.origin}
              dbName={DB_NAME}
              storeName={STORE_NAME}
              itemsCount={{
                active: activeItems.length,
                trash: trashItems.length,
                total: items.length,
              }}
            />
          )}
        </Container>
      </Box>

      <ItemDialog
        key={session}
        open={dialogOpen}
        initialItem={editing}
        onClose={() => setDialogOpen(false)}
        showWeekdayInDayPicker={settings.showWeekdayInDayPicker}
        nowISO={nowISO}
        onSubmit={(item) => editing ? update(item) : add(item)}
        onMoveToTrash={softDelete}
      />

      <ImportResultDialog
        open={backup.result.open}
        success={backup.result.success}
        warning={backup.result.warning}
        message={backup.result.message}
        onClose={backup.closeResult}
      />

      <TzWarningDialog
        open={tz.open}
        tzInfo={tz.tzInfo}
        onClose={tz.close}
        onDismissToday={() => {
          try {
            tz.dismissToday();
          } catch {
            setWriteError("無法儲存今天不再提醒的設定。");
          }
        }}
      />

      <Snackbar open={!!writeError} message={writeError} autoHideDuration={6000}
        onClose={() => setWriteError("")} />
      <Snackbar
        open={viewState.backHintOpen}
        autoHideDuration={1500}
        onClose={viewState.closeBackHint}
        message="再按一次返回鍵後退出"
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        slotProps={{
          content: {
            sx: {
              width: "auto",
              maxWidth: "fit-content",
              mx: "auto",
              textAlign: "center",
              display: "flex",
              justifyContent: "center",
              borderRadius: 999,
              px: 2,
              py: 0.5,
            },
          },
        }}
      />
    </>
  );
}
