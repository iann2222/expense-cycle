import { changeTags, summarizeTags } from "../src/utils/tags.ts";
import { getTagColor, pickReadableTextColor } from "../src/utils/colors.ts";
import { createDraft, prepareItem } from "../src/utils/itemDraft.ts";
import { prepareBackup, validateBackupPayload } from "../src/utils/backup.ts";
import { readLegacyTags } from "../src/storage/migrations.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { addDaysISO_UTC8, diffDays, isISODate } from "../src/utils/dates.ts";
import { computeNextDates } from "../src/utils/recurrence.ts";
import { expenseTotals, formatNTD, toMonthlyAmount, toYearlyAmount } from "../src/utils/money.ts";
import { renewTrash, shouldPurge } from "../src/utils/trash.ts";

const item = {
  id: "a", name: "房租", currency: "TWD", cycle: "monthly", amount: 1000,
  payableFromISO: "2026-01-01", dueDateISO: "2026-01-10",
  paymentMethod: "", tags: [],
};
const trash = { ...item, id: "b", deletedAtISO: "2026-01-01", purgeAfterISO: "2026-01-31" };
const validate = (...items) => validateBackupPayload({ version: 1, items });

test("閏日與跨年", () => {
  assert.equal(isISODate("2026-02-29"), false);
  assert.equal(addDaysISO_UTC8("2024-02-28", 1), "2024-02-29");
  assert.equal(diffDays("2026-12-31", "2027-01-01"), 1);
});

test("截止日隔天才輪替", () => {
  assert.equal(computeNextDates(item, "2026-01-10").nextDue, "2026-01-10");
  assert.deepEqual(computeNextDates(item, "2026-01-11"), {
    nextPayable: "2026-02-01", nextDue: "2026-02-10",
  });
});

test("年與月換算", () => {
  assert.equal(toYearlyAmount(item), 12000);
  assert.equal(toMonthlyAmount({ ...item, cycle: "yearly" }), 1000 / 12);
});

test("接受正常與回收桶資料，拒絕重複 ID", () => {
  assert.deepEqual(validate(item, trash).map(x => x.id), ["a", "b"]);
  assert.throws(() => validate(item, item), /ID/);
});

for (const invalid of [
  { amount: -1 }, { amount: 1.5 }, { amount: Number.MAX_SAFE_INTEGER + 1 },
  { dueDateISO: "2026-02-31" }, { payableFromISO: "2026-13-01" },
  { paidForDueISO: "abc" }, { purgeAfterISO: "2000-01-01" },
  { deletedAtISO: "2026-03-01", purgeAfterISO: "2026-02-01" },
]) {
  test("拒絕異常備份 " + JSON.stringify(invalid), () => {
    assert.throws(() => validate({ ...item, ...invalid }));
  });
}

test("清除時保護未刪除與日期異常的項目", () => {
  assert.equal(shouldPurge(trash, "2026-02-01"), true);
  assert.equal(shouldPurge({ ...item, purgeAfterISO: trash.purgeAfterISO }, "2026-02-01"), false);
  assert.equal(shouldPurge({ ...trash, purgeAfterISO: "123" }, "2026-02-01"), false);
});

test("短月份後分別恢復可繳日與截止日", () => {
  const rent = { ...item, payableFromISO: "2026-01-30", dueDateISO: "2026-01-31" };
  assert.equal(computeNextDates(rent, "2026-02-01").nextDue, "2026-02-28");
  assert.deepEqual(computeNextDates(rent, "2026-03-01"), {
    nextPayable: "2026-03-30", nextDue: "2026-03-31",
  });
  assert.equal(computeNextDates(rent, "2026-04-01").nextDue, "2026-04-30");
});

test("閏年恢復 2 月 29 日", () => {
  const fee = { ...item, cycle: "yearly", dueDateISO: "2024-02-29" };
  assert.equal(computeNextDates(fee, "2025-01-01").nextDue, "2025-02-28");
  assert.equal(computeNextDates(fee, "2028-01-01").nextDue, "2028-02-29");
});

test("加總後才四捨五入，極小正數與零元分開顯示", () => {
  const yearly = { ...item, cycle: "yearly" };
  assert.equal(formatNTD(expenseTotals([yearly, yearly]).monthlyEq), "167 NTD");
  assert.equal(formatNTD(5 / 12), "< 1 NTD");
  assert.equal(formatNTD(0), "0 NTD");
});

test("遷移保留舊標籤顏色與順序，損壞資料不得靜默覆蓋", () => {
  const storage = { getItem: key => key.endsWith("tagOrder") ? '["B","A"]' : '{"A":"#ffff00"}' };
  assert.deepEqual(readLegacyTags(storage), { tagColors: { A: "#ffff00" }, tagOrder: ["B", "A"] });
  assert.throws(() => readLegacyTags({ getItem: () => "null" }));
});

const settings = {
  version: 1, themeMode: "light", defaultSortKey: "name", defaultSortOrder: "desc",
  defaultViewMode: "monthly", alertDays: -1, statusWindowDays: 7, showWeekdayInDayPicker: false,
};
const backup = { version: 2, items: [item, trash], tagColors: { A: "#123456" }, tagOrder: ["A"], settings };

test("v1 保留本機偏好與排序，v2 帶入完整設定", () => {
  const old = prepareBackup({ version: 1, items: [item], tagColors: backup.tagColors });
  assert.equal(old.settings, undefined);
  assert.deepEqual(old.tags, { tagColors: backup.tagColors });
  const next = prepareBackup(backup);
  assert.deepEqual(next.settings, settings);
  assert.deepEqual(next.tags.tagOrder, ["A"]);
});

test("拒絕不支援版本與損壞的 v2 內容", () => {
  for (const invalid of [{ version: 3 }, { tagColors: null }, { tagOrder: [1] },
    { settings: undefined }, { settings: { ...settings, themeMode: "blue" } }]) {
    assert.throws(() => prepareBackup({ ...backup, ...invalid }));
  }
});

test("還原後保留原刪除日期，完整保留後續 30 天", () => {
  const [active, deleted] = renewTrash([item, trash], "2026-12-18");
  assert.deepEqual(active, item);
  assert.equal(deleted.deletedAtISO, trash.deletedAtISO);
  assert.equal(deleted.purgeAfterISO, "2027-01-17");
  assert.equal(shouldPurge(deleted, "2027-01-17"), false);
  assert.equal(shouldPurge(deleted, "2027-01-18"), true);
});

test("選擇略過時只略過損壞設定，讀取權限錯誤仍須中止", () => {
  const storage = { getItem: key => key.endsWith("Order") ? '["A"]' : "{" };
  assert.throws(() => readLegacyTags(storage));
  assert.deepEqual(readLegacyTags(storage, true), { tagColors: {}, tagOrder: ["A"] });
  assert.throws(() => readLegacyTags({ getItem() { throw Error("blocked"); } }, true));
});

test("編輯草稿保留短月的原始日期，單欄修改不覆寫另一欄", () => {
  const original = { ...item, payableFromISO: "2026-01-30", dueDateISO: "2026-01-31" };
  const draft = createDraft(original, "2026-02-01");
  assert.equal(draft.dueDateISO, "2026-02-28");
  const result = prepareItem({ ...draft, notes: " test " }, draft, original.id, original);
  assert.equal(result.datesChanged, false);
  assert.equal(result.item.notes, "test");
  assert.equal(result.item.dueDateISO, original.dueDateISO);
  const edited = prepareItem({ ...draft, payableFromISO: "2026-02-10" }, draft, original.id, original);
  assert.equal(edited.item.dueDateISO, original.dueDateISO);
  assert.equal(edited.datesChanged, true);
  assert.throws(() => prepareItem({ ...draft, amount: "-1" }, draft, original.id, original));
});

test("標籤合併保留目標顏色、去重與補齊顯示順序", () => {
  const tagged = { ...item, tags: ["A", "B", "C"] };
  const settings = { tagColors: { A: "#fff", B: "#000" }, tagOrder: ["B", "A"] };
  const next = changeTags([tagged], settings, { kind: "rename", tag: "A", to: "B" });
  assert.deepEqual(next.tagColors, { B: "#000" });
  assert.deepEqual(next.changes[0].tags, ["B", "C"]);
  assert.deepEqual(summarizeTags(next.changes, next.tagOrder).order, ["B", "C"]);
  assert.deepEqual(settings.tagOrder, ["B", "A"]);
});

test("黑白文字對比與特殊標籤名稱", () => {
  assert.equal(pickReadableTextColor("#ffff00"), "#000000");
  assert.equal(pickReadableTextColor("#000080ff"), "#ffffff");
  assert.equal(getTagColor({}, "constructor"), undefined);
});

import { normalizeSettings, validateSettings, defaultSettings } from "../src/utils/settings.ts";

test("本機偏好容錯，但備份不接受缺漏、越界或型別錯誤的設定", () => {
  for (const alertDays of [10, -2, 1.5, "3", undefined]) {
    assert.throws(() => validateSettings({ ...defaultSettings, alertDays }));
  }
  assert.equal(normalizeSettings({ version: 1, alertDays: 11 }).alertDays, 9);
  assert.equal(validateSettings({ ...defaultSettings, alertDays: -1 }).alertDays, -1);
});

import { getPaymentStatus } from "../src/utils/paymentStatus.ts";

test("已繳費僅關閉當期警示，不影響剩餘天數或下期警示", () => {
  const due = "2026-02-28";
  const paid = { paidForDueISO: due };
  assert.deepEqual(getPaymentStatus(paid, due, due, defaultSettings),
    { alert: false, statusText: "今天到期" });
  assert.equal(getPaymentStatus(paid, "2026-03-31", "2026-03-28", defaultSettings).alert, true);
  assert.deepEqual(getPaymentStatus({}, due, due, { alertDays: -1, statusWindowDays: -1 }),
    { alert: false, statusText: undefined });
});
