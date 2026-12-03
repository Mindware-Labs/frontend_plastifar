import assert from "node:assert/strict";
import { test } from "node:test";
import { maxToFor, minFromFor } from "./useDateRange.ts";

test("el tope de 12 meses se queda en el último día del mes, como DateOnly.AddMonths", () => {
  assert.equal(maxToFor("2024-02-29"), "2025-02-28");
  assert.equal(minFromFor("2024-02-29"), "2023-02-28");
});

test("un día que existe en el mes de llegada no se mueve", () => {
  assert.equal(maxToFor("2026-01-31"), "2027-01-31");
  assert.equal(minFromFor("2026-03-15"), "2025-03-15");
  assert.equal(maxToFor("2025-12-31"), "2026-12-31");
});
