import test from "node:test";
import assert from "node:assert/strict";
import { addDaysISO_UTC8, diffDays, isISODate } from "../src/utils/dates.ts";
import { computeNextDates } from "../src/utils/recurrence.ts";
import { toMonthlyAmount, toYearlyAmount } from "../src/utils/money.ts";
import { shouldPurge, validateBackupPayload } from "../src/state/useItems.ts";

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
