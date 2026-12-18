export const TZ = "Asia/Taipei";

export type ISODate = `${number}-${string}-${string}`;

export function daysInMonth(y: number, m: number) {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function isISODate(value: unknown): value is ISODate {
  if (typeof value !== "string" || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  return m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m);
}

export function parseISO(iso: string) {
  if (!isISODate(iso)) throw new RangeError("無效日期");
  const [y, m, d] = iso.split("-").map(Number);
  return { y, m, d };
}

export function toISO(y: number, m: number, d: number): ISODate {
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export function todayISO_UTC8() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function timeHM_UTC8() {
  return new Intl.DateTimeFormat("zh-TW", {
    timeZone: TZ,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
    .format(new Date())
    .replace(/\s/g, ""); // 有些環境會是「下午 1:27」，這裡把空白移掉
}

/** 差幾天（用 UTC 中午，避免時區/DST 造成落在前/後一天） */
export function diffDays(fromISO: string, toISO: string) {
  const [fy, fm, fd] = fromISO.split("-").map(Number);
  const [ty, tm, td] = toISO.split("-").map(Number);

  const a = Date.UTC(fy, fm - 1, fd, 12, 0, 0);
  const b = Date.UTC(ty, tm - 1, td, 12, 0, 0);

  return Math.round((b - a) / 86400000);
}

/** 加減天數（以 UTC+8 的「日期」為基準回傳 YYYY-MM-DD） */
export function addDaysISO_UTC8(iso: string, days: number) {
  const { y, m: mo, d } = parseISO(iso);

  // 用 UTC 中午當錨點避免落在時區邊界，之後再用 Asia/Taipei 格式化成日期。
  const base = Date.UTC(y, mo - 1, d, 12, 0, 0);
  const next = base + days * 86400000;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(next));
}

export function weekdayZh(iso: string) {
  const { y, m, d } = parseISO(iso);

  // 用 UTC 的中午建 Date，避免任何時區換算造成日期落在前/後一天
  const date = new Date(Date.UTC(y, (m || 1) - 1, d || 1, 12, 0, 0));

  const w = new Intl.DateTimeFormat("zh-TW", {
    timeZone: TZ,
    weekday: "short",
  }).format(date);

  return w.replace(/^週/, "");
}
