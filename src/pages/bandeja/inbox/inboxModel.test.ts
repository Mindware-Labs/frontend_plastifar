import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  BULK,
  bulkClosesOpen,
  conversationCount,
  deleteConfirmText,
  emptyTrashConfirmText,
  emptyTrashReceiptDetail,
  pageCheckState,
  pruneStarOverrides,
  toggleCheckedIds,
} from "./inboxModel.ts";

describe("textos de conversaciones", () => {
  it("concuerda en singular y plural", () => {
    assert.equal(conversationCount(1, "archivada", "archivadas"), "1 conversación archivada");
    assert.equal(conversationCount(3, "archivada", "archivadas"), "3 conversaciones archivadas");
    assert.equal(BULK.trash.done(2), "2 conversaciones movidas a la papelera");
  });

  it("explica qué se borra y que no se puede deshacer", () => {
    assert.match(deleteConfirmText(1), /^Se borrará la conversación seleccionada con sus adjuntos\./);
    assert.match(deleteConfirmText(4), /^Se borrarán las 4 conversaciones seleccionadas/);
    assert.match(emptyTrashConfirmText(1), /única conversación que hay en la papelera/);
    assert.match(emptyTrashConfirmText(7), /Esto no se puede deshacer\.$/);
  });

  it("al vaciar la papelera cuenta las que se conservan por tener ticket", () => {
    assert.equal(emptyTrashReceiptDetail({ deleted: 5, kept: 2 }), "5 eliminadas · 2 con ticket se conservan");
    assert.equal(emptyTrashReceiptDetail({ deleted: 1, kept: 0 }), "1 conversación eliminada");
  });
});

describe("bulkClosesOpen", () => {
  it("cierra la conversación abierta cuando sale de la carpeta", () => {
    assert.equal(bulkClosesOpen("archive", "inbox"), true);
    assert.equal(bulkClosesOpen("read", "inbox"), false);
  });

  it("quitar la estrella solo la saca de Destacados", () => {
    assert.equal(bulkClosesOpen("unstar", "starred"), true);
    assert.equal(bulkClosesOpen("unstar", "inbox"), false);
  });
});

describe("selección", () => {
  const ids = [10, 11, 12, 13, 14];

  it("marca y desmarca una fila suelta", () => {
    assert.deepEqual([...toggleCheckedIds(new Set(), ids, 12, null, false)], [12]);
    assert.deepEqual([...toggleCheckedIds(new Set([12]), ids, 12, 12, false)], []);
  });

  it("con Shift marca el rango desde la última fila tocada", () => {
    const next = toggleCheckedIds(new Set([11]), ids, 14, 11, true);
    assert.deepEqual([...next].sort(), [11, 12, 13, 14]);
  });

  it("con Shift desmarca el rango si la fila ya estaba marcada", () => {
    const next = toggleCheckedIds(new Set([10, 11, 12, 13]), ids, 12, 10, true);
    assert.deepEqual([...next], [13]);
  });

  it("sin ancla visible, Shift se comporta como un clic normal", () => {
    assert.deepEqual([...toggleCheckedIds(new Set(), ids, 13, 99, true)], [13]);
  });

  it("resume la página como nada, todo o mezcla", () => {
    assert.equal(pageCheckState(ids, new Set()), false);
    assert.equal(pageCheckState(ids, new Set(ids)), true);
    assert.equal(pageCheckState(ids, new Set([10])), "mixed");
  });
});

describe("pruneStarOverrides", () => {
  it("quita las estrellas que el servidor ya confirma", () => {
    const next = pruneStarOverrides({ 1: true, 2: false }, [
      { id: 1, starred: true },
      { id: 2, starred: true },
    ]);
    assert.deepEqual(next, { 2: false });
  });

  it("devuelve el mismo objeto si no hay nada que quitar", () => {
    const current = { 1: true };
    assert.equal(pruneStarOverrides(current, [{ id: 1, starred: false }]), current);
    const empty = {};
    assert.equal(pruneStarOverrides(empty, [{ id: 1, starred: true }]), empty);
  });
});
