import type { TicketListItemResponse, TicketProductResponse } from "../../../types/api";

export type SlaScenario = "vencido" | "vence-pronto" | "vence-hoy" | "holgado" | "pausado" | "sin-sla";
export type ActivityScenario = "minutos" | "ayer" | "semanas" | "anio-pasado";

/** Lo que el editor deja tocar; las fechas salen de los escenarios para que el SLA siempre se calcule contra ahora. */
export interface CardDraft {
  number: string;
  subject: string;
  clientName: string;
  clientCode: string;
  department: string;
  topic: string;
  productName: string;
  productCode: string;
  extraProducts: number;
  priority: string;
  status: string;
  sla: SlaScenario;
  assignee: string;
  activity: ActivityScenario;
  readOnly: boolean;
}

export interface LabCase {
  id: string;
  label: string;
  note: string;
  draft: CardDraft;
}

export const PRIORITY_OPTIONS = ["Emergencia", "Alta", "Normal", "Baja"];

export const STATUS_OPTIONS = [
  "Abierto",
  "En espera del cliente",
  "Reenvío de producto",
  "Solucionado",
  "Cerrado",
  "Cancelado",
];

export const SLA_OPTIONS: { value: SlaScenario; label: string }[] = [
  { value: "vencido", label: "Vencido hace 3 h" },
  { value: "vence-pronto", label: "Vence en 40 min" },
  { value: "vence-hoy", label: "Vence en 3 h" },
  { value: "holgado", label: "Vence en 2 días" },
  { value: "pausado", label: "Pausado" },
  { value: "sin-sla", label: "Sin SLA" },
];

export const ACTIVITY_OPTIONS: { value: ActivityScenario; label: string }[] = [
  { value: "minutos", label: "Hace unos minutos" },
  { value: "ayer", label: "Ayer" },
  { value: "semanas", label: "Hace dos semanas" },
  { value: "anio-pasado", label: "El año pasado" },
];

const EXTRA_PRODUCTS = [
  { code: "TP-2840", name: "Tapa rosca 28 mm blanca" },
  { code: "EV-1000", name: "Envase PEAD 1 L natural" },
  { code: "PR-0450", name: "Preforma PET 45 g cristal" },
  { code: "GL-0378", name: "Galón PEAD 3.78 L" },
  { code: "FR-0120", name: "Frasco PET 120 ml ámbar" },
  { code: "TP-3800", name: "Tapa abatible 38 mm" },
];

export const BASE_DRAFT: CardDraft = {
  number: "PLT-002417",
  subject: "Botellas con rebaba en el cuello del lote 2611",
  clientName: "Distribuidora Caribe",
  clientCode: "C-0142",
  department: "Calidad / Reclamaciones",
  topic: "Producto defectuoso",
  productName: "Botella PET 500 ml cristal",
  productCode: "BT-0500",
  extraProducts: 1,
  priority: "Alta",
  status: "Abierto",
  sla: "holgado",
  assignee: "Ana Valdez",
  activity: "minutos",
  readOnly: false,
};

function variantOf(number: number, patch: Partial<CardDraft>): CardDraft {
  return { ...BASE_DRAFT, number: `PLT-${String(number).padStart(6, "0")}`, ...patch };
}

export const LAB_CASES: LabCase[] = [
  { id: "tipico", label: "Típico", note: "Longitudes habituales en todos los campos.", draft: BASE_DRAFT },
  {
    id: "asunto-largo",
    label: "Asunto largo",
    note: "Pasa de dos líneas y debe cortarse sin mover el resto.",
    draft: variantOf(2418, {
      subject:
        "Reclamo formal por diferencia de color entre el pedido 45879 y la muestra aprobada en septiembre; el cliente pide reposición completa y nota de crédito",
      priority: "Normal",
    }),
  },
  {
    id: "asunto-corto",
    label: "Asunto corto",
    note: "Una sola línea: la franja del asunto no debe encogerse.",
    draft: variantOf(2419, { subject: "Cotización", topic: "Consulta comercial", priority: "Baja", extraProducts: 0 }),
  },
  {
    id: "sin-datos",
    label: "Sin datos",
    note: "Sin cliente, departamento, motivo, productos ni asignado.",
    draft: variantOf(2420, {
      clientName: "",
      clientCode: "",
      department: "",
      topic: "",
      productName: "",
      productCode: "",
      extraProducts: 0,
      assignee: "",
      priority: "Normal",
      sla: "sin-sla",
    }),
  },
  {
    id: "nombres-largos",
    label: "Nombres largos",
    note: "Cliente, ruta de departamento, motivo, producto y asignado al límite.",
    draft: variantOf(2421, {
      clientName: "Corporación Industrial de Envases y Plásticos del Cibao, S. R. L.",
      clientCode: "C-100245",
      department: "Operaciones / Almacén / Despacho y logística inversa (Sede Santiago)",
      topic: "Diferencia entre factura y mercancía recibida",
      productName: "Botella PET 1.5 L cuello 28 mm alta barrera con asa",
      productCode: "BT-1500-AB",
      assignee: "María Fernanda Rodríguez de los Santos",
    }),
  },
  {
    id: "varios-productos",
    label: "Varios productos",
    note: "Primer producto con su código y «+N» para el resto.",
    draft: variantOf(2422, { extraProducts: 6 }),
  },
  {
    id: "emergencia-vencida",
    label: "Emergencia vencida",
    note: "Lo más urgente que puede mostrar una tarjeta.",
    draft: variantOf(2423, { priority: "Emergencia", sla: "vencido", subject: "Línea 3 detenida por preformas fuera de especificación" }),
  },
  {
    id: "por-vencer",
    label: "Por vencer",
    note: "Prioridad alta con menos de una hora de margen.",
    draft: variantOf(2424, { priority: "Alta", sla: "vence-pronto" }),
  },
  {
    id: "en-espera",
    label: "En espera del cliente",
    note: "Reloj de SLA pausado.",
    draft: variantOf(2425, { status: "En espera del cliente", sla: "pausado", priority: "Normal" }),
  },
  {
    id: "reenvio",
    label: "Reenvío de producto",
    note: "Estado vivo con punto azul y SLA por vencer.",
    draft: variantOf(2426, { status: "Reenvío de producto", sla: "vence-hoy" }),
  },
  {
    id: "solucionado",
    label: "Solucionado a tiempo",
    note: "Estado terminal con el SLA cumplido.",
    draft: variantOf(2427, { status: "Solucionado", sla: "holgado", activity: "ayer" }),
  },
  {
    id: "fuera-de-sla",
    label: "Cerrado fuera de SLA",
    note: "Se cerró después del vencimiento.",
    draft: variantOf(2428, { status: "Cerrado", sla: "vencido", activity: "semanas" }),
  },
  {
    id: "cancelado",
    label: "Cancelado",
    note: "Sin compromiso de resolución.",
    draft: variantOf(2429, { status: "Cancelado", priority: "Baja", activity: "semanas" }),
  },
  {
    id: "solo-lectura",
    label: "Solo lectura",
    note: "Ticket de otro departamento: candado junto al código.",
    draft: variantOf(2430, { readOnly: true, assignee: "Luis Peña", department: "Soporte / Mesa de ayuda" }),
  },
  {
    id: "antiguo",
    label: "Sin asignar y antiguo",
    note: "Actividad del año pasado y sin responsable.",
    draft: variantOf(2431, { assignee: "", activity: "anio-pasado", priority: "Baja" }),
  },
];

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const FINAL_STATUSES = new Set(["solucionado", "solucionada", "cerrado", "cancelado"]);

const iso = (ms: number) => new Date(ms).toISOString();

function slaDates(sla: SlaScenario, now: number): { dueAt: number | null; pausedAt: number | null } {
  switch (sla) {
    case "vencido":
      return { dueAt: now - 3 * HOUR - 10 * MINUTE, pausedAt: null };
    case "vence-pronto":
      return { dueAt: now + 40 * MINUTE + 30_000, pausedAt: null };
    case "vence-hoy":
      return { dueAt: now + 3 * HOUR + 10 * MINUTE, pausedAt: null };
    case "holgado":
      return { dueAt: now + 2 * DAY + 2 * HOUR, pausedAt: null };
    case "pausado":
      return { dueAt: now + DAY, pausedAt: now - 2 * HOUR };
    default:
      return { dueAt: null, pausedAt: null };
  }
}

function activityDate(activity: ActivityScenario, now: number): number {
  const date = new Date(now);
  switch (activity) {
    case "ayer":
      date.setDate(date.getDate() - 1);
      date.setHours(16, 20, 0, 0);
      return date.getTime();
    case "semanas":
      return now - 16 * DAY;
    case "anio-pasado":
      return new Date(date.getFullYear() - 1, 10, 14, 9, 30).getTime();
    default:
      return now - 7 * MINUTE;
  }
}

function draftProducts(draft: CardDraft): TicketProductResponse[] {
  const name = draft.productName.trim();
  if (!name) return [];
  const extras = Array.from({ length: Math.max(0, draft.extraProducts) }, (_, i) => {
    const product = EXTRA_PRODUCTS[i % EXTRA_PRODUCTS.length];
    return { id: i + 2, productId: i + 2, productCode: product.code, productName: product.name };
  });
  return [{ id: 1, productId: 1, productCode: draft.productCode.trim(), productName: name }, ...extras];
}

/** Id estable por nombre para que el color del avatar no cambie al editar otros campos. */
function stableId(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) | 0;
  return Math.abs(hash) + 1;
}

export function draftDepartment(draft: CardDraft): string | null {
  return draft.department.trim() || null;
}

export function draftToTicket(draft: CardDraft, id: number, now = Date.now()): TicketListItemResponse {
  const { dueAt, pausedAt } = slaDates(draft.sla, now);
  const activityAt = activityDate(draft.activity, now);
  const client = draft.clientName.trim() || null;
  const topic = draft.topic.trim() || null;
  const assignee = draft.assignee.trim() || null;

  return {
    id,
    number: draft.number,
    subject: draft.subject,
    topicId: topic ? 1 : null,
    topicName: topic,
    clientId: client ? 1 : null,
    clientName: client,
    clientCode: draft.clientCode.trim() || null,
    contactId: null,
    contactName: null,
    departmentId: null,
    departmentName: draftDepartment(draft),
    productLineId: null,
    productLineName: null,
    priority: draft.priority,
    status: draft.status,
    channel: "Correo",
    assignedStaffId: assignee ? stableId(assignee) : null,
    assignedStaffName: assignee,
    firstResponseDueAt: null,
    resolutionDueAt: dueAt === null ? null : iso(dueAt),
    firstResponseAt: null,
    pausedAt: pausedAt === null ? null : iso(pausedAt),
    pausedMinutes: 0,
    closedAt: FINAL_STATUSES.has(draft.status.toLowerCase().trim()) ? iso(now - 30 * MINUTE) : null,
    lastActivityAt: iso(activityAt),
    createdAt: iso(activityAt - 2 * DAY),
    updatedAt: iso(activityAt),
    products: draftProducts(draft),
    legacyTicketId: null,
    accessLevel: draft.readOnly ? "readOnly" : "full",
  };
}
