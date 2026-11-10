import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Contact } from "../../../types/clients";
import type { SlaPolicy } from "../../../types/settings";
import type { TaskFormValues } from "../taskSchema";
import {
  buildTaskCreateForm,
  buildTaskUpdateRequest,
  initialInheritedIds,
  isDueDateApiError,
  localIsoDate,
  placeholderContact,
  suggestedContact,
  taskFormDefaults,
  taskFormMissing,
  taskSlaPolicyChoice,
} from "./taskFormModel.ts";

const values: TaskFormValues = {
  title: "  Llamar al cliente ",
  instructions: " Confirmar entrega ",
  departmentId: "4",
  assignedStaffId: "",
  slaPolicyId: "2",
  status: "Pendiente",
  clientId: "",
  contactId: "9",
  dueDate: "2026-11-20",
  dueTime: "",
};

function contact(id: number, isPrimary = false): Contact {
  return { id, clientId: 1, firstName: "A", lastName: "B", email: null, phone: null, position: null, isPrimary, isActive: true };
}

function policy(id: number, priority: string, isDefault = false): SlaPolicy {
  return { id, priority, isDefault } as SlaPolicy;
}

describe("valores iniciales", () => {
  it("sin tarea toma el asunto y texto del correo", () => {
    const defaults = taskFormDefaults(undefined, { title: "Asunto", instructions: "Cuerpo" } as never);
    assert.equal(defaults.title, "Asunto");
    assert.equal(defaults.instructions, "Cuerpo");
    assert.equal(defaults.status, "Pendiente");
    assert.equal(defaults.departmentId, "");
  });

  it("en edición conserva «En progreso» y separa fecha de hora", () => {
    const defaults = taskFormDefaults(
      { title: "T", instructions: "I", departmentId: 3, status: "EnProgreso", dueDate: "2026-11-20T00:00:00Z" } as never,
      undefined,
    );
    assert.equal(defaults.status, "EnProgreso");
    assert.equal(defaults.departmentId, "3");
    assert.deepEqual([defaults.dueDate, defaults.dueTime], ["2026-11-20", ""]);
  });

  it("hereda solo los adjuntos del correo disponibles y seguros", () => {
    const ids = initialInheritedIds({
      attachments: [
        { id: 1, available: true, dangerous: false },
        { id: 2, available: false, dangerous: false },
        { id: 3, available: true, dangerous: true },
      ],
    } as never);
    assert.deepEqual(ids, [1]);
  });
});

describe("solicitudes", () => {
  it("al editar recorta textos y no envía contacto sin cliente", () => {
    const request = buildTaskUpdateRequest(values);
    assert.equal(request.title, "Llamar al cliente");
    assert.equal(request.clientId, null);
    assert.equal(request.contactId, null);
    assert.equal(request.assignedStaffId, null);
    assert.equal(request.dueDate, "2026-11-20T00:00:00Z");
  });

  it("al crear arma el formulario con correo, adjuntos heredados y archivos", () => {
    const form = buildTaskCreateForm(
      { ...values, clientId: "5", assignedStaffId: "7" },
      { prefill: { emailId: 33 }, inheritedAttachmentIds: [1, 2], files: [] },
    );
    assert.equal(form.get("Title"), "Llamar al cliente");
    assert.equal(form.get("ClientId"), "5");
    assert.equal(form.get("ContactId"), "9");
    assert.equal(form.get("AssignedStaffId"), "7");
    assert.equal(form.get("EmailId"), "33");
    assert.deepEqual(form.getAll("EmailAttachmentIds"), ["1", "2"]);
  });

  it("sin correo de origen no envía datos del correo", () => {
    const form = buildTaskCreateForm(values, { inheritedAttachmentIds: [1], files: [] });
    assert.equal(form.get("EmailId"), null);
    assert.equal(form.get("ContactId"), null);
  });
});

describe("contactos", () => {
  it("propone el principal o, si hay uno solo, ese", () => {
    assert.equal(suggestedContact([contact(1), contact(2, true)])?.id, 2);
    assert.equal(suggestedContact([contact(5)])?.id, 5);
    assert.equal(suggestedContact([contact(1), contact(2)]), undefined);
  });

  it("en edición muestra el contacto guardado mientras carga la lista", () => {
    assert.equal(placeholderContact({ contactId: 4, contactName: "Ana", clientId: 2 } as never)?.firstName, "Ana");
    assert.equal(placeholderContact({ contactId: null, contactName: null } as never), null);
  });
});

describe("taskSlaPolicyChoice", () => {
  const sorted = [policy(1, "Alta", true), policy(2, "Normal"), policy(3, "Normal", true)];

  it("respeta la política que ya tenía la tarea si sigue activa", () => {
    assert.equal(taskSlaPolicyChoice(sorted, { slaPolicyId: 2, priority: "Alta" } as never), "2");
  });

  it("si no, la de su prioridad, primero la predeterminada", () => {
    assert.equal(taskSlaPolicyChoice(sorted, { slaPolicyId: 99, priority: "Normal" } as never), "3");
  });

  it("sin tarea deja la predeterminada general", () => {
    assert.equal(taskSlaPolicyChoice(sorted, undefined), null);
  });
});

describe("validación", () => {
  it("la fecha pasada solo bloquea al crear", () => {
    const base = { title: "T", instructions: "I", departmentId: "1", slaPolicyId: "1", dueDateIsPast: true, assignmentProblem: null };
    assert.deepEqual(taskFormMissing({ ...base, isEdit: false }).map((item) => item.id), ["dueDate"]);
    assert.equal(taskFormMissing({ ...base, isEdit: true }).length, 0);
  });

  it("lista lo que falta en el orden del formulario", () => {
    const missing = taskFormMissing({
      title: " ",
      instructions: "",
      departmentId: "",
      slaPolicyId: "",
      isEdit: true,
      dueDateIsPast: false,
      assignmentProblem: null,
    });
    assert.deepEqual(missing.map((item) => item.id), ["title", "instructions", "departmentId", "task-form-sla"]);
  });

  it("reconoce los errores de la API sobre la fecha límite", () => {
    assert.equal(isDueDateApiError("La fecha límite no es válida"), true);
    assert.equal(isDueDateApiError("Sin permiso"), false);
  });

  it("da la fecha local en formato ISO", () => {
    assert.equal(localIsoDate(new Date(2026, 0, 5)), "2026-01-05");
  });
});
