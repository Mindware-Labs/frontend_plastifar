import type { SaveParticipantRequest, SavePlanItemRequest, SaveSheetRequest } from "../../../api/quality";
import { today } from "../../../lib/quality.ts";
import type { ActionPlanItem, CorrectiveActionSheet, HcaParticipant } from "../../../types/quality";
import type { ProductLine } from "../../../types/settings";
import {
  defaultCreatorParticipant,
  emptyParticipant,
  emptyPlanRow,
  type HcaFormValues,
  type HcaParticipantRowValues,
  type HcaPlanRowValues,
} from "./hcaSchema.ts";

type CurrentUser = Parameters<typeof defaultCreatorParticipant>[0];

/** Datos del ticket anfitrión con que se prellena una HCA nueva. */
export interface HcaDefaults {
  clientId: number;
  ticketId: number | null;
  description?: string;
}

interface DefaultValuesInput {
  sheet: CorrectiveActionSheet | undefined;
  defaults: HcaDefaults | undefined;
  ticketProductLineId: number | null | undefined;
  user: CurrentUser;
}

export function buildDefaultValues({ sheet, defaults, ticketProductLineId, user }: DefaultValuesInput): HcaFormValues {
  const hasStaffResponsible = sheet?.responsibleStaffId != null;
  return {
    clientId: sheet ? String(sheet.clientId) : defaults?.clientId ? String(defaults.clientId) : "",
    productLineId: sheet ? String(sheet.productLineId) : ticketProductLineId ? String(ticketProductLineId) : "",
    productId: sheet?.productId ? String(sheet.productId) : "",
    plantId: sheet?.plantId ? String(sheet.plantId) : "",
    detectedAt: sheet ? sheet.detectedAt.slice(0, 10) : today(),
    dueDate: sheet?.dueDate ?? "",
    responsibleMode: hasStaffResponsible || !sheet?.responsibleManualName ? "sistema" : "manual",
    responsibleStaffId: hasStaffResponsible ? String(sheet?.responsibleStaffId) : "",
    responsibleManualName: sheet?.responsibleManualName ?? "",
    description: sheet?.description ?? defaults?.description ?? "",
    immediateAction: sheet?.immediateAction ?? "",
    causes:
      sheet && sheet.causes.length > 0 ? sheet.causes.map((cause) => ({ text: cause.description })) : [{ text: "" }, { text: "" }],
    planItems: [emptyPlanRow(), emptyPlanRow()],
    // En edición los participantes reales llegan después con el plan; mientras, una fila vacía.
    participants: sheet ? [emptyParticipant()] : [defaultCreatorParticipant(user)],
    comments: sheet?.comments ?? "",
  };
}

export function planRowsFromServer(items: ActionPlanItem[]): HcaPlanRowValues[] {
  return items.map((item) => ({
    serverId: item.id,
    description: item.description,
    responsibleMode: item.responsibleStaffId != null ? "sistema" : "manual",
    responsibleStaffId: item.responsibleStaffId != null ? String(item.responsibleStaffId) : "",
    responsibleManualName: item.responsibleManualName ?? "",
    dueDate: item.dueDate,
    evidenceNotes: item.evidenceNotes ?? "",
  }));
}

/** Nombre del responsable de cada acción guardada que se eligió del sistema, por id de acción. */
export function planStaffLabels(items: ActionPlanItem[]): Record<number, string> {
  return Object.fromEntries(
    items.filter((item) => item.responsibleStaffId != null).map((item) => [item.id, item.responsibleName]),
  );
}

export function participantRowsFromSheet(participants: HcaParticipant[], user: CurrentUser): HcaParticipantRowValues[] {
  if (participants.length === 0) return [defaultCreatorParticipant(user)];
  return participants.slice(0, 2).map((p) => ({
    serverId: p.id,
    kind: p.staffId ? "personal" : "manual",
    staffId: p.staffId ? String(p.staffId) : "",
    name: p.name,
  }));
}

interface SheetContext {
  sheet: CorrectiveActionSheet | undefined;
  defaults: HcaDefaults | undefined;
  ticketProductLineId: number | null | undefined;
  productLines: ProductLine[];
}

/** Cliente, línea y fecha de cierre efectivos: lo elegido o, si falta, lo heredado de la hoja, el ticket o el catálogo. */
export function resolveSheetRefs(values: HcaFormValues, ctx: SheetContext) {
  const clientId =
    values.clientId !== "" && values.clientId !== "0"
      ? values.clientId
      : ctx.sheet
        ? String(ctx.sheet.clientId)
        : ctx.defaults?.clientId
          ? String(ctx.defaults.clientId)
          : "";
  const fallbackLine = ctx.productLines.find((line) => line.isActive);
  const productLineId =
    values.productLineId !== ""
      ? values.productLineId
      : ctx.sheet
        ? String(ctx.sheet.productLineId)
        : ctx.ticketProductLineId
          ? String(ctx.ticketProductLineId)
          : fallbackLine
            ? String(fallbackLine.id)
            : "";
  const dueDate = values.dueDate !== "" ? values.dueDate : ctx.sheet?.dueDate || values.detectedAt;
  return { clientId, productLineId, dueDate };
}

export interface SheetProblem {
  action: string;
  title: string;
  detail: string;
}

/** Lo que el servidor rechazaría y conviene avisar antes de enviar. */
export function sheetRefsProblem(refs: ReturnType<typeof resolveSheetRefs>, detectedAt: string): SheetProblem | null {
  if (refs.clientId === "") {
    return {
      action: "hca-cliente",
      title: "Cliente requerido",
      detail: "El ticket debe tener cliente asociado para registrar la HCA.",
    };
  }
  if (refs.productLineId === "") {
    return {
      action: "hca-linea",
      title: "Línea de producto requerida",
      detail: "No hay línea de producto disponible para esta HCA.",
    };
  }
  if (refs.dueDate < detectedAt) {
    return {
      action: "hca-fechas",
      title: "Fechas inconsistentes",
      detail: "La fecha de cierre no puede ser anterior a la del hecho.",
    };
  }
  return null;
}

const orNull = (value: string) => (value.trim() === "" ? null : value.trim());

export function buildSheetRequest(
  values: HcaFormValues,
  refs: ReturnType<typeof resolveSheetRefs>,
  ticketId: number | null,
): SaveSheetRequest {
  return {
    clientId: Number(refs.clientId),
    productLineId: Number(refs.productLineId),
    productId: values.productId === "" ? null : Number(values.productId),
    plantId: values.plantId === "" ? null : Number(values.plantId),
    detectedAt: values.detectedAt,
    description: values.description.trim(),
    immediateAction: orNull(values.immediateAction),
    responsibleStaffId: values.responsibleMode === "sistema" ? Number(values.responsibleStaffId) : null,
    responsibleManualName: values.responsibleMode === "manual" ? values.responsibleManualName.trim() : null,
    dueDate: refs.dueDate,
    ticketId,
    comments: orNull(values.comments),
    causes: values.causes.map((cause) => cause.text.trim()).filter((text) => text !== ""),
  };
}

/** Acciones completas (descripción, responsable y fecha); las filas a medias o vacías no se guardan. */
export function completePlanRows(rows: HcaPlanRowValues[]): HcaPlanRowValues[] {
  return rows.filter((row) => {
    if (row.description.trim().length < 10 || row.dueDate === "") return false;
    if (row.responsibleMode === "sistema") return row.responsibleStaffId !== "";
    return row.responsibleManualName.trim().length >= 3;
  });
}

export function planItemPayload(row: HcaPlanRowValues): SavePlanItemRequest {
  return {
    description: row.description.trim(),
    responsibleStaffId: row.responsibleMode === "sistema" ? Number(row.responsibleStaffId) : null,
    responsibleManualName: row.responsibleMode === "manual" ? row.responsibleManualName.trim() : null,
    dueDate: row.dueDate,
    evidenceNotes: orNull(row.evidenceNotes),
  };
}

/** Participantes guardados que ya no están en el formulario. */
export function removedParticipantIds(original: HcaParticipant[], rows: HcaParticipantRowValues[]): number[] {
  const kept = new Set(rows.map((r) => r.serverId).filter((id): id is number => id !== undefined));
  return original.filter((p) => !kept.has(p.id)).map((p) => p.id);
}

/** Participantes nuevos con datos suficientes para darlos de alta. */
export function newParticipantPayloads(rows: HcaParticipantRowValues[]): SaveParticipantRequest[] {
  return rows
    .filter((row) => !row.serverId && (row.kind === "personal" ? row.staffId !== "" : row.name.trim().length >= 3))
    .map((row) => ({
      staffId: row.kind === "personal" ? Number(row.staffId) : null,
      name: row.kind === "manual" ? row.name.trim() : null,
    }));
}

/** «HCA-0012» a partir del número guardado, se haya guardado con prefijo o sin él. */
export function hcaSheetCode(rawNumber: string | null | undefined): string {
  const raw = rawNumber || "";
  const clean = raw.replace(/^HCA\s*[-–—]?\s*/i, "");
  return clean ? `HCA-${clean}` : raw;
}
