import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography,
} from "@mui/material";
import { useMediaQuery, useTheme } from "@mui/material";
import type { SubscriptionItem } from "../types/models";
import { useModalBackHandler } from "../state/useModalBackHandler";
import { useItemForm } from "../state/useItemForm";
import { DateFieldPopover } from "./DateFieldPopover";
import { TagInput } from "./TagInput";
import { ConfirmDialog } from "./ConfirmDialog";

export function ItemDialog({
  open,
  initialItem,
  onClose,
  onSubmit,
  onMoveToTrash,
  showWeekdayInDayPicker,
  nowISO,
}: {
  open: boolean;
  initialItem?: SubscriptionItem;
  onClose: () => void;
  onSubmit: (item: SubscriptionItem) => Promise<void>;
  onMoveToTrash: (id: string) => Promise<void>;
  showWeekdayInDayPicker: boolean;
  nowISO: string;
}) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const { draft, patch, confirmation, confirm, saveError, busy, requestClose, handleSaveClick, doSubmit } =
    useItemForm(initialItem, nowISO, onSubmit, onClose);
  const { name, amount, cycle, payableFromISO, dueDateISO, paymentMethod, needsAttention, tags, notes } = draft;
  const dirtyConfirmOpen = confirmation === "discard";
  const dateConfirmOpen = !!confirmation && typeof confirmation === "object";
  useModalBackHandler(open, requestClose);
  useModalBackHandler(dirtyConfirmOpen || dateConfirmOpen, () => confirm(null));

  const showDateRule = [payableFromISO, dueDateISO, initialItem?.payableFromISO, initialItem?.dueDateISO]
    .some((iso) => iso && (cycle === "monthly" ? Number(iso.slice(-2)) >= 29 : iso.endsWith("-02-29")));

  const isEdit = !!initialItem;
  const shouldAutoSelectName = !isMobile && name.trim() === "(未命名)";

  return (
    <>
      <Dialog
        open={open}
        onClose={requestClose}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>花費項目</DialogTitle>

        <DialogContent inert={busy}>
          {saveError ? (
            <Alert severity="error" sx={{ mb: 2 }}>
              {saveError}
            </Alert>
          ) : null}

          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="項目名稱"
              value={name}
              onChange={(e) => patch({ name: e.target.value })}
              fullWidth
              autoFocus={shouldAutoSelectName}
              onFocus={(e) => {
                if (name.trim() === "(未命名)") {
                  requestAnimationFrame(() => e.target.select());
                }
              }}
            />

            <Stack direction="row" spacing={1} alignItems="flex-start">
              <TextField
                label="金額"
                type="number"
                value={amount}
                onChange={(e) => patch({ amount: e.target.value })}
                fullWidth
                placeholder="例如：700"
                slotProps={{
                  htmlInput: { min: 0, inputMode: "numeric" },
                }}
              />

              <TextField
                select
                label="週期"
                value={cycle}
                onChange={(e) =>
                  patch({ cycle: e.target.value as "monthly" | "yearly" })
                }
                sx={{ width: 140, flexShrink: 0 }}
              >
                <MenuItem value="monthly">每月</MenuItem>
                <MenuItem value="yearly">每年</MenuItem>
              </TextField>
            </Stack>

            <DateFieldPopover
              label="可繳日"
              valueISO={payableFromISO}
              onChangeISO={(payableFromISO) => patch({ payableFromISO })}
              showWeekdayInDayPicker={showWeekdayInDayPicker}
            />

            <DateFieldPopover
              label="截止日"
              valueISO={dueDateISO}
              onChangeISO={(dueDateISO) => patch({ dueDateISO })}
              showWeekdayInDayPicker={showWeekdayInDayPicker}
            />
            {showDateRule && (
              <Typography variant="caption" color="text.secondary">
                若當月無對應日期，則以月底計算，後續週期仍依原設定日期推算。
              </Typography>
            )}

            <Divider />

            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={2}
              alignItems="flex-start"
            >
              <Box sx={{ width: { xs: "100%", sm: 320 }, flexShrink: 0 }}>
                <TextField
                  label="付款方式"
                  value={paymentMethod}
                  onChange={(e) => patch({ paymentMethod: e.target.value })}
                  fullWidth
                  helperText="例如：主動繳款、信用卡自動扣繳"
                />
              </Box>

              <Box sx={{ flex: 1, minWidth: 0 }}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={needsAttention}
                      onChange={(e) => patch({ needsAttention: e.target.checked })}
                    />
                  }
                  label="即將到期警示"
                  sx={{ m: 0 }}
                />
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{
                    mt: 0.5,
                    pl: 7.3,
                    display: "block",
                    lineHeight: 1.4,
                    whiteSpace: "normal",
                    wordBreak: "break-word",
                  }}
                >
                  接近截止日時以顏色警示。
                </Typography>
              </Box>
            </Stack>

            <TagInput tags={tags} isMobile={isMobile} onChange={(tags) => patch({ tags })} />

            <TextField
              label="備註"
              value={notes}
              onChange={(e) => patch({ notes: e.target.value })}
              fullWidth
              multiline
              minRows={1}
            />
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>
          {isEdit && (
            <Button disabled={busy} color="error" onClick={() => confirm("trash")}>
              移除
            </Button>
          )}

          <Box sx={{ flex: 1 }} />

          <Stack direction="row" spacing={1} justifyContent="flex-end">
            <Button disabled={busy} onClick={onClose}>取消</Button>
            <Button disabled={busy} variant="contained" onClick={handleSaveClick}>
              儲存
            </Button>
          </Stack>
        </DialogActions>
      </Dialog>

      {/* Dirty Confirm */}
      <Dialog
        open={dirtyConfirmOpen}
        onClose={() => confirm(null)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>尚未儲存</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            你有尚未儲存的變更。要儲存後退出，還是捨棄變更？
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button
            color="error"
            onClick={() => {
              confirm(null);
              onClose();
            }}
          >
            捨棄變更
          </Button>
          <Button
            onClick={() => {
              confirm(null);
              handleSaveClick();
            }}
          >
            儲存並退出
          </Button>
          <Button
            variant="contained"
            onClick={() => confirm(null)}
          >
            繼續編輯
          </Button>
        </DialogActions>
      </Dialog>

      {/* 日期覆蓋確認 */}
      <Dialog
        open={dateConfirmOpen}
        onClose={() => confirm(null)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>日期已變更</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            本次修改包含了「可繳日」或「截止日」。確定要編輯日期嗎？
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            若「放棄日期修改」仍會儲存其他欄位變更，只有日期維持不變。
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              confirm(null);
              void doSubmit(false);
            }}
          >
            放棄日期修改
          </Button>

          <Button
            variant="contained"
            onClick={() => {
              confirm(null);
              void doSubmit(true);
            }}
            autoFocus
          >
            儲存日期修改
          </Button>
        </DialogActions>
      </Dialog>

      {initialItem && (
        <ConfirmDialog open={confirmation === "trash"} title="確定移除？" action="移除"
          message="移除後此項目會進入回收桶，30 天後永久刪除。"
          onClose={() => confirm(null)}
          onConfirm={async () => {
            await onMoveToTrash(initialItem.id);
            onClose();
          }}
        />
      )}
    </>
  );
}
