import * as React from "react";
import { Box, Button, MenuItem, Popover, Stack, TextField, Typography } from "@mui/material";
import { useModalBackHandler } from "../state/useModalBackHandler";
import { weekdayZh, daysInMonth, parseISO, toISO, todayISO_UTC8 } from "../utils/dates";

export function DateFieldPopover({
  label,
  valueISO,
  onChangeISO,
  showWeekdayInDayPicker,
}: {
  label: string;
  valueISO: string;
  onChangeISO: (iso: string) => void;
  showWeekdayInDayPicker: boolean;
}) {
  const [anchorEl, setAnchorEl] = React.useState<HTMLElement | null>(null);
  const { y, m, d } = React.useMemo(() => parseISO(valueISO), [valueISO]);

  const years = React.useMemo(() => {
    const now = parseISO(todayISO_UTC8()).y;
    const start = now - 10;
    const end = now + 10;
    const arr: number[] = [];
    for (let yy = start; yy <= end; yy++) arr.push(yy);
    return arr;
  }, []);

  const maxD = React.useMemo(() => daysInMonth(y, m), [y, m]);
  const days = React.useMemo(
    () => Array.from({ length: maxD }, (_, i) => i + 1),
    [maxD]
  );

  function open(e: React.MouseEvent<HTMLElement>) {
    setAnchorEl(e.currentTarget);
  }
  function close() {
    setAnchorEl(null);
  }

  useModalBackHandler(!!anchorEl, close);

  function setY(nextY: number) {
    const nextMax = daysInMonth(nextY, m);
    const nextD = Math.min(d, nextMax);
    onChangeISO(toISO(nextY, m, nextD));
  }
  function setM(nextM: number) {
    const nextMax = daysInMonth(y, nextM);
    const nextD = Math.min(d, nextMax);
    onChangeISO(toISO(y, nextM, nextD));
  }
  function setD(nextD: number) {
    onChangeISO(toISO(y, m, nextD));
  }

  const display = `${valueISO}（${weekdayZh(valueISO)}）`;

  return (
    <Box>
      <TextField
        label={label}
        value={display}
        fullWidth
        slotProps={{
          input: { readOnly: true },
        }}
        onClick={open}
      />

      <Popover
        open={!!anchorEl}
        anchorEl={anchorEl}
        onClose={close}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
      >
        <Box sx={{ p: 2, width: 340 }}>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            {label}：{display}
          </Typography>

          <Stack direction="row" spacing={1}>
            <TextField
              select
              size="small"
              value={y}
              onChange={(e) => setY(Number(e.target.value))}
              sx={{ flex: 1 }}
            >
              {years.map((yy) => (
                <MenuItem key={yy} value={yy}>
                  {yy} 年
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              size="small"
              value={m}
              onChange={(e) => setM(Number(e.target.value))}
              sx={{ flex: 1 }}
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map((mm) => (
                <MenuItem key={mm} value={mm}>
                  {mm} 月
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              size="small"
              value={d}
              onChange={(e) => setD(Number(e.target.value))}
              sx={{ flex: 1 }}
            >
              {days.map((dd) => {
                const iso = toISO(y, m, dd);
                const labelText = showWeekdayInDayPicker
                  ? `${dd}（${weekdayZh(iso)}）`
                  : `${dd}`;
                return (
                  <MenuItem key={dd} value={dd}>
                    {labelText}
                  </MenuItem>
                );
              })}
            </TextField>
          </Stack>

          <Stack direction="row" justifyContent="flex-end" sx={{ mt: 2 }}>
            <Button onClick={close}>完成</Button>
          </Stack>
        </Box>
      </Popover>
    </Box>
  );
}
