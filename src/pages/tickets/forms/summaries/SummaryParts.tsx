import { FileText } from "lucide-react";
import type { ReactNode } from "react";

/** Tarjeta de cifra del resumen ejecutivo: rótulo en versalitas y el contenido debajo. */
export function SummaryKpi({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/60 p-3.5">
      <span className="font-heading text-[10px] font-bold uppercase tracking-wider text-zinc-400">{label}</span>
      {children}
    </div>
  );
}

/** Bloque de texto libre (descripción, comentarios, nota) que respeta los saltos de línea. */
export function SummaryTextCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-2xs">
      <div className="flex items-center gap-2 border-b border-zinc-100 pb-2 font-heading text-[11px] font-bold uppercase tracking-wider text-zinc-500">
        <FileText className="size-3.5 text-zinc-400" />
        <span>{title}</span>
      </div>
      <p className="mt-2.5 whitespace-pre-wrap text-xs leading-relaxed text-zinc-800">{children}</p>
    </div>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h4 className="font-heading text-xs font-bold uppercase tracking-wider text-zinc-700">{children}</h4>;
}

export function FormCodeMark({ code, className = "" }: { code: string; className?: string }) {
  return <span className={`font-mono text-[10px] text-zinc-400 font-bold ${className}`.trim()}>{code}</span>;
}

interface SummarySectionProps {
  heading: ReactNode;
  aside?: ReactNode;
  /** El retiro no lleva sombra; el resto sí. */
  shadow?: boolean;
  headerClassName?: string;
  children: ReactNode;
}

/** Sección con cabecera gris (título a la izquierda, resumen a la derecha) y cuerpo de tabla o lista. */
export function SummarySection({ heading, aside, shadow = true, headerClassName, children }: SummarySectionProps) {
  return (
    <div className={`overflow-hidden rounded-xl border border-zinc-200 bg-white${shadow ? " shadow-2xs" : ""}`}>
      <div
        className={`flex items-center justify-between border-b border-zinc-200/80 bg-zinc-50/60 px-4 py-2.5${
          headerClassName ? ` ${headerClassName}` : ""
        }`}
      >
        {heading}
        {aside}
      </div>
      {children}
    </div>
  );
}

export const SUMMARY_THEAD_CLASS = "border-b border-zinc-200/80 bg-zinc-50/80 text-[10.5px] font-bold uppercase text-zinc-500";

/** Tabla de resumen: en teléfono cada fila pasa a tarjeta y cada celda lleva la etiqueta de su columna delante. */
export function SummaryTable({
  head,
  children,
  foot,
  tableClassName = "text-xs",
  theadClassName = SUMMARY_THEAD_CLASS,
  tbodyClassName = "divide-y divide-zinc-100 text-zinc-700",
}: {
  head: ReactNode;
  children: ReactNode;
  /** Fila de totales al pie; en teléfono queda como un renglón más. */
  foot?: ReactNode;
  tableClassName?: string;
  theadClassName?: string;
  tbodyClassName?: string;
}) {
  return (
    <div className="overflow-x-auto">
      <table className={`w-full text-left ${tableClassName} max-sm:block`}>
        <thead className={`${theadClassName} max-sm:hidden`}>{head}</thead>
        <tbody className={`${tbodyClassName} max-sm:block`}>{children}</tbody>
        {foot && <tfoot className="max-sm:block">{foot}</tfoot>}
      </table>
    </div>
  );
}

export function SummaryRow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <tr
      className={`transition-colors hover:bg-zinc-50/50 max-sm:flex max-sm:flex-col max-sm:gap-1.5 max-sm:px-3.5 max-sm:py-3 ${className}`.trim()}
    >
      {children}
    </tr>
  );
}

interface SummaryCellProps {
  /** Etiqueta de la columna: se muestra delante del valor en teléfono. */
  label: string;
  /** Celda principal (nombre del producto, acción…): en teléfono va primero y sin etiqueta. */
  primary?: boolean;
  right?: boolean;
  className?: string;
  children: ReactNode;
}

export function SummaryCell({ label, primary = false, right = false, className = "", children }: SummaryCellProps) {
  const phoneLayout = primary
    ? "max-sm:order-first max-sm:block max-sm:p-0"
    : "max-sm:flex max-sm:items-baseline max-sm:justify-between max-sm:gap-4 max-sm:p-0 max-sm:before:shrink-0 max-sm:before:text-[10px] max-sm:before:font-bold max-sm:before:uppercase max-sm:before:tracking-wider max-sm:before:text-zinc-400 max-sm:before:content-[attr(data-label)]";

  return (
    <td data-label={label} className={`p-3 ${right ? "text-right" : ""} ${phoneLayout} ${className}`.replace(/\s+/g, " ").trim()}>
      <div className={primary ? "" : "max-sm:min-w-0 max-sm:text-right"}>{children}</div>
    </td>
  );
}
