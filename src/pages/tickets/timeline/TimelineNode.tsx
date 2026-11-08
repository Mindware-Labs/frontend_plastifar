import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "../../../components/ui/Badge";
import { formatDateTime } from "../../../lib/format";
import { formatTimeOnly, type BadgeTone } from "./timelineModel";

interface TimelineNodeProps {
  nodeStyle: string;
  icon: ReactNode;
  cardClass: string;
  children: ReactNode;
}

/** Registro sobre el riel vertical: nodo con icono a la izquierda y tarjeta a la derecha. */
export function TimelineNode({ nodeStyle, icon, cardClass, children }: TimelineNodeProps) {
  return (
    <li className="group relative pb-5 pl-11 last:pb-0">
      <span aria-hidden className="absolute left-[15px] top-4 -bottom-4 w-[2px] bg-zinc-200/80 group-last:hidden" />
      <span
        aria-hidden
        className={`absolute left-0 top-1.5 z-10 flex size-[32px] items-center justify-center rounded-full border-2 ring-4 ring-white shadow-2xs transition-transform group-hover:scale-105 ${nodeStyle}`}
      >
        {icon}
      </span>
      <div className={`rounded-xl border p-3.5 shadow-2xs transition-all hover:shadow-xs ${cardClass}`}>{children}</div>
    </li>
  );
}

interface TimelineNodeHeaderProps {
  stepNumber: number;
  name: string;
  badgeTone: BadgeTone;
  badgeLabel: string;
  createdAt: string;
  /** Texto tras la etiqueta, p. ej. quién registró el origen. */
  extra?: ReactNode;
}

/** Paso, autor, etiqueta y hora del registro. */
export function TimelineNodeHeader({ stepNumber, name, badgeTone, badgeLabel, createdAt, extra }: TimelineNodeHeaderProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
        <span className="font-mono text-[10px] font-bold text-zinc-500 bg-zinc-100 border border-zinc-200/80 px-1.5 py-0.5 rounded">
          #{stepNumber}
        </span>
        <span className="font-heading text-[12.5px] font-bold text-zinc-900 truncate">{name}</span>
        <Badge tone={badgeTone} className="text-[10px] px-1.5 py-0.5">
          {badgeLabel}
        </Badge>
        {extra}
      </div>
      <time
        dateTime={createdAt}
        className="shrink-0 font-heading text-[11px] font-semibold tabular-nums text-zinc-400"
        title={formatDateTime(createdAt)}
      >
        {formatTimeOnly(createdAt)}
      </time>
    </div>
  );
}

interface ValueTransitionProps {
  label: string;
  from: string | null;
  to: string | null;
  /** Colores del valor nuevo. */
  toClassName: string;
}

/** Valor anterior tachado, flecha y valor nuevo. */
export function ValueTransition({ label, from, to, toClassName }: ValueTransitionProps) {
  return (
    <div className="mt-2.5 flex flex-wrap items-center gap-2">
      <span className="text-[11.5px] font-medium text-zinc-500">{label}</span>
      {from && (
        <span className="rounded-md border border-zinc-200 bg-zinc-100 px-2 py-0.5 font-heading text-[11px] font-medium text-zinc-600 line-through opacity-75">
          {from}
        </span>
      )}
      <ArrowRight className="size-3 text-zinc-400" />
      {to && <span className={`rounded-md border px-2 py-0.5 font-heading text-[11px] font-bold ${toClassName}`}>{to}</span>}
    </div>
  );
}
