import { apiRequest, downloadFile, toQuery } from "./client";

export interface QualityReport {
  range: { from: string; to: string };
  openedInRange: number;
  closedInRange: number;
  openNow: number;
  overdueNow: number;
  /**
   * Decimal con un digito, o null cuando no se cerro ninguna HCA en el rango.
   * Era un entero, y una media real de medio dia llegaba como `0`; «cero dias»
   * y «no hay dato» son hechos distintos y la pantalla los pintaba igual.
   */
  averageClosureDays: number | null;
  byMonth: { month: string; opened: number; closed: number }[];
  credits: {
    count: number;
    byCurrency: { currency: string; count: number; total: number }[];
    /**
     * `false` cuando hay un filtro activo que este bloque no puede honrar. Una
     * solicitud de credito se emite contra un cliente, no contra una linea de
     * producto ni contra el responsable de una HCA, asi que con esos dos filtros
     * las notas siguen contando todo el periodo. El numero es cierto; lo que
     * cambia es a que pregunta responde, y la pantalla tiene que decirlo.
     */
    scoped: boolean;
  };
}

/** Un plazo de SLA: `compliance` es null cuando ningún ticket lo cumplió ni lo venció todavía. */
export interface SlaDeadline {
  met: number;
  breached: number;
  pending: number;
  compliance: number | null;
  averageHours: number | null;
}

/** Cifras de SLA de un grupo (total, un departamento o un motivo) de los tickets creados en el período. */
export interface SlaRow {
  id: number | null;
  name: string;
  tickets: number;
  cancelled: number;
  firstResponse: SlaDeadline & { responded: number };
  resolution: SlaDeadline & { resolved: number };
  waiting: { tickets: number; now: number; hours: number; averageHours: number | null };
}

export interface SlaReport {
  range: { from: string; to: string };
  /** true cuando solo cuenta los departamentos que quien consulta puede ver. */
  scoped: boolean;
  totals: SlaRow;
  byDepartment: SlaRow[];
  byTopic: SlaRow[];
}

export interface VerdictCount {
  id: number | null;
  name: string;
  count: number;
}

/** Tickets resueltos en el período, por veredicto y por motivo. */
export interface VerdictsReport {
  range: { from: string; to: string };
  scoped: boolean;
  resolved: number;
  withoutVerdict: number;
  byVerdict: VerdictCount[];
  byTopic: { id: number | null; name: string; resolved: number; verdicts: VerdictCount[] }[];
}

/** Un plazo del resumen: cumplidos, vencidos y pendientes de la cohorte creada en el período. */
export interface SummaryDeadline {
  met: number;
  breached: number;
  pending: number;
  /** Null cuando ningún ticket lo cumplió ni lo venció todavía. */
  compliance: number | null;
  averageHours: number | null;
}

export interface SummaryCurrencyTotal {
  currency: string;
  count: number;
  total: number;
}

/**
 * `GET /api/reports/summary`: el resumen del período para supervisión, contra el
 * período inmediatamente anterior de la misma duración. Lo que cuelga de tickets
 * aplica el alcance de la bandeja (`scoped`); HCA, notas de crédito y tareas
 * independientes cuentan todo, como `/quality`.
 */
export interface SummaryReport {
  range: { from: string; to: string };
  previousRange: { from: string; to: string };
  generatedAt: string;
  scoped: boolean;
  granularity: "day" | "week" | "month";
  tickets: {
    created: number;
    previousCreated: number;
    resolved: number;
    previousResolved: number;
    cancelled: number;
    reopened: number;
    previousReopened: number;
    activeClients: number;
    unassignedInPeriod: number;
    openNow: number;
    overdueNow: number;
    unassignedNow: number;
    waitingNow: number;
  };
  sla: {
    firstResponse: SummaryDeadline;
    resolution: SummaryDeadline;
    previous: { firstResponse: SummaryDeadline; resolution: SummaryDeadline };
    waitingHours: number;
  };
  trend: {
    bucket: string;
    created: number;
    resolved: number;
    resolutionMet: number;
    resolutionBreached: number;
  }[];
  byChannel: { name: string; count: number }[];
  byPriority: { name: string; count: number }[];
  byTopic: { id: number | null; name: string; count: number; previous: number }[];
  byDepartment: {
    id: number | null;
    name: string;
    tickets: number;
    resolutionCompliance: number | null;
    firstResponseCompliance: number | null;
    averageResolutionHours: number | null;
    openNow: number;
    overdueNow: number;
  }[];
  byAgent: {
    id: number;
    name: string;
    tickets: number;
    resolved: number;
    resolutionCompliance: number | null;
    resolutionBreached: number;
    averageResolutionHours: number | null;
    openNow: number;
    overdueNow: number;
  }[];
  topClients: { id: number; name: string; tickets: number; claims: number; share: number }[];
  oldestOverdue: {
    id: number;
    number: string;
    subject: string;
    priority: string;
    client: string | null;
    agent: string | null;
    overdueHours: number;
  }[];
  quality: {
    hca: {
      opened: number;
      previousOpened: number;
      closed: number;
      previousClosed: number;
      openNow: number;
      overdueNow: number;
      averageClosureDays: number | null;
    };
    claims: {
      registered: number;
      previousRegistered: number;
      closed: number;
      openNow: number;
      satisfied: number;
      satisfactionAnswered: number;
      amountByCurrency: SummaryCurrencyTotal[];
    };
    discrepancies: {
      created: number;
      previousCreated: number;
      withSecurityFinding: number;
      byStatus: { status: string; count: number }[];
    };
    withdrawals: {
      created: number;
      previousCreated: number;
      byStatus: { status: string; count: number }[];
      valueByCurrency: SummaryCurrencyTotal[];
    };
    credits: { count: number; previousCount: number; byCurrency: SummaryCurrencyTotal[] };
  };
  tasks: {
    created: number;
    previousCreated: number;
    completed: number;
    completedLate: number;
    openNow: number;
    overdueNow: number;
  };
}

/** Lo que acota un reporte de Calidad ademas del rango de fechas. */
export interface QualityFilters {
  clientId?: number;
  productLineId?: number;
  responsibleStaffId?: number;
}

/** Lo que acota el reporte de Clientes. Es una foto: no lleva rango. */
export interface ClientsFilters {
  salesRepStaffId?: number;
  type?: string;
  activeOnly?: boolean;
}

export interface ClientsReport {
  total: number;
  active: number;
  withoutSalesRep: number;
  bySalesRep: { salesRep: string; clients: number }[];
}

export interface AuditLogRow {
  id: number;
  /** Identificador del actor: dos personas pueden llamarse igual. */
  actorId: number;
  actor: string;
  entity: string;
  /**
   * Texto, no numero: AuditLog.EntityId es una columna de texto y
   * AuditExtensions la escribe con entityId.ToString(). Hay identificadores
   * compuestos ("12:3" para un acceso departamental) que no son un numero.
   */
  entityId: string;
  /** Nombre legible del registro auditado (persona, cliente, etc.). */
  subjectLabel?: string | null;
  action: string;
  createdAt: string;
}

/** Contadores del contrato de la seccion 12.1: «all» mas una casilla por accion. */
export type AuditCounts = Record<string, number>;

/**
 * `GET /api/reports/audit`: la bitacora completa del periodo. Su `byActor`
 * cuenta acciones de cualquier tipo, no accesos —responde «quien hizo mas
 * cosas»—; el reporte «Accesos por usuario» de la seccion 11.2 es
 * `/api/reports/audit/logins`.
 */
export interface AuditReport {
  range: { from: string; to: string };
  byActor: { actorId: number; actor: string; actions: number }[];
  byAction: { action: string; count: number }[];
  items: AuditLogRow[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  counts: AuditCounts;
}

/**
 * Fila de uno de los tres reportes de auditoria que miran una accion concreta.
 * `ipAddress` y `userAgent` solo los escribe el acceso: en una desactivacion o
 * en una revocacion llegan nulos, y eso no es un dato que falte.
 */
export interface AuditSliceRow extends AuditLogRow {
  ipAddress: string | null;
  userAgent: string | null;
}

/**
 * Forma comun de `/audit/logins`, `/audit/deactivations` y
 * `/audit/revoked-sessions`. `count` y `lastAt` en lugar de `actions`: aqui
 * todas las filas son la misma accion, asi que lo que interesa es cuantas veces
 * y cuando fue la ultima.
 */
export interface AuditSliceReport {
  range: { from: string; to: string };
  byActor: { actorId: number; actor: string; count: number; lastAt: string }[];
  byAction: { action: string; count: number }[];
  items: AuditSliceRow[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  counts: AuditCounts;
}

function auditSlice(path: string) {
  return (from: string, to: string, page: number, pageSize: number) =>
    apiRequest<AuditSliceReport>(`/api/reports/${path}${toQuery({ from, to, page, pageSize })}`);
}

/**
 * Todo lo que el generador puede acotar, junto. La exportacion acepta los
 * mismos filtros que los endpoints JSON porque exporta el mismo resultado.
 */
export interface ExportFilters extends QualityFilters, ClientsFilters {
  from?: string;
  to?: string;
}

export const reportsApi = {
  /** Resumen del período para supervisión (`/api/reports/summary`). */
  summary: (from: string, to: string) =>
    apiRequest<SummaryReport>(`/api/reports/summary${toQuery({ from, to })}`),

  quality: (from: string, to: string, filters: QualityFilters = {}) =>
    apiRequest<QualityReport>(`/api/reports/quality${toQuery({ from, to, ...filters })}`),

  clients: (filters: ClientsFilters = {}) =>
    apiRequest<ClientsReport>(`/api/reports/clients${toQuery({ ...filters })}`),

  sla: (from: string, to: string) => apiRequest<SlaReport>(`/api/reports/sla${toQuery({ from, to })}`),

  verdicts: (from: string, to: string) =>
    apiRequest<VerdictsReport>(`/api/reports/verdicts${toQuery({ from, to })}`),

  audit: (from: string, to: string, page: number, pageSize: number) =>
    apiRequest<AuditReport>(`/api/reports/audit${toQuery({ from, to, page, pageSize })}`),

  /** «Accesos por usuario» (seccion 11.2): quien entro, cuando y desde donde. */
  auditLogins: auditSlice("audit/logins"),

  /** «Bajas y desactivaciones» (seccion 11.2). */
  auditDeactivations: auditSlice("audit/deactivations"),

  /** «Sesiones revocadas» (seccion 11.2). */
  auditRevokedSessions: auditSlice("audit/revoked-sessions"),

  /**
   * CSV del reporte entero, no de la pagina que se ve: lo arma el servidor
   * sobre el mismo conjunto filtrado que devuelven los endpoints JSON, con BOM
   * UTF-8 y su propio nombre de archivo en Content-Disposition.
   */
  exportCsv: (report: string, filters: ExportFilters, fallbackFilename: string) =>
    downloadFile(`/api/reports/export${toQuery({ report, ...filters })}`, fallbackFilename),
};
