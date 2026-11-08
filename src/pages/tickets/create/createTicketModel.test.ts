import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SlaPolicy } from "../../../types/settings";
import type { TicketContactOption } from "../../../types/api";
import {
  buildCreateTicketRequest,
  contactOptionLabel,
  contactToSelect,
  createTicketDefaults,
  createTicketMissing,
  createTicketSchema,
  reflowPlainText,
  toContactOption,
  topicSlaPolicyId,
} from "./createTicketModel.ts";

function option(id: number, isPrimary = false, email: string | null = null): TicketContactOption {
  return { id, fullName: `Contacto ${id}`, email, phone: null, position: null, isPrimary };
}

function policy(id: number, priority: string, isDefault = false): SlaPolicy {
  return { id, priority, isDefault } as SlaPolicy;
}

describe("reflowPlainText", () => {
  it("une líneas cortadas y conserva los párrafos", () => {
    assert.equal(reflowPlainText("Hola,\r\nles escribo\r\n por un pedido.\n\n\nGracias"), "Hola, les escribo por un pedido.\n\nGracias");
  });
});

describe("valores y validación", () => {
  it("parte del asunto y responsable del correo", () => {
    const defaults = createTicketDefaults({ initialSubject: "Pedido", initialAssignedStaffId: 7, initialMessage: "Texto" });
    assert.equal(defaults.subject, "Pedido");
    assert.equal(defaults.assignedStaffId, "7");
    assert.equal(defaults.initialMessage, "Texto");
    assert.equal(createTicketDefaults({ initialMessage: "" }).assignedStaffId, "");
  });

  it("exige asunto de al menos 3 caracteres y política SLA", () => {
    assert.deepEqual(createTicketMissing("ab", "").map((item) => item.id), ["ticket-subject", "create-ticket-sla"]);
    assert.equal(createTicketMissing("Pedido", "4").length, 0);
    assert.equal(createTicketSchema.safeParse({ subject: "  ab ", slaPolicyId: "1" }).success, false);
  });
});

describe("buildCreateTicketRequest", () => {
  it("convierte ids vacíos en null y recorta textos", () => {
    const request = buildCreateTicketRequest(
      {
        subject: "  Pedido roto ",
        slaPolicyId: "3",
        clientId: "",
        contactId: "",
        topicId: "2",
        departmentId: "",
        assignedStaffId: "",
        initialMessage: "   ",
      },
      { productIds: [], emailId: undefined },
    );
    assert.deepEqual(request, {
      clientId: null,
      contactId: null,
      topicId: 2,
      productIds: null,
      subject: "Pedido roto",
      slaPolicyId: 3,
      departmentId: null,
      assignedStaffId: null,
      initialMessage: null,
      emailId: null,
    });
  });

  it("incluye productos y correo de origen", () => {
    const request = buildCreateTicketRequest({ subject: "Pedido", slaPolicyId: "1" }, { productIds: [5, 6], emailId: 40 });
    assert.deepEqual(request.productIds, [5, 6]);
    assert.equal(request.emailId, 40);
  });
});

describe("contactos", () => {
  it("adapta el contacto del cliente a opción del ticket", () => {
    const converted = toContactOption({
      id: 3,
      clientId: 1,
      firstName: "Ana",
      lastName: "",
      email: "ana@x.com",
      phone: null,
      position: null,
      isPrimary: true,
      isActive: true,
    });
    assert.equal(converted.fullName, "Ana");
    assert.equal(contactOptionLabel(converted), "Ana (Principal) · ana@x.com");
  });

  it("propone el principal, o el primero, cuando el elegido no es del cliente", () => {
    assert.equal(contactToSelect([option(1), option(2, true)], "9"), "2");
    assert.equal(contactToSelect([option(1), option(2)], ""), "1");
    assert.equal(contactToSelect([option(1), option(2)], "2"), null);
    assert.equal(contactToSelect([], ""), null);
  });
});

describe("topicSlaPolicyId", () => {
  const policies = [policy(1, "Alta", true), policy(2, "Normal", true)];

  it("usa la política del motivo si sigue activa", () => {
    assert.equal(topicSlaPolicyId({ slaPolicyId: 2, defaultPriority: "Alta" }, policies), "2");
  });

  it("si no, la predeterminada de la prioridad del motivo", () => {
    assert.equal(topicSlaPolicyId({ slaPolicyId: 99, defaultPriority: "Alta" }, policies), "1");
    assert.equal(topicSlaPolicyId({ slaPolicyId: null, defaultPriority: "Baja" }, policies), null);
  });
});
