import { Check, ChevronsUpDown, Lock, SlidersHorizontal } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "../../../components/ui/Button";
import { Drawer } from "../../../components/ui/Drawer";
import { REPORT_CATALOG, REPORT_FAMILIES, type ReportDefinition } from "../../../types/reports";
import { ReportFilters, type ReferenceData, type ReportCriteria } from "../ReportFilters";

/* ========================================================================== *
 *  Phone controls for Reportes (<= 639px).
 *
 *  On a desktop the side panel holds both decisions at once: which report and
 *  how to narrow it. On a phone that panel is a full-screen sheet with a native
 *  select on top, so changing the report meant: open, pick, scroll, generate.
 *  Here they split: a select-like button opens the catalogue and generates on
 *  tap, and a filter button with its active count opens only the criteria.
 * ========================================================================== */

/** Top row: report picker, criteria and export, all finger-sized. Sticks while the report scrolls. */
export function PhoneReportBar({
  report,
  onOpenPicker,
  activeFilters,
  onOpenFilters,
  exportAction,
}: {
  report: ReportDefinition;
  onOpenPicker: () => void;
  activeFilters: number;
  /** Absent when the report takes no criteria. */
  onOpenFilters?: () => void;
  exportAction?: ReactNode;
}) {
  const family = REPORT_FAMILIES.find((entry) => entry.key === report.family);

  return (
    <div className="sticky top-0 z-10 -mx-1 flex items-stretch gap-2 bg-canvas px-1 pb-2">
      <button
        type="button"
        onClick={onOpenPicker}
        aria-haspopup="dialog"
        aria-label={`Reporte: ${report.name}. Cambiar de reporte`}
        className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 text-left shadow-2xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand-red/25 active:scale-[0.99]"
      >
        <span className="flex min-w-0 flex-1 flex-col py-1">
          {family && (
            <span className="truncate font-heading text-[9.5px] font-semibold uppercase leading-tight tracking-[0.08em] text-faint">
              {family.label}
            </span>
          )}
          <span className="truncate text-[13.5px] font-semibold leading-snug text-ink">{report.name}</span>
        </span>
        <ChevronsUpDown aria-hidden className="size-4 shrink-0 text-zinc-500" />
      </button>

      {onOpenFilters && (
        <button
          type="button"
          onClick={onOpenFilters}
          aria-haspopup="dialog"
          aria-label={activeFilters > 0 ? `Criterios (${activeFilters} activos)` : "Criterios"}
          title="Criterios"
          className={`relative inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border bg-white shadow-2xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand-red/25 active:scale-[0.97] ${
            activeFilters > 0
              ? "border-brand-red/40 text-brand-red"
              : "border-zinc-200 text-zinc-600 hover:border-zinc-300 hover:text-zinc-900"
          }`}
        >
          <SlidersHorizontal aria-hidden className="size-4" />
          {activeFilters > 0 && (
            <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand-red px-1 font-heading text-[10.5px] font-bold leading-none tabular-nums text-white shadow-[0_1px_4px_rgba(228,0,43,0.35)]">
              {activeFilters}
            </span>
          )}
        </button>
      )}

      {exportAction}
    </div>
  );
}

/**
 * The catalogue as a list, grouped by family. A native select hid the
 * descriptions and showed blocked reports as dimmed lines with no reason;
 * here each one says what it measures, and the blocked ones why they wait.
 */
export function ReportPickerSheet({
  current,
  canAudit,
  onPick,
  onClose,
}: {
  current: ReportDefinition;
  canAudit: boolean;
  onPick: (id: string) => void;
  onClose: () => void;
}) {
  const families = REPORT_FAMILIES.filter((family) => family.key !== "auditoria" || canAudit)
    .map((family) => ({
      family,
      entries: REPORT_CATALOG.filter((entry) => entry.family === family.key),
    }))
    .filter((group) => group.entries.length > 0);

  return (
    <Drawer title="Elegir reporte" eyebrow="Reportes" size="md" onClose={onClose}>
      <div className="flex flex-col gap-5">
        {families.map(({ family, entries }) => (
          <section key={family.key} aria-label={family.label} className="flex flex-col gap-1.5">
            <h3 className="font-heading text-[10px] font-bold uppercase tracking-[0.08em] text-faint">
              {family.label}
            </h3>
            <ul className="flex flex-col overflow-hidden rounded-lg border border-line bg-white">
              {entries.map((entry) => {
                const blocked = entry.blockedBy !== null;
                const active = entry.id === current.id;
                return (
                  <li key={entry.id} className="border-b border-line-soft last:border-b-0">
                    <button
                      type="button"
                      disabled={blocked}
                      aria-current={active ? "true" : undefined}
                      onClick={() => onPick(entry.id)}
                      className={`flex min-h-11 w-full items-start gap-2.5 px-3 py-2.5 text-left outline-none transition-colors focus-visible:bg-fill ${
                        blocked ? "cursor-not-allowed" : "cursor-pointer active:bg-fill"
                      } ${active ? "bg-brand-red/[0.04]" : ""}`}
                    >
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span
                          className={`text-[13.5px] leading-snug ${
                            blocked
                              ? "text-faint"
                              : active
                                ? "font-semibold text-brand-red"
                                : "font-medium text-ink"
                          }`}
                        >
                          {entry.name}
                        </span>
                        <span className="text-[12px] leading-snug text-subtle">
                          {blocked ? `Aún no disponible: espera ${entry.blockedBy}.` : entry.description}
                        </span>
                      </span>
                      {active && <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-red" />}
                      {blocked && <Lock aria-hidden className="mt-0.5 size-3.5 shrink-0 text-faint" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </Drawer>
  );
}

/** Criteria of the current report only. Closing the sheet, by any route, regenerates if something changed. */
export function ReportCriteriaSheet({
  report,
  criteria,
  onChange,
  reference,
  activeCount,
  onClear,
  onClose,
}: {
  report: ReportDefinition;
  criteria: ReportCriteria;
  onChange: (criteria: ReportCriteria) => void;
  reference: ReferenceData;
  activeCount: number;
  onClear: () => void;
  onClose: () => void;
}) {
  return (
    <Drawer
      title="Criterios del reporte"
      eyebrow={report.name}
      size="md"
      onClose={onClose}
      footer={({ requestClose }) => (
        <>
          <Button type="button" variant="secondary" disabled={activeCount === 0} onClick={onClear} className="max-sm:h-11">
            Limpiar
          </Button>
          <Button type="button" onClick={requestClose} className="max-sm:h-11">
            Ver reporte
          </Button>
        </>
      )}
    >
      <ReportFilters
        report={report}
        canAudit={false}
        showPicker={false}
        onSelectReport={() => undefined}
        criteria={criteria}
        onChange={onChange}
        reference={reference}
      />
    </Drawer>
  );
}
