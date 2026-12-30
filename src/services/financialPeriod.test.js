import test from "node:test";
import assert from "node:assert/strict";
import { formatPeriod, normalizeBook, periodFromYear } from "./financialPeriod.js";

test("normalizes legacy and current labels without changing the book ID", () => {
  for (const value of ["2026-2027", "2026-2027 · 26-27-002", "2026-2027-26-27-002", "2026-27.26-27-002", "2026 -27"]) {
    const book = normalizeBook({ financial_year: value, book_code: "26-27-002" });
    assert.equal(book.financial_year, "2026 -27");
    assert.equal(book.book_code, "26-27-002");
  }
  assert.equal(formatPeriod("2025-2026"), "2025 -26");
  assert.equal(periodFromYear(2099), "2099 -00");
  assert.equal(formatPeriod("2 Periods"), "2 Periods");
  assert.equal(formatPeriod("2025-2027"), "2025-2027");
});
