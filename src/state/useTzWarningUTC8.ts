import { useState } from "react";
import { todayISO_UTC8 } from "../utils/dates";

const TZ_WARNING_KEY = "expenseCycle.dismissTzWarning.v1";

export function useTzWarningUTC8() {
  const [tzInfo] = useState(() => ({
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "",
    offsetMin: new Date().getTimezoneOffset(),
  }));
  const [open, setOpen] = useState(() => {
    if (tzInfo.offsetMin === -480) return false;
    try {
      return localStorage.getItem(TZ_WARNING_KEY) !== todayISO_UTC8();
    } catch {
      return true;
    }
  });

  function dismissToday() {
    setOpen(false);
    localStorage.setItem(TZ_WARNING_KEY, todayISO_UTC8());
  }

  return { open, tzInfo, close: () => setOpen(false), dismissToday };
}
