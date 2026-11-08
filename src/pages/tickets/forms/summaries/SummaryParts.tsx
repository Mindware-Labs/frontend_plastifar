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
