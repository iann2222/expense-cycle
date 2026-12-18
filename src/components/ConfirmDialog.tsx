import { useState } from "react";
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from "@mui/material";
import { useModalBackHandler } from "../state/useModalBackHandler";
import { errorMessage } from "../utils/errors";

export function ConfirmDialog({ open, title, message, action, onClose, onConfirm }: {
  open: boolean;
  title: string;
  message: string;
  action: string;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  function close() {
    if (busy) return;
    setError("");
    onClose();
  }
  useModalBackHandler(open, close);

  async function submit() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await onConfirm();
      onClose();
    } catch (cause) {
      setError(action + "失敗：" + errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onClose={close} fullWidth maxWidth="xs">
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary">{message}</Typography>
        {error && <Alert severity="error">{error}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button disabled={busy} onClick={close}>取消</Button>
        <Button disabled={busy} color="error" variant="contained" onClick={submit} autoFocus>
          {action}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
