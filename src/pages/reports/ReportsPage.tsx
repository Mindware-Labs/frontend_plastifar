import { BarChart3, Download, FileDown, Lock, ShieldAlert, SlidersHorizontal } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ApiError } from "../../api/client";
import { fetchAllPages } from "../../api/paging";
import { productLinesApi } from "../../api/productLines";
import {
  reportsApi,
  type AuditReport,
  type AuditSliceReport,
  type ClientsReport,
  type QualityReport,
  type SlaReport,
  type SummaryReport,
  type VerdictsReport,
} from "../../api/reports";
import { ModuleHeader } from "../../components/app/ModuleHeader";
import { useActionErrorReceipt, useLoadErrorReceipt } from "../../hooks/useNoticeReceipts";
import { useIsMobile } from "../../hooks/useIsMobile";
import { Button } from "../../components/ui/Button";
import { Drawer } from "../../components/ui/Drawer";
import { ErrorRetry } from "../../components/ui/ErrorRetry";
import { Pagination } from "../../components/ui/Pagination";
import { SegmentedFilter } from "../../components/ui/SegmentedFilter";
import { usePermissions } from "../../hooks/usePermissions";
import { REPORT_CATALOG, type ReportDefinition, type ReportFilterKey } from "../../types/reports";
import type { ProductLine } from "../../types/settings";
import { ReportFilters, type ReferenceData, type ReportCriteria } from "./ReportFilters";
import { AuditSliceResult, ClientsResult, QualityResult, SlaResult, VerdictsResult } from "./results";
import { defaultRange, maxToFor, presetRange } from "./useDateRange";
import { SummaryReportView, SummarySkeleton } from "./summary/SummaryReport";
import { SummaryPrintStyles } from "./summary/SummaryPrintStyles";
import { activeCriteriaCount } from "./phone/activeCriteriaCount";
import { PhoneReportBar, ReportCriteriaSheet, ReportPickerSheet } from "./phone/PhoneReportControls";

/**
 * Generador de reportes.
 *
 * El recorrido es: pantalla vacia -> Generar reporte -> panel con el reporte y
 * sus criterios -> tarjetas de cifras y tabla de detalle. Nada se consulta al
 * entrar: el panel llega con el resumen del periodo ya elegido
 * (`DEFAULT_REPORT`), pero no se calcula hasta que alguien lo pide, y no se
 * gastan consultas agregadas en SQL para pintar algo que quiza no era lo que se
 * venia a buscar.
 *
 * Reemplaza las siete secciones que colgaban del menu. Cuatro de aquellas
 * —Operacion, SLA, Productividad y Volumen— no tenian un solo dato: eran el
 * catalogo de lo que algun dia mostraran, y suponian cuatro de cada siete clics
 * terminando en una pared. Aqui lo bloqueado sigue visible en el selector, con
 * su motivo, pero deja de ocupar navegacion.
 *
 * El reporte generado viaja en `?reporte=` y su periodo en `?desde=` y
 * `?hasta=`: es algo que la gente se pasa por chat, y sin el rango el enlace
 * abria con los 30 dias por defecto y mostraba otra cifra que la compartida.
 * Por la misma razon viajan los recortes que el reporte honra (`?cliente=`,
 * `?linea=`, `?responsable=`, `?vendedor=`, `?tipo=`, `?activos=`).
 */

const DEFAULT_REPORT = "resumen-periodo";
const SUMMARY_REPORT = "resumen-periodo";

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** El rango de la direccion, si es un rango que el servidor aceptaria. */
function rangeFromUrl(params: URLSearchParams): { from: string; to: string } | undefined {
  const from = params.get("desde");
  const to = params.get("hasta");
  if (!from || !to || !ISO_DAY.test(from) || !ISO_DAY.test(to)) return undefined;
  if (to < from || to > maxToFor(from)) return undefined;
  return { from, to };
}

const NUMERIC_ID = /^\d+$/;

/** Recortes que viajan en la direccion: filtro del reporte -> parametro -> campo. */
const URL_NARROWERS = [
  { filter: "client", param: "cliente", field: "clientId" },
  { filter: "productLine", param: "linea", field: "productLineId" },
  { filter: "responsible", param: "responsable", field: "responsibleStaffId" },
  { filter: "salesRep", param: "vendedor", field: "salesRepStaffId" },
] as const satisfies readonly {
  filter: ReportFilterKey;
  param: string;
  field: keyof ReportCriteria;
}[];

/** Los criterios de la direccion: rango y recortes, descartando lo que no valida. */
function criteriaFromUrl(params: URLSearchParams): ReportCriteria {
  const criteria = emptyCriteria(rangeFromUrl(params));
  for (const { param, field } of URL_NARROWERS) {
    const value = params.get(param);
    if (value && NUMERIC_ID.test(value)) criteria[field] = value;
  }
  const type = params.get("tipo");
  if (type && CLIENT_TYPES.some((option) => option.value === type)) criteria.clientType = type;
  criteria.activeOnly = params.get("activos") === "1";
  return criteria;
}

/** Atajos del resumen: los cortes que una supervisora pide de verdad. */
const PRESETS = [
  { key: "7", label: "7 días", days: 7 },
  { key: "30", label: "30 días", days: 30 },
  { key: "90", label: "Trimestre", days: 90 },
  { key: "182", label: "Semestre", days: 182 },
] as const;

/**
 * Criterios en reposo: los ultimos 30 dias contando hoy, el mismo rango que el
 * atajo «30 días» del resumen, asi ese atajo sale marcado.
 */
function emptyCriteria(urlRange?: { from: string; to: string }): ReportCriteria {
  const range = urlRange ?? defaultRange();
  return {
    from: range.from,
    to: range.to,
    clientId: "",
    productLineId: "",
    responsibleStaffId: "",
    salesRepStaffId: "",
    clientType: "",
    activeOnly: false,
  };
}

const CLIENT_TYPES = ["Distribuidor", "Mayorista", "Detallista", "Institucional"].map((t) => ({
  value: t,
  label: t,
}));

type Payload =
  | { kind: "quality"; data: QualityReport }
  | { kind: "clients"; data: ClientsReport }
  | { kind: "sla"; data: SlaReport }
  | { kind: "verdicts"; data: VerdictsReport }
  | { kind: "audit"; data: AuditReport | AuditSliceReport }
  | { kind: "summary"; data: SummaryReport };

/**
 * La familia Auditoría pide `audit.read` además de `reports.read`: la bitácora
 * expone IP y navegador de cada acceso. Sin ese permiso sus cuatro reportes no
 * se ofrecen, ni por el selector ni por un enlace `?reporte=` guardado.
 */
function isAllowed(entry: ReportDefinition, canAudit: boolean): boolean {
  return entry.family !== "auditoria" || canAudit;
}

function findReport(id: string | null, canAudit: boolean): ReportDefinition {
  return (
    REPORT_CATALOG.find(
      (entry) => entry.id === id && entry.blockedBy === null && isAllowed(entry, canAudit),
    ) ??
    REPORT_CATALOG.find((entry) => entry.id === DEFAULT_REPORT)!
  );
}

/** «14 ago — 13 sept de 2026 · 31 días»: el recorte al que responde la cifra. */
function rangeLabel(from: string, to: string): string {
  if (!from || !to) return "Sobre todo el histórico";
  const a = new Date(`${from}T00:00:00`);
  const b = new Date(`${to}T00:00:00`);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return "";
  const short = (d: Date) => d.toLocaleDateString("es-DO", { day: "numeric", month: "short" });
  const days = Math.round((b.getTime() - a.getTime()) / 86_400_000) + 1;
  return `${short(a)} — ${short(b)} de ${b.getFullYear()} · ${days} día${days === 1 ? "" : "s"}`;
}

export function ReportsPage() {
  const { can } = usePermissions();
  const [searchParams, setSearchParams] = useSearchParams();
  const canRead = can("reports.read");
  const canAudit = can("audit.read");
  // Phones (<= 639px) split the panel: a report picker and a criteria sheet.
  const phone = useIsMobile(639);

  // Un `?reporte=` en la direccion abre ya generado; sin el, la pantalla arranca
  // vacia. Es la diferencia entre entrar al modulo y abrir un enlace compartido.
  const linked = searchParams.get("reporte");

  const [report, setReport] = useState<ReportDefinition>(() => findReport(linked, canAudit));
  const [criteria, setCriteria] = useState<ReportCriteria>(() => criteriaFromUrl(searchParams));
  /** Borrador del panel: reporte y criterios que solo cuentan al pulsar «Generar». */
  const [panelDraft, setPanelDraft] = useState<{ report: ReportDefinition; criteria: ReportCriteria } | null>(
    null,
  );
  const [isPickerOpen, setPickerOpen] = useState(false);
  /** Criteria when the phone sheet opened: closing it regenerates only if they changed. */
  const [criteriaAtOpen, setCriteriaAtOpen] = useState<ReportCriteria | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [payload, setPayload] = useState<Payload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [hasRun, setHasRun] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  /** Un fallo al exportar no invalida el reporte que se esta viendo: va aparte. */
  const [exportError, setExportError] = useState<string | null>(null);
  const [reference, setReference] = useState<ReferenceData>({
    productLines: [],
    clientTypes: CLIENT_TYPES,
  });

  // Solo los catalogos acotados —lineas y territorios— se precargan, y enteros:
  // el corte de 200 dejaba fuera cualquiera que pasara de ahi. Cliente,
  // responsable y vendedor no se precargan: sus tres selectores buscan en el
  // servidor porque ni la cartera ni el personal tienen tope.
  useEffect(() => {
    if (!canRead) return;
    void fetchAllPages<ProductLine>((page, pageSize) => productLinesApi.list({ page, pageSize }))
      .then((lines) =>
        setReference({
          productLines: lines.map((l) => ({ value: String(l.id), label: l.name })),
          clientTypes: CLIENT_TYPES,
        }),
      )
      .catch(() => undefined);
  }, [canRead]);

  const num = (value: string) => (value === "" ? undefined : Number(value));

  // Only the latest request may write: a slower earlier response must not replace a newer report.
  const requestSeq = useRef(0);

  const generate = useCallback(
    (target: ReportDefinition, values: ReportCriteria, atPage: number, size: number) => {
      const seq = ++requestSeq.current;
      setError(null);
      setIsGenerating(true);
      setHasRun(true);

      const run = (): Promise<Payload> => {
        if (target.family === "resumen") {
          return reportsApi
            .summary(values.from, values.to)
            .then((data) => ({ kind: "summary", data }) as Payload);
        }
        // Vive en la familia Calidad pero agrega tickets, no HCA.
        if (target.id === "veredictos-por-motivo") {
          return reportsApi
            .verdicts(values.from, values.to)
            .then((data) => ({ kind: "verdicts", data }) as Payload);
        }

        switch (target.family) {
          case "sla":
            return reportsApi
              .sla(values.from, values.to)
              .then((data) => ({ kind: "sla", data }) as Payload);
          case "calidad":
            return reportsApi
              .quality(values.from, values.to, {
                clientId: num(values.clientId),
                productLineId: num(values.productLineId),
                responsibleStaffId: num(values.responsibleStaffId),
              })
              .then((data) => ({ kind: "quality", data }) as Payload);
          case "clientes":
            return reportsApi
              .clients({
                salesRepStaffId: num(values.salesRepStaffId),
                type: values.clientType === "" ? undefined : values.clientType,
                activeOnly: values.activeOnly ? true : undefined,
              })
              .then((data) => ({ kind: "clients", data }) as Payload);
          default: {
            const slice =
              target.id === "accesos-por-usuario"
                ? reportsApi.auditLogins
                : target.id === "bajas-desactivaciones"
                  ? reportsApi.auditDeactivations
                  : target.id === "sesiones-revocadas"
                    ? reportsApi.auditRevokedSessions
                    : reportsApi.audit;
            return slice(values.from, values.to, atPage, size).then(
              (data) => ({ kind: "audit", data }) as Payload,
            );
          }
        }
      };

      run()
        .then((data) => {
          if (seq === requestSeq.current) setPayload(data);
        })
        .catch((err) => {
          if (seq !== requestSeq.current) return;
          setError(
            err instanceof ApiError
              ? err.message
              : "No se pudo generar el reporte. Vuelve a intentarlo.",
          );
        })
        .finally(() => {
          if (seq === requestSeq.current) setIsGenerating(false);
        });
    },
    [],
  );

  // Sin resultado previo, el aviso va en línea; con uno en pantalla, basta el toast.
  useLoadErrorReceipt(payload === null ? null : error, "reports-generate", () =>
    generate(report, criteria, page, pageSize),
  );
  useActionErrorReceipt(exportError, "reports-export");

  // Solo al abrir un enlace que ya trae reporte. Entrar al modulo sin `?reporte=`
  // deja la pantalla vacia, que es el primer paso del recorrido.
  useEffect(() => {
    if (canRead && linked !== null) {
      const target = findReport(linked, canAudit);
      generate(target, criteriaFromUrl(searchParams), 1, 25);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canRead]);

  /** Escribe en la direccion lo que se esta viendo: reporte y los criterios que honra. */
  function syncUrl(target: ReportDefinition, values: ReportCriteria) {
    const next = new URLSearchParams(searchParams);
    const setOrDelete = (key: string, value: string, honored: boolean) => {
      if (honored && value !== "") next.set(key, value);
      else next.delete(key);
    };
    next.set("reporte", target.id);
    const hasRange = target.filters.includes("range");
    setOrDelete("desde", values.from, hasRange);
    setOrDelete("hasta", values.to, hasRange);
    for (const { filter, param, field } of URL_NARROWERS) {
      setOrDelete(param, values[field], target.filters.includes(filter));
    }
    setOrDelete("tipo", values.clientType, target.filters.includes("clientType"));
    setOrDelete("activos", values.activeOnly ? "1" : "", target.filters.includes("activeOnly"));
    setSearchParams(next, { replace: true });
  }

  function applyFromPanel() {
    setPage(1);
    syncUrl(report, criteria);
    generate(report, criteria, 1, pageSize);
  }

  /** Abre un reporte con criterios dados, sin pasar por el panel. */
  function openReport(target: ReportDefinition, values: ReportCriteria) {
    // Another report's data must never sit under this report's title while it loads.
    if (target.id !== report.id) setPayload(null);
    setReport(target);
    setCriteria(values);
    setPage(1);
    syncUrl(target, values);
    generate(target, values, 1, pageSize);
  }

  /**
   * El panel trabaja sobre una copia: cambiar ahi de reporte o de criterios no
   * toca lo que se ve hasta pulsar «Generar». Cerrarlo (aspa o Escape) descarta
   * la copia; antes la pantalla pintaba el resultado anterior bajo el titulo del
   * reporte nuevo, y el CSV y la paginacion usaban criterios sin aplicar.
   */
  function openPanel() {
    setPanelDraft({ report, criteria });
  }

  function applyPanelDraft() {
    if (panelDraft === null) return;
    setPanelDraft(null);
    openReport(panelDraft.report, panelDraft.criteria);
  }

  /** Abre el resumen con un rango dado, sin pasar por el panel. */
  function openSummary(range: { from: string; to: string }) {
    openReport(findReport(SUMMARY_REPORT, canAudit), emptyCriteria(range));
  }

  /** Phone picker: a tap is the decision, so it generates with fresh criteria right away. */
  function pickFromSheet(id: string) {
    setPickerOpen(false);
    openReport(findReport(id, canAudit), emptyCriteria());
  }

  function openCriteriaSheet() {
    setCriteriaAtOpen(criteria);
  }

  function closeCriteriaSheet() {
    const before = criteriaAtOpen;
    setCriteriaAtOpen(null);
    if (before !== null && JSON.stringify(before) !== JSON.stringify(criteria)) applyFromPanel();
  }

  const isSummary = report.family === "resumen";
  const summaryData = payload?.kind === "summary" ? payload.data : null;
  const activePreset =
    PRESETS.find((p) => {
      const r = presetRange(p.days);
      return r.from === criteria.from && r.to === criteria.to;
    })?.key ?? "";

  // El nombre de la pestaña es el que el navegador propone al guardar el PDF.
  useEffect(() => {
    if (!summaryData) return;
    const previous = document.title;
    document.title = `Resumen del período ${summaryData.range.from} a ${summaryData.range.to} · Plastifar`;
    return () => {
      document.title = previous;
    };
  }, [summaryData]);

  function changePage(next: number) {
    setPage(next);
    generate(report, criteria, next, pageSize);
  }

  function changePageSize(size: number) {
    setPageSize(size);
    setPage(1);
    generate(report, criteria, 1, size);
  }

  /**
   * El CSV lo arma el servidor sobre el conjunto filtrado COMPLETO, no sobre la
   * pagina cargada. La version anterior serializaba `payload.data.items` --lo
   * que ya estaba en memoria-- mientras la pantalla invitaba a exportar «para
   * llevarte el período completo»: el archivo decia una cosa y el texto otra.
   *
   * El nombre lo pone Content-Disposition; el de aqui solo cubre el caso de que
   * esa cabecera no llegue.
   */
  async function exportCsv() {
    setExportError(null);
    setIsExporting(true);
    try {
      const stamp = report.filters.includes("range") ? `_${criteria.from}_${criteria.to}` : "";
      await reportsApi.exportCsv(
        report.id,
        {
          from: report.filters.includes("range") ? criteria.from : undefined,
          to: report.filters.includes("range") ? criteria.to : undefined,
          clientId: num(criteria.clientId),
          productLineId: num(criteria.productLineId),
          responsibleStaffId: num(criteria.responsibleStaffId),
          salesRepStaffId: num(criteria.salesRepStaffId),
          type: criteria.clientType === "" ? undefined : criteria.clientType,
          activeOnly: criteria.activeOnly ? true : undefined,
        },
        `${report.id}${stamp}.csv`,
      );
    } catch (err) {
      setExportError(
        err instanceof ApiError
          ? `${err.message} Vuelve a intentarlo.`
          : "No se pudo exportar el CSV. Vuelve a intentarlo.",
      );
    } finally {
      setIsExporting(false);
    }
  }

  if (!canRead) {
    return (
      <div>
        <ModuleHeader title="Reportes" />
        <div className="flex items-start gap-2.5 py-8">
          <ShieldAlert aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-faint" />
          <p className="max-w-[76ch] text-[13.5px] leading-relaxed text-subtle">
            No tienes el permiso <span className="font-mono text-[10.5px] text-faint">reports.read</span>,
            necesario para consultar los reportes. Pídelo al administrador del panel.
          </p>
        </div>
      </div>
    );
  }

  const offered = REPORT_CATALOG.filter((entry) => isAllowed(entry, canAudit));
  const available = offered.filter((entry) => entry.blockedBy === null).length;
  const blocked = offered.length - available;

  /* En la cabecera va a su ancho natural: estirado dentro de un hueco
     estrecho partia «30 días» en dos lineas. */
  const presetFilter = (fullWidth: boolean) => (
    <SegmentedFilter
      aria-label="Período del resumen"
      items={PRESETS.map((p) => ({ key: p.key, label: p.label }))}
      value={activePreset}
      onChange={(key) => openSummary(presetRange(PRESETS.find((p) => p.key === key)!.days))}
      fullWidth={fullWidth}
      className="whitespace-nowrap"
    />
  );

  const reportActions = (
    <>
      <Button size="sm" variant="secondary" onClick={openPanel}>
        <SlidersHorizontal className="h-[15px] w-[15px]" />
        Cambiar criterios
      </Button>
      {summaryData && (
        <Button
          size="sm"
          onClick={() => window.print()}
          title="Abre la hoja de impresión en A4: elige «Guardar como PDF»"
        >
          <FileDown className="h-[15px] w-[15px]" />
          Descargar PDF
        </Button>
      )}
      {payload !== null && !isSummary && (
        <Button size="sm" variant="ghost" onClick={() => void exportCsv()} isLoading={isExporting}>
          <Download className="h-[15px] w-[15px]" />
          {isExporting ? "Exportando…" : "Exportar CSV"}
        </Button>
      )}
    </>
  );

  /* Phones: one export at a time, 44 px tall, next to the criteria. */
  const phoneExport = summaryData ? (
    <Button
      onClick={() => window.print()}
      aria-label="Descargar PDF"
      title="Abre la hoja de impresión en A4: elige «Guardar como PDF»"
      className="!h-11 shrink-0 !px-3"
    >
      <FileDown aria-hidden className="h-4 w-4" />
      PDF
    </Button>
  ) : payload !== null && !isSummary ? (
    <Button
      variant="secondary"
      onClick={() => void exportCsv()}
      isLoading={isExporting}
      aria-label={isExporting ? "Exportando CSV" : "Exportar CSV"}
      className="!h-11 shrink-0 !px-3"
    >
      {!isExporting && <Download aria-hidden className="h-4 w-4" />}
      CSV
    </Button>
  ) : undefined;

  return (
    <div data-report-root className="flex min-h-0 flex-1 flex-col">
      {/* En papel el informe trae su propio encabezado: el de la pantalla, con
          sus botones, no se imprime. */}
      <div className="no-print print:hidden">
        <ModuleHeader
          /* On phones the picker below carries the report name; the header keeps the module. */
          title={hasRun && !phone ? report.name : "Reportes"}
          navToggle={phone}
          summary={
            <span className="hidden sm:inline">
              {hasRun
                ? report.filters.includes("range")
                  ? rangeLabel(criteria.from, criteria.to)
                  : report.family
                : `${available} reportes disponibles · ${blocked} pendientes de construir`}
            </span>
          }
          action={
            phone ? undefined : hasRun ? (
              /* La cabecera mide 56 px y no envuelve: bajo `md` los controles
                 viven en la barra de herramientas del contenido. */
              <div className="hidden items-center justify-end gap-2 md:flex">
                {isSummary && <div className="hidden lg:block">{presetFilter(false)}</div>}
                {reportActions}
              </div>
            ) : (
              <Button size="sm" onClick={openPanel}>
                <SlidersHorizontal className="h-[15px] w-[15px]" />
                Generar reporte
              </Button>
            )
          }
        />
      </div>

      {/* Paso 1: la pantalla vacia. No es un hueco por falta de datos, es el
          punto de partida, y por eso dice que hacer en vez de disculparse. */}
      {/* El scroll vive aca: AppLayout pone `overflow-hidden` en `main` y cada
          pantalla declara su propia zona. El resumen es mas alto que la ventana. */}
      <div className="-mx-1 flex min-h-0 flex-1 flex-col overflow-y-auto px-1 pb-8 print:block print:overflow-visible print:p-0">
        {hasRun && phone && (
          <div className="no-print contents print:hidden">
            <PhoneReportBar
              report={report}
              onOpenPicker={() => setPickerOpen(true)}
              activeFilters={activeCriteriaCount(report, criteria)}
              onOpenFilters={report.filters.length > 0 ? openCriteriaSheet : undefined}
              exportAction={phoneExport}
            />
            <div className="mb-3 flex flex-col gap-2">
              <p className="text-[12px] text-subtle">
                {report.filters.includes("range") ? rangeLabel(criteria.from, criteria.to) : report.family}
              </p>
              {isSummary && (
                <SegmentedFilter
                  aria-label="Período del resumen"
                  items={PRESETS.map((p) => ({ key: p.key, label: p.label }))}
                  value={activePreset}
                  onChange={(key) => openSummary(presetRange(PRESETS.find((p) => p.key === key)!.days))}
                  fullWidth
                  className="!h-11 whitespace-nowrap [&>button]:!h-10"
                />
              )}
            </div>
          </div>
        )}
        {hasRun && !phone && (
          <div className="no-print mb-3 flex flex-col gap-2 lg:hidden print:hidden">
            <p className="text-[12px] text-subtle sm:hidden">
              {report.filters.includes("range") ? rangeLabel(criteria.from, criteria.to) : report.family}
            </p>
            {isSummary && presetFilter(true)}
            <div className="flex flex-wrap gap-2 md:hidden">{reportActions}</div>
          </div>
        )}
        {!hasRun && (
          /* El punto de partida tambien es una superficie. Era lo unico del panel
             que quedaba como texto suelto sobre el lienzo gris, y sobre un fondo
             tintado un bloque sin superficie no se lee como «vacio a proposito»
             sino como «algo no cargo». */
          <div className="flex flex-col items-center justify-center gap-4 rounded-card border border-line bg-white px-6 py-20 text-center shadow-card max-sm:px-4 max-sm:py-12">
            <span
              aria-hidden
              className="flex h-12 w-12 items-center justify-center rounded-inset bg-fill text-faint"
            >
              <BarChart3 className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-heading text-[18px] font-semibold tracking-[-0.015em] text-ink">
                Todavía no has generado ningún reporte
              </h2>
              <p className="mx-auto mt-1.5 max-w-[54ch] text-[13.5px] leading-relaxed text-subtle">
                Elige cuál quieres y con qué criterios —período, cliente, territorio, vendedor— y el
                panel lo calcula sobre los datos de hoy.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 max-sm:w-full max-sm:flex-col max-sm:items-stretch">
              <Button onClick={() => openSummary(presetRange(30))} className="max-sm:h-11">
                Ver el resumen de los últimos 30 días
              </Button>
              <Button
                variant="secondary"
                onClick={() => (phone ? setPickerOpen(true) : openPanel())}
                className="max-sm:h-11"
              >
                Elegir otro reporte
              </Button>
            </div>
            <p className="flex items-center gap-1.5 text-[12px] text-faint">
              <Lock aria-hidden className="h-3.5 w-3.5" />
              {available} disponibles · {blocked} pendientes de construir
            </p>
          </div>
        )}

        {hasRun && (
          <>
            {payload === null && error === null &&
              (isSummary ? (
                <SummarySkeleton />
              ) : (
                <div aria-hidden className="h-[220px] animate-pulse rounded-edge bg-fill" />
              ))}
            {payload === null && error !== null && (
              <ErrorRetry onRetry={() => generate(report, criteria, page, pageSize)}>{error}</ErrorRetry>
            )}

            <div className={isGenerating ? "opacity-60" : ""}>
              {payload?.kind === "summary" && (
                <>
                  <SummaryPrintStyles from={payload.data.range.from} to={payload.data.range.to} />
                  <SummaryReportView data={payload.data} />
                </>
              )}
              {payload?.kind === "quality" && (
                <QualityResult report={report} data={payload.data} criteria={criteria} />
              )}
              {payload?.kind === "clients" && <ClientsResult report={report} data={payload.data} />}
              {payload?.kind === "sla" && (
                <SlaResult report={report} data={payload.data} criteria={criteria} />
              )}
              {payload?.kind === "verdicts" && (
                <VerdictsResult report={report} data={payload.data} criteria={criteria} />
              )}
              {payload?.kind === "audit" && (
                <>
                  <AuditSliceResult report={report} data={payload.data} criteria={criteria} />
                  {payload.data.total > 0 && (
                    <div className="mt-3">
                      <Pagination
                        loading={isGenerating}
                        page={payload.data.page}
                        pageSize={payload.data.pageSize}
                        total={payload.data.total}
                        totalPages={payload.data.totalPages}
                        onPageChange={changePage}
                        onPageSizeChange={changePageSize}
                        noun="entradas"
                        nounSingular="entrada"
                        layout={phone ? "compact" : undefined}
                      />
                    </div>
                  )}
                </>
              )}
            </div>
          </>
        )}
      </div>

      {isPickerOpen && (
        <ReportPickerSheet
          current={report}
          canAudit={canAudit}
          onPick={pickFromSheet}
          onClose={() => setPickerOpen(false)}
        />
      )}

      {criteriaAtOpen !== null && (
        <ReportCriteriaSheet
          report={report}
          criteria={criteria}
          onChange={setCriteria}
          reference={reference}
          activeCount={activeCriteriaCount(report, criteria)}
          onClear={() => setCriteria(emptyCriteria())}
          onClose={closeCriteriaSheet}
        />
      )}

      {panelDraft !== null && (
        <Drawer
          title="Generar reporte"
          description="Elige el reporte y acota lo que quieras medir."
          onClose={() => setPanelDraft(null)}
          animated
          footer={
            <>
              <Button
                variant="secondary"
                onClick={() => setPanelDraft((d) => (d === null ? d : { ...d, criteria: emptyCriteria() }))}
              >
                Limpiar
              </Button>
              <Button onClick={applyPanelDraft} isLoading={isGenerating}>
                Generar reporte
              </Button>
            </>
          }
        >
          <ReportFilters
            report={panelDraft.report}
            canAudit={canAudit}
            onSelectReport={(id) => {
              // Cambiar de reporte limpia los criterios: los del anterior podian
              // no existir siquiera en el nuevo, y arrastrar un territorio a un
              // reporte de HCA no acota nada pero deja creer que si.
              setPanelDraft({ report: findReport(id, canAudit), criteria: emptyCriteria() });
            }}
            criteria={panelDraft.criteria}
            onChange={(next) => setPanelDraft((d) => (d === null ? d : { ...d, criteria: next }))}
            reference={reference}
          />
        </Drawer>
      )}
    </div>
  );
}
