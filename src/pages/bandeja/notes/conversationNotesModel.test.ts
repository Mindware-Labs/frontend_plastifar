import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { EmailNoteResponse } from "../../../types/api";
import { formatNoteTime, mergeNotes, toThreadNotes, withNote } from "./conversationNotesModel.ts";

const note = (id: number, createdAt: string, parentId?: number | null): EmailNoteResponse => ({
  id,
  staffId: 7,
  authorName: "Ana",
  body: `nota ${id}`,
  createdAt,
  parentId,
});

describe("mergeNotes", () => {
  it("sin notas locales devuelve las del servidor tal cual", () => {
    const fetched = [note(1, "2026-11-07T10:00:00Z")];
    assert.equal(mergeNotes(fetched, null), fetched);
    assert.equal(mergeNotes(fetched, []), fetched);
  });

  it("agrega las locales que faltan y ordena por fecha", () => {
    const merged = mergeNotes(
      [note(2, "2026-11-07T11:00:00Z")],
      [note(2, "2026-11-07T11:00:00Z"), note(1, "2026-11-07T09:00:00Z")],
    );
    assert.deepEqual(merged.map((n) => n.id), [1, 2]);
  });
});

describe("withNote", () => {
  it("no repite una nota que ya está", () => {
    const list = [note(1, "2026-11-07T10:00:00Z")];
    assert.equal(withNote(list, note(1, "2026-11-07T10:00:00Z")), list);
    assert.deepEqual(withNote(list, note(2, "2026-11-07T11:00:00Z")).map((n) => n.id), [1, 2]);
  });
});

describe("toThreadNotes", () => {
  it("usa el colaborador como autor y la raíz sin padre", () => {
    const [item] = toThreadNotes([note(3, "2026-11-07T10:00:00Z")]);
    assert.equal(item.authorStaffId, 7);
    assert.equal(item.parentId, null);
  });
});

describe("formatNoteTime", () => {
  const now = new Date("2026-11-07T12:00:00Z");

  it("describe el tiempo relativo", () => {
    assert.equal(formatNoteTime("2026-11-07T11:59:30Z", now), "ahora");
    assert.equal(formatNoteTime("2026-11-07T11:45:00Z", now), "hace 15m");
    assert.equal(formatNoteTime("2026-11-07T09:00:00Z", now), "hace 3h");
    assert.equal(formatNoteTime("2026-11-06T10:00:00Z", now), "ayer");
    assert.equal(formatNoteTime("2026-11-03T12:00:00Z", now), "hace 4d");
  });

  it("una fecha futura cuenta como ahora", () => {
    assert.equal(formatNoteTime("2026-11-07T13:00:00Z", now), "ahora");
  });
});
