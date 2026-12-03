import { toNumber } from "../../../lib/numbers.ts";
import type { TicketProductResponse } from "../../../types/api";
import type { DiscrepancyLine, LoadDiscrepancy, SaveDiscrepancyRequest } from "../../../types/discrepancies";
import { composeNote } from "./discrepancyNote.ts";
import { emptyLine, type DiscrepancyFormValues, type DiscrepancyLineValues } from "./discrepancySchema.ts";
import { toSecurityCheckPayload, type SecurityChecks } from "./securityChecklist.ts";

/** Líneas prellenadas al migrar desde otro formulario del ticket. */
export interface DiscrepancyInitialLine {
  productId: string;
  invoiceRef?: string;
  clientId?: string;
  surplusQuantity?: string;
  shortageQuantity?: string;
}

/** Valores que heredan las líneas nuevas: cliente del ticket y # Reclamo del caso. */
export interface LineDefaults {
  clientId: string;
  claimRef: string;
}

/** Con id de personal la persona salió del buscador; con solo nombre, se escribió a mano. */
const staffMode = (staffId: number | null, name: string | null) => (staffId || !name ? "sistema" : "manual") as "sistema" | "manual";

function lineFromExisting(line: DiscrepancyLine, defaults: LineDefaults): DiscrepancyLineValues {
  const isSurplus = line.surplusQuantity > 0;
  const qty = isSurplus ? String(line.surplusQuantity) : line.shortageQuantity > 0 ? String(line.shortageQuantity) : "";
  return {
    serverId: line.id,
    productId: String(line.productId),
    invoiceRef: line.invoiceRef,
    claimRef: line.claimRef || defaults.claimRef || "",
    clientId: line.clientId ? String(line.clientId) : defaults.clientId,
    discrepancyType: isSurplus ? "sobrante" : "faltante",
    quantity: qty,
    qualifies: line.qualifiesForCreditNote === null ? "" : line.qualifiesForCreditNote ? "si" : "no",
    creditNoteNumber: line.creditNoteNumber ?? "",
    dispatcherMode: staffMode(line.dispatcherStaffId, line.dispatcherName),
    dispatcherStaffId: line.dispatcherStaffId ? String(line.dispatcherStaffId) : "",
    dispatcherName: line.dispatcherName,
    supervisorMode: staffMode(line.supervisorStaffId, line.supervisorName),
    supervisorStaffId: line.supervisorStaffId ? String(line.supervisorStaffId) : "",
    supervisorName: line.supervisorName ?? "",
  };
}

function lineFromInitial(line: DiscrepancyInitialLine, defaults: LineDefaults): DiscrepancyLineValues {
  const isSurplus = Number(line.surplusQuantity) > 0;
  const qty = isSurplus
    ? String(line.surplusQuantity)
    : Number(line.shortageQuantity) > 0
      ? String(line.shortageQuantity)
      : "";
  return {
    ...emptyLine(defaults.clientId, defaults.claimRef),
    productId: line.productId,
    invoiceRef: line.invoiceRef ?? "",
    clientId: line.clientId ?? defaults.clientId,
    discrepancyType: isSurplus ? "sobrante" : "faltante",
    quantity: qty,
  };
}

interface DefaultLinesInput {
  discrepancy: LoadDiscrepancy | undefined;
  initialLines: DiscrepancyInitialLine[] | undefined;
  ticketProducts: TicketProductResponse[] | undefined;
  defaults: LineDefaults;
}

/** Prioridad: líneas guardadas, luego las migradas, luego una por producto del ticket (solo en alta), y si no, una vacía. */
export function buildDefaultLines({ discrepancy, initialLines, ticketProducts, defaults }: DefaultLinesInput): DiscrepancyLineValues[] {
  if (discrepancy && discrepancy.lines.length > 0) return discrepancy.lines.map((l) => lineFromExisting(l, defaults));
  if (initialLines && initialLines.length > 0) return initialLines.map((l) => lineFromInitial(l, defaults));
  if (!discrepancy && ticketProducts && ticketProducts.length > 0) {
    return ticketProducts.map((p) => ({ ...emptyLine(defaults.clientId, defaults.claimRef), productId: String(p.productId) }));
  }
  return [emptyLine(defaults.clientId, defaults.claimRef)];
}

const blank = (value: string) => (value.trim() === "" ? null : value.trim());

/** Cuerpo de alta o edición: la fecha viaja en la nota y cada línea lleva solo la cantidad de su tipo. */
export function buildSaveRequest(
  values: DiscrepancyFormValues,
  checks: SecurityChecks,
  discrepancyDate: string,
): SaveDiscrepancyRequest {
  return {
    note: blank(composeNote(discrepancyDate, values.note)),
    lines: values.lines.map((line) => ({
      // El servidor empareja por id: sin él, editar una línea la borraría y crearía otra.
      id: line.serverId ?? null,
      productId: Number(line.productId),
      invoiceRef: line.invoiceRef.trim(),
      claimRef: blank(line.claimRef),
      clientId: line.clientId === "" ? null : Number(line.clientId),
      surplusQuantity: line.discrepancyType === "sobrante" ? toNumber(line.quantity) : 0,
      shortageQuantity: line.discrepancyType === "faltante" ? toNumber(line.quantity) : 0,
      qualifiesForCreditNote: line.qualifies === "" ? null : line.qualifies === "si",
      creditNoteNumber: blank(line.creditNoteNumber),
      dispatcherName: line.dispatcherName.trim(),
      dispatcherStaffId:
        line.dispatcherMode === "sistema" && line.dispatcherStaffId ? Number(line.dispatcherStaffId) : null,
      supervisorName: blank(line.supervisorName),
      supervisorStaffId:
        line.supervisorMode === "sistema" && line.supervisorStaffId ? Number(line.supervisorStaffId) : null,
    })),
    checks: toSecurityCheckPayload(checks),
  };
}
