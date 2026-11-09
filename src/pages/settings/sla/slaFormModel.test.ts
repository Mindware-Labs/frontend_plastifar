import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { skippedPhrase, slaFormMissingItems, slaFormSchema } from "./slaFormModel.ts";

const base = {
  name: "Alta",
  type: "Ticket",
  priority: "Alta",
  resolutionQty: "8",
  resolutionUnit: "horas",
  businessHoursOnly: true,
  workdayStart: "08:00",
  workdayEnd: "17:00",
  workDays: ["L", "M"],
  isDefault: false,
  isActive: true,
} as const;

describe("slaFormSchema", () => {
  it("acepta una política válida", () => {
    assert.equal(slaFormSchema.safeParse(base).success, true);
  });

  it("rechaza cierre anterior a la apertura solo en horario laboral", () => {
    const bad = { ...base, workdayEnd: "07:00" };
    assert.equal(slaFormSchema.safeParse(bad).success, false);
    assert.equal(slaFormSchema.safeParse({ ...bad, businessHoursOnly: false }).success, true);
  });

  it("rechaza plazos no enteros o en cero", () => {
    assert.equal(slaFormSchema.safeParse({ ...base, resolutionQty: "0" }).success, false);
    assert.equal(slaFormSchema.safeParse({ ...base, resolutionQty: "1.5" }).success, false);
  });
});

describe("slaFormMissingItems", () => {
  it("lista lo que falta", () => {
    const ids = slaFormMissingItems({
      policyName: "",
      selectedPriority: "Normal",
      resolutionQty: "",
      businessHoursOnly: true,
      workdayStart: "08:00",
      workdayEnd: "17:00",
      workDays: [],
    }).map((item) => item.id);
    assert.deepEqual(ids, ["name", "resolutionQty", "workdayStart"]);
  });
});

describe("skippedPhrase", () => {
  it("une días y feriados en singular y plural", () => {
    const leg = { at: new Date(0), skippedNonWorkdays: 1, skippedHolidays: 2, impossible: false };
    assert.equal(skippedPhrase(leg), "1 día no laborable y 2 feriados");
  });
});
