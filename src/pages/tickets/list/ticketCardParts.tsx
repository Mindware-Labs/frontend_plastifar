import type { ReactNode } from "react";
import { formatTicketProductsSummary } from "../../../lib/ticketProducts";
import type { TicketProductResponse } from "../../../types/api";

/** Eje compartido de las tres franjas de hecho. Cabe «Productos» en versalitas de 10px. */
const FACT_ROW_CLASS = "grid h-7 grid-cols-[5.75rem_minmax(0,1fr)] items-center gap-2 px-3";

export function CodeBadge({ children }: { children: string }) {
  return (
    <span className="shrink-0 rounded border border-line bg-white px-1.5 py-0.5 font-heading text-[10px] font-bold leading-none tabular-nums text-subtle">
      {children}
    </span>
  );
}

/** Franja de la tarjeta: marca y rótulo a la izquierda, valor a la derecha. */
export function FactRow({
  mark,
  label,
  title,
  children,
}: {
  mark: ReactNode;
  label: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className={FACT_ROW_CLASS} title={title}>
      <div className="flex items-center gap-1.5 text-faint">
        <span className="flex size-3 shrink-0 items-center justify-center">{mark}</span>
        <span className="whitespace-nowrap font-heading text-[10px] font-bold uppercase leading-none tracking-[0.06em]">
          {label}
        </span>
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/**
 * La fila repite el gesto del cliente: el nombre ocupa el espacio y el código
 * se queda entero a la derecha. Si hay más de uno, el recuento acompaña al código
 * y el título de la fila enumera el resto, sin partir nombres a la mitad.
 */
export function ProductValue({ products }: { products: TicketProductResponse[] | undefined }) {
  const list = products ?? [];
  const summary = formatTicketProductsSummary(list);

  if (list.length === 0) {
    return <span className="block truncate text-[12px] font-normal leading-[16px] text-faint">Sin productos</span>;
  }

  const [first, ...rest] = list;
  const extraLabel =
    rest.length > 0 ? `${rest.length} ${rest.length === 1 ? "producto más" : "productos más"}. ${summary ?? ""}` : undefined;

  return (
    <span className="flex min-w-0 items-center justify-between gap-2">
      <span className="truncate text-[12px] font-medium leading-[16px] text-ink">{first.productName}</span>
      <span className="flex shrink-0 items-center gap-1">
        {rest.length > 0 && (
          <span title={summary ?? undefined} aria-label={extraLabel}>
            <CodeBadge>{`+${rest.length}`}</CodeBadge>
          </span>
        )}
        {first.productCode ? <CodeBadge>{first.productCode}</CodeBadge> : null}
      </span>
    </span>
  );
}
