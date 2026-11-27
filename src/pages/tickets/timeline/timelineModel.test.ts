import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { TicketEventResponse, TicketMessageResponse } from "../../../types/api";
import {
  eventPresentation,
  filterTimeline,
  formatDayHeader,
  groupByDay,
  messagePresentation,
  numberChronologically,
  timelineCounts,
  type TimelineItem,
} from "./timelineModel.ts";

function msg(id: number, createdAt: string, direction = "Entrante", isOrigin = false): TimelineItem {
  return { kind: "message", createdAt, data: { id, createdAt, direction, isOrigin, attachments: [] } as unknown as TicketMessageResponse };
}

function evt(id: number, createdAt: string, eventType = "StatusChanged", details: string | null = null): TimelineItem {
  return { kind: "event", createdAt, data: { id, createdAt, eventType, details } as unknown as TicketEventResponse };
}

const timeline = [
  evt(1, "2026-11-02T15:00:00"),
  msg(2, "2026-11-01T09:00:00", "Entrante", true),
  msg(3, "2026-11-02T10:00:00", "Interna"),
];

describe("numeración y filtros", () => {
  it("numera por fecha sin importar el orden recibido", () => {
    const numbered = numberChronologically(timeline);
    assert.deepEqual(
      numbered.map((item) => [item.data.id, item.stepNumber]),
      [[2, 1], [3, 2], [1, 3]],
    );
  });

  it("filtra mensajes o eventos", () => {
    assert.equal(filterTimeline(timeline, "messages").length, 2);
    assert.equal(filterTimeline(timeline, "events").length, 1);
    assert.equal(filterTimeline(timeline, "all").length, 3);
  });

  it("cuenta mensajes, eventos y notas internas", () => {
    assert.deepEqual(timelineCounts(timeline), { messages: 2, events: 1, internalNotes: 1 });
  });
});

describe("agrupado por día", () => {
  const now = new Date(2026, 10, 2, 18, 0);

  it("agrupa registros consecutivos del mismo día", () => {
    const groups = groupByDay(numberChronologically(timeline), now);
    assert.deepEqual(
      groups.map((g) => g.items.length),
      [1, 2],
    );
    assert.match(groups[0].dayLabel, /^Ayer · /);
    assert.match(groups[1].dayLabel, /^Hoy · /);
  });

  it("rotula fechas inválidas y capitaliza el día", () => {
    assert.equal(formatDayHeader("no-es-fecha", now), "Fecha desconocida");
    const label = formatDayHeader("2026-10-20T10:00:00", now);
    assert.equal(label.charAt(0), label.charAt(0).toUpperCase());
  });
});

describe("presentación", () => {
  it("el incumplimiento de SLA manda aunque venga en el detalle", () => {
    const look = eventPresentation({ eventType: "StatusChanged", details: "Incumplimiento de SLA detectado" } as TicketEventResponse);
    assert.equal(look.badgeLabel, "Incumplimiento SLA");
    assert.equal(look.isStatusChange, true);
  });

  it("distingue reasignación y tipos desconocidos", () => {
    assert.equal(eventPresentation({ eventType: "Reassigned", details: null } as TicketEventResponse).badgeLabel, "Reasignación");
    const unknown = eventPresentation({ eventType: "Otro", details: null } as unknown as TicketEventResponse);
    assert.equal(unknown.badgeLabel, "Evento");
    assert.equal(unknown.iconStroke, 2.75);
  });

  it("reconoce formularios, notas y cancelaciones por el título", () => {
    const label = (eventType: string, details: string, newValue: string | null = null) =>
      eventPresentation({ eventType, details, newValue } as TicketEventResponse).badgeLabel;
    assert.equal(label("Updated", "Reclamación registrada\nLote: «L-1»"), "Reclamación");
    assert.equal(label("Updated", "HCA HCA-000001 cerrada"), "HCA");
    assert.equal(label("Created", "Nota interna registrada"), "Nota interna");
    assert.equal(label("Updated", "Motivo cambiado de 'A' a 'B'"), "Motivo");
    assert.equal(label("Closed", "Ticket cancelado: duplicado", "Cancelado"), "Cancelación");
  });

  it("el mensaje de origen toma el autor del contacto y la etiqueta del canal", () => {
    const look = messagePresentation(
      { direction: "Entrante", isOrigin: true, authorContactName: null, authorStaffName: null },
      { requesterName: "Ana", clientName: "Plásticos SA", channel: "Correo" },
      "Correo recibido",
    );
    assert.equal(look.author, "Ana");
    assert.equal(look.icon, "mail");
    assert.equal(look.badgeLabel, "Correo recibido");
  });

  it("la nota interna y la respuesta del equipo tienen su propia etiqueta", () => {
    const ticket = { requesterName: null, clientName: null, channel: "Manual" };
    assert.equal(messagePresentation({ direction: "Interna", isOrigin: false, authorContactName: null, authorStaffName: "Luis" }, ticket, "").badgeLabel, "Nota interna");
    assert.equal(messagePresentation({ direction: "Saliente", isOrigin: false, authorContactName: null, authorStaffName: null }, ticket, "").author, "Remitente");
  });
});
