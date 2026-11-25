import type { ReactNode } from "react";

interface PhoneListShellProps {
  /** Fila superior fija: hamburguesa, búsqueda y filtros. */
  controls: ReactNode;
  header: ReactNode;
  /** Etiquetas de estado, altas para el dedo. */
  summary?: ReactNode;
  notices?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** Estructura de un listado en teléfono: la fila superior queda fija y debajo se desplazan cabecera, etiquetas y tarjetas. */
export function PhoneListShell({ controls, header, summary, notices, className = "", children }: PhoneListShellProps) {
  return (
    <div className={`flex h-full min-h-0 flex-col ${className}`}>
      <div className="shrink-0 py-2.5">{controls}</div>
      <div className="-mx-3 min-h-0 flex-1 overflow-y-auto px-3 pb-8">
        {header}
        {summary && <div className="mb-3">{summary}</div>}
        {notices}
        {children}
      </div>
    </div>
  );
}
