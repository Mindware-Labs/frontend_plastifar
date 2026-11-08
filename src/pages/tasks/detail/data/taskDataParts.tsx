import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface TaskCardProps {
  id?: string;
  icon: LucideIcon;
  title: string;
  /** Contenido a la derecha de la cabecera (acción o sello de fecha). */
  aside?: ReactNode;
  children: ReactNode;
}

/** Tarjeta de la pestaña Datos: cabecera con icono y título, cuerpo libre. */
export function TaskCard({ id, icon: Icon, title, aside, children }: TaskCardProps) {
  return (
    <div id={id} className="rounded-card border border-line bg-white shadow-card overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-100 bg-zinc-50/50">
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-zinc-500" />
          <h3 className="font-heading text-[11.5px] font-bold uppercase tracking-wider text-zinc-800">{title}</h3>
        </div>
        {aside}
      </div>
      {children}
    </div>
  );
}

/** Fila etiqueta–valor de las tarjetas; el tamaño de letra lo pone el contenedor. */
export function TaskInfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between py-2">
      <span className="text-zinc-500 font-medium">{label}</span>
      {children}
    </div>
  );
}

/** Tarjeta compacta de las métricas superiores. */
export function TaskMetricTile({ label, aside, children }: { label: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <div className="rounded-card border border-zinc-200/80 bg-white p-3 shadow-2xs">
      <div className="flex items-center justify-between text-zinc-400">
        <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">{label}</span>
        {aside}
      </div>
      {children}
    </div>
  );
}
