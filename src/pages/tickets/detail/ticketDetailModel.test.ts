import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { TicketMessageResponse } from "../../../types/api";
import { validateAttachments } from "./ticketAttachments.ts";
import {
  buildTicketTimeline,
  getTicketRecipientEmail,
  getTicketStatusFlags,
  isTicketDetailTab,
  splitTicketMessages,
  ticketStatusDotClass,
  toInternalNoteThreadItems,
} from "./ticketDetailModel.ts";

const MB = 1024 * 1024;

function message(partial: Partial<TicketMessageResponse> & { id: number; createdAt: string }): TicketMessageResponse {
  return { direction: "Entrante", isOrigin: false, attachments: [], ...partial } as TicketMessageResponse;
}

describe("splitTicketMessages", () => {
  const messages = [
    message({ id: 3, createdAt: "2026-11-03T10:00:00Z", direction: "Interna" }),
    message({ id: 1, createdAt: "2026-11-01T10:00:00Z" }),
    message({ id: 2, createdAt: "2026-11-02T10:00:00Z", direction: "Saliente", isOrigin: true }),
  ];

  it("ordena por fecha y separa notas internas del hilo con el cliente", () => {
    const { clientThread, internalNotes } = splitTicketMessages(messages);
    assert.deepEqual(clientThread.map((m) => m.id), [1, 2]);
    assert.deepEqual(internalNotes.map((m) => m.id), [3]);
  });

  it("el mensaje de origen es el marcado, o el más antiguo si no hay marca", () => {
    assert.equal(splitTicketMessages(messages).originMessage?.id, 2);
    assert.equal(splitTicketMessages(messages.map((m) => ({ ...m, isOrigin: false }))).originMessage?.id, 1);
    assert.equal(splitTicketMessages([]).originMessage, undefined);
  });
});

describe("buildTicketTimeline", () => {
  it("intercala mensajes y eventos por fecha", () => {
    const timeline = buildTicketTimeline({
      messages: [message({ id: 1, createdAt: "2026-11-02T00:00:00Z" })],
      events: [{ id: 9, createdAt: "2026-11-01T00:00:00Z" }] as never,
    });
    assert.deepEqual(timeline.map((t) => t.kind), ["event", "message"]);
  });
});

describe("toInternalNoteThreadItems", () => {
  it("usa valores por defecto y, sin texto plano, el HTML sin etiquetas", () => {
    const [item] = toInternalNoteThreadItems([
      message({ id: 5, createdAt: "2026-11-01T00:00:00Z", bodyText: "", bodyHtml: "<p>Hola</p>" }),
    ]);
    assert.deepEqual(item, {
      id: 5,
      parentId: null,
      authorStaffId: 0,
      authorName: "Equipo",
      body: "Hola",
      createdAt: "2026-11-01T00:00:00Z",
    });
  });
});

describe("getTicketStatusFlags", () => {
  it("normaliza mayúsculas y espacios", () => {
    assert.deepEqual(getTicketStatusFlags(" Solucionada "), {
      isSolucionado: true,
      isCancelado: false,
      isCerrado: false,
      isClosed: false,
    });
    assert.equal(getTicketStatusFlags("CERRADO").isClosed, true);
    assert.equal(getTicketStatusFlags("Cancelado").isClosed, true);
  });
});

describe("getTicketRecipientEmail", () => {
  it("prefiere el contacto y cae al solicitante", () => {
    assert.equal(getTicketRecipientEmail({ contactEmail: " a@b.do ", requesterEmail: "c@d.do" }), "a@b.do");
    assert.equal(getTicketRecipientEmail({ contactEmail: "  ", requesterEmail: "c@d.do" }), "c@d.do");
    assert.equal(getTicketRecipientEmail({ contactEmail: null, requesterEmail: null }), null);
    assert.equal(getTicketRecipientEmail(null), null);
  });
});

describe("ticketStatusDotClass", () => {
  it("pinta pausado en ámbar y abierto en azul", () => {
    assert.equal(ticketStatusDotClass({ status: "Abierto", pausedAt: "2026-11-01" }), "bg-amber-500");
    assert.equal(ticketStatusDotClass({ status: "Abierto", pausedAt: null }), "bg-blue-500");
    assert.equal(ticketStatusDotClass({ status: "Solucionado", pausedAt: null }), "bg-emerald-500");
  });
});

describe("isTicketDetailTab", () => {
  it("acepta solo pestañas conocidas", () => {
    assert.equal(isTicketDetailTab("notas"), true);
    assert.equal(isTicketDetailTab("otra"), false);
    assert.equal(isTicketDetailTab(null), false);
  });
});

describe("validateAttachments", () => {
  it("rechaza un archivo de más de 10 MB", () => {
    assert.match(validateAttachments([{ name: "a.pdf", size: 11 * MB }], []) ?? "", /a\.pdf/);
  });

  it("rechaza si el total acumulado supera 25 MB", () => {
    const existing = [{ name: "x", size: 9 * MB }, { name: "y", size: 9 * MB }];
    assert.ok(validateAttachments([{ name: "z", size: 8 * MB }], existing));
  });

  it("acepta un lote dentro de los límites", () => {
    assert.equal(validateAttachments([{ name: "z", size: 5 * MB }], [{ name: "x", size: 10 * MB }]), null);
  });
});
