import type { ReactNode } from "react";
import { useConfigNoticeReceipt } from "../../../hooks/useNoticeReceipts";

// Piezas comunes a los resultados de reportes.

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-8 text-center text-[13.5px] text-faint">{children}</p>;
}

/** Aviso de alcance del reporte: toast, no banner en la página. */
export function ReportScopeNotice({ action, detail }: { action: string; detail: string }) {
  useConfigNoticeReceipt(true, action, "Alcance del reporte", detail);
  return null;
}

export interface MetricCardItem {
  key: string;
  title: ReactNode;
  /** Right side of the title row: the figure that answers the row at a glance. */
  aside?: ReactNode;
  /** `wide` spans both columns: free text such as a subject or a note. */
  metrics: { label: string; value: ReactNode; wide?: boolean }[];
  /** Totals row: tinted so it reads as the sum, not one more entry. */
  total?: boolean;
}

/**
 * Phone version of a report table: one card per row, the first column as its
 * title and the rest as label/value pairs. A six-column ledger squeezed to 360px
 * either clips or scrolls sideways; stacked, every figure keeps its label.
 * `bare` drops the card surface when a Board already draws one.
 */
export function MetricCardList({
  items,
  label,
  bare = false,
  className = "",
}: {
  items: MetricCardItem[];
  label?: string;
  bare?: boolean;
  className?: string;
}) {
  return (
    <ul
      aria-label={label}
      className={`flex flex-col divide-y divide-line-soft ${
        bare ? "" : "overflow-hidden rounded-card border border-line bg-white shadow-card"
      } ${className}`.trim()}
    >
      {items.map((item) => (
        <li key={item.key} className={`min-w-0 px-4 py-3 ${item.total ? "bg-fill/60" : ""}`}>
          <div className="flex min-w-0 items-start justify-between gap-3">
            <div
              className={`min-w-0 flex-1 break-words text-[13.5px] leading-snug ${
                item.total ? "font-semibold text-ink" : "font-medium text-ink"
              }`}
            >
              {item.title}
            </div>
            {item.aside !== undefined && (
              <div className="shrink-0 text-right text-[13.5px] font-semibold tabular-nums text-ink">
                {item.aside}
              </div>
            )}
          </div>
          {item.metrics.length > 0 && (
            <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5">
              {item.metrics.map((metric) => (
                <div key={metric.label} className={`flex min-w-0 flex-col ${metric.wide ? "col-span-2" : ""}`}>
                  <dt className="break-words font-heading text-[10px] font-semibold uppercase tracking-[0.06em] text-faint">
                    {metric.label}
                  </dt>
                  <dd className="min-w-0 break-words text-[13px] tabular-nums text-brand-gray">
                    {metric.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Stat-tile grid: 2-up on phones, an odd last tile spans the row instead of leaving a hole. */
export const TILE_GRID_PHONE = "max-sm:[&>*:last-child:nth-child(odd)]:col-span-2";

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h3 className="mb-2 mt-6 font-heading text-[13px] font-semibold tracking-[-0.01em] text-ink">
      {children}
    </h3>
  );
}
