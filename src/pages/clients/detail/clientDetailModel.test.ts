import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Contact } from "../../../types/clients";
import {
  clientDetailSections,
  clientHistoryReturnSnapshot,
  contactStatusFilter,
  contactToggleLabel,
  findPrimaryContact,
  isContactToggleLocked,
  isTicketChipKey,
  ticketChipItems,
  ticketDisplayCode,
  ticketStatusFilter,
  toggleContactRequest,
} from "./clientDetailModel.ts";

function contact(partial: Partial<Contact> & { id: number }): Contact {
  return {
    clientId: 1,
    firstName: "Ana",
    lastName: "Pérez",
    email: null,
    phone: null,
    position: null,
    isPrimary: false,
    isActive: true,
    ...partial,
  };
}

describe("filtros", () => {
  it("traduce los chips al filtro de estado de la API", () => {
    assert.equal(contactStatusFilter("todos"), undefined);
    assert.equal(contactStatusFilter("inactivos"), "inactivos");
    assert.equal(ticketStatusFilter("todos"), undefined);
    assert.equal(ticketStatusFilter("abiertos"), "abiertos");
  });

  it("solo acepta chips de tickets conocidos al restaurar el listado", () => {
    assert.equal(isTicketChipKey("cerrados"), true);
    assert.equal(isTicketChipKey("vencidos"), false);
    assert.equal(isTicketChipKey(undefined), false);
  });

  it("calcula los cerrados como total menos abiertos", () => {
    assert.deepEqual(
      ticketChipItems(12, 5).map((item) => item.count),
      [12, 5, 7],
    );
    assert.deepEqual(
      ticketChipItems(null, undefined).map((item) => item.count),
      [0, 0, 0],
    );
  });
});

describe("clientDetailSections", () => {
  it("muestra los totales en las pestañas y omite el de tickets mientras no se conoce", () => {
    const sections = clientDetailSections("7", 3, null);
    assert.deepEqual(
      sections.map((s) => s.label),
      ["Datos", "Actividad", "Contactos (3)", "Historial de tickets"],
    );
    assert.equal(sections[3].to, "/clientes/7/historial");
    assert.equal(clientDetailSections("7", 3, 9)[3].label, "Historial de tickets (9)");
  });
});

describe("contactos", () => {
  it("prefiere el principal de la página visible al de la vista previa", () => {
    const visible = contact({ id: 1, isPrimary: true });
    const preview = contact({ id: 2, isPrimary: true });
    assert.equal(findPrimaryContact([visible], [preview]), visible);
    assert.equal(findPrimaryContact([contact({ id: 3 })], [preview]), preview);
    assert.equal(findPrimaryContact([], []), null);
  });

  it("bloquea desactivar al principal activo", () => {
    const primary = contact({ id: 1, isPrimary: true });
    assert.equal(isContactToggleLocked(primary), true);
    assert.match(contactToggleLabel(primary), /marca otro como principal/);
    assert.equal(contactToggleLabel(contact({ id: 2 })), "Desactivar a Ana");
    assert.equal(contactToggleLabel(contact({ id: 3, isActive: false })), "Reactivar a Ana");
  });

  it("invierte solo el estado al activar o desactivar", () => {
    const request = toggleContactRequest(contact({ id: 1, email: "ana@x.com", isActive: true }));
    assert.equal(request.isActive, false);
    assert.equal(request.email, "ana@x.com");
    assert.equal(request.isPrimary, false);
  });
});

describe("historial de tickets", () => {
  it("usa el código PLT cuando el ticket no tiene número", () => {
    assert.equal(ticketDisplayCode({ id: 42, number: "" }), "PLT-000042");
    assert.equal(ticketDisplayCode({ id: 42, number: "TCK-9" }), "TCK-9");
  });

  it("arma el regreso al historial con el ticket elegido", () => {
    const snapshot = clientHistoryReturnSnapshot({
      clientId: 7,
      clientName: "Plásticos SA",
      ticket: { id: 42, number: "", subject: "Bolsas rotas" },
      scrollY: 120,
      listState: { page: 2 },
    });
    assert.deepEqual(snapshot, {
      listPath: "/clientes/7/historial",
      scrollY: 120,
      bannerTitle: "Historial de Plásticos SA",
      bannerDetail: "PLT-000042 · Bolsas rotas",
      listState: { page: 2 },
    });
  });

  it("sin ticket ni nombre cae en textos genéricos", () => {
    const snapshot = clientHistoryReturnSnapshot({
      clientId: 7,
      clientName: undefined,
      ticket: undefined,
      scrollY: 0,
      listState: {},
    });
    assert.equal(snapshot.bannerTitle, "Historial de cliente");
    assert.equal(snapshot.bannerDetail, undefined);
  });
});
