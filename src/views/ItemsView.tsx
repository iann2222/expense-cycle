import type { ViewMode, SettingsV1 } from "../types/settings";
import type { SubscriptionItem, NextDates } from "../types/models";
import type { TagColors } from "../types/tags";

import {
  Alert, Button,
  Card,
  CardContent,
  Fab,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";

import { ItemCard } from "../components/ItemCard";
import { getPaymentStatus } from "../utils/paymentStatus";
import {
  formatNTD,
  formatItemAmount,
} from "../utils/money";

export function ItemsView({
  loading,
  loadError, retry, canSkip,
  items,
  nowISO,
  nextDateMap,
  tagColors,
  settings,
  viewMode,
  totalMonthlyRaw,
  totalYearlyRaw,
  totalMonthlyEq,
  totalYearlyEq,
  onChangeViewMode,
  onClickItem,
  onAdd,
  onMarkPaid,
}: {
  loading: boolean;
  loadError: string | null;
  retry: (skipInvalid?: boolean) => void;
  canSkip: boolean;
  items: SubscriptionItem[];
  nowISO: string;
  nextDateMap: Map<string, NextDates>;
  tagColors: TagColors;
  settings: SettingsV1;
  viewMode: ViewMode;

  totalMonthlyRaw: number;
  totalYearlyRaw: number;
  totalMonthlyEq: number;
  totalYearlyEq: number;

  onChangeViewMode: (mode: ViewMode) => void;
  onClickItem: (item: SubscriptionItem) => void;
  onAdd: () => void;

  onMarkPaid: (id: string, dueISO: string) => void;
}) {
  function viewModeLabel(vm: ViewMode) {
    if (vm === "original") return "依原週期";
    if (vm === "monthly") return "月";
    return "年";
  }

  const nextViewMode: ViewMode =
    viewMode === "original"
      ? "monthly"
      : viewMode === "monthly"
        ? "yearly"
        : "original";
  const switchLabel = `切換為${viewModeLabel(nextViewMode)}統計`;

  return (
    <>
      <Card variant="outlined" sx={{ mb: 2 }}>
        <CardContent>
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
          >
            <Typography variant="overline" color="text.secondary">
              總計（{viewModeLabel(viewMode)}）
            </Typography>
            <Tooltip title={switchLabel}>
              <IconButton
                size="small"
                aria-label={switchLabel}
                onClick={() => onChangeViewMode(nextViewMode)}
              >
                <SwapHorizIcon />
              </IconButton>
            </Tooltip>
          </Stack>

          {viewMode === "original" ? (
            <Typography variant="h6" sx={{ mt: 0.5 }}>
              {formatNTD(totalMonthlyRaw)} / 月 ＋ {formatNTD(totalYearlyRaw)} /
              年
            </Typography>
          ) : viewMode === "monthly" ? (
            <Typography variant="h5">
              {formatNTD(totalMonthlyEq)}
            </Typography>
          ) : (
            <Typography variant="h5">
              {formatNTD(totalYearlyEq)}
            </Typography>
          )}
        </CardContent>
      </Card>

      {loading && (
        <Typography color="text.secondary" sx={{ mt: 2 }}>
          載入中…
        </Typography>
      )}

      {loadError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {loadError}
          <Stack direction="row">
            <Button onClick={() => retry()}>重新嘗試</Button>
            {canSkip && <Button onClick={() => retry(true)}>略過異常設定</Button>}
          </Stack>
        </Alert>
      )}

      <Stack spacing={2}>
        {items.map((item) => {
          const next = nextDateMap.get(item.id);
          const payableISO = next?.nextPayable ?? item.payableFromISO;
          const dueISO = next?.nextDue ?? item.dueDateISO;

          const { alert, statusText } = getPaymentStatus(item, dueISO, nowISO, settings);

          const amountLabel = formatItemAmount(item, viewMode);

          return (
            <ItemCard
              key={item.id}
              item={item}
              amountLabel={amountLabel}
              tagColors={tagColors}
              payableISO={payableISO}
              dueISO={dueISO}
              statusText={statusText}
              alert={alert}
              markPaidVisible={alert}
              onMarkPaid={() => onMarkPaid(item.id, dueISO)}
              onClick={() => onClickItem(item)}
            />
          );
        })}
      </Stack>

      <Fab
        disabled={loading || !!loadError}
        color="primary"
        sx={{ position: "fixed", right: 20, bottom: 20 }}
        onClick={onAdd}
      >
        <AddIcon />
      </Fab>
    </>
  );
}
