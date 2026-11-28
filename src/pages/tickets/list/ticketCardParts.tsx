import { Check, Clock, Lock, MapPin, Slash, type LucideIcon } from "lucide-react";
import { useState, type CSSProperties, type ReactNode } from "react";
import { Avatar } from "../../../components/ui/Avatar";
import { copyText } from "../../../lib/clipboard";
import type { TicketListItemResponse } from "../../../types/api";
import { CHIP, TILE_TONE, normalize } from "./ticketCardModel";
import { clientDotColor } from "./ticketListModel";

type Side = "start" | "end";

interface Lifecycle {
  label: string;
  chip: string;
  /** Canal RGB del brillo; null en los estados terminales neutros, que no brillan. */
  glow: string | null;
  dot?: string;
  icon?: LucideIcon;
  iconClass?: string;
}

/** Los estados vivos llevan punto con halo; los terminales, icono. Solo los vivos laten al pasar el mouse. */
function lifecycle(status: string): Lifecycle {
  switch (normalize(status)) {
    case "abierto":
      return { label: "Abierto", chip: "border-emerald-200/80 text-emerald-800", glow: "16 185 129", dot: "bg-emerald-500" };
    case "en espera":
    case "en espera del cliente":
      return { label: "En espera", chip: "border-amber-200/80 text-amber-800", glow: "245 158 11", dot: "bg-amber-500" };
    case "reenvio de producto":
      return { label: "Reenvío", chip: "border-blue-200/80 text-blue-800", glow: "59 130 246", dot: "bg-blue-500" };
    case "solucionado":
    case "solucionada":
      return {
        label: "Solucionado",
        chip: "border-emerald-200/80 text-emerald-800",
        glow: "16 185 129",
        icon: Check,
        iconClass: "text-emerald-600",
      };
    case "cerrado":
      return { label: "Cerrado", chip: "border-line bg-fill text-zinc-600", glow: null, icon: Lock, iconClass: "text-zinc-400" };
    case "cancelado":
      return { label: "Cancelado", chip: "border-line bg-fill text-zinc-600", glow: null, icon: Slash, iconClass: "text-zinc-400" };
    default:
      return { label: status, chip: "border-line bg-white text-zinc-700", glow: null, dot: "bg-zinc-300" };
  }
}

/** El chip del código es el control de selección: al marcarlo se llena de rojo y antepone un check; al pasar el mouse lo insinúa. */
export function SelectChip({
  number,
  checked,
  readOnly,
  onToggle,
  large = false,
}: {
  number: string;
  checked: boolean;
  readOnly: boolean;
  onToggle: () => void;
  /** Objetivo táctil mayor para la tarjeta de teléfono. */
  large?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={`Seleccionar ${number}`}
      title={`${number}${readOnly ? " · solo lectura" : ""} · ${checked ? "clic para quitar" : "clic para seleccionar"}, doble clic para copiar`}
      onClick={(event) => {
        event.stopPropagation();
        onToggle();
      }}
      onDoubleClick={(event) => {
        // Los dos clics ya alternaron la selección dos veces: queda como estaba.
        event.stopPropagation();
        void copyText(number).then((done) => {
          if (!done) return;
          setCopied(true);
          setTimeout(() => setCopied(false), 1400);
        });
      }}
      className={`group/chip inline-flex ${
        // Large (phone cards): the 28 px chip gets an invisible 40 px-tall hit area on phones.
        large
          ? "h-7 px-2 text-[12px] max-sm:relative max-sm:before:absolute max-sm:before:-inset-x-1 max-sm:before:-inset-y-1.5"
          : "h-5 px-1.5 text-[11px]"
      } min-w-0 shrink-0 items-center whitespace-nowrap rounded-[6px] border font-heading font-semibold leading-none tabular-nums outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-brand-red/25 active:scale-[0.97] ${
        checked ? "border-brand-red bg-brand-red text-white" : "border-line bg-canvas text-subtle hover:border-zinc-300 hover:bg-white hover:text-ink"
      }`}
    >
      <span
        aria-hidden
        className={`flex items-center justify-center overflow-hidden transition-[width,margin,opacity] duration-150 ${
          checked ? "mr-1 w-3 opacity-100" : "mr-0 w-0 opacity-0 group-hover/chip:mr-1 group-hover/chip:w-3 group-hover/chip:opacity-100"
        }`}
      >
        <Check className={`size-3 ${checked ? "animate-plf-apple-pop" : ""}`} strokeWidth={3} />
      </span>
      {readOnly && <Lock aria-label="Solo lectura" className={`mr-1 size-2.5 ${checked ? "text-white/80" : "text-faint"}`} strokeWidth={2.5} />}
      {copied ? "Copiado" : number}
    </button>
  );
}

/** Micro-insignia de ciclo de vida: tinte que nace del punto, como una luz interior. */
export function StatusBeacon({ status }: { status: string }) {
  const state = lifecycle(status);
  const Icon = state.icon;
  const glowStyle: CSSProperties | undefined = state.glow
    ? {
        backgroundImage: `radial-gradient(130% 160% at 10px 50%, rgb(${state.glow} / 0.2), rgb(${state.glow} / 0.04) 70%)`,
        boxShadow: `inset 0 0 6px rgb(${state.glow} / 0.12)`,
      }
    : undefined;

  return (
    <span title={status} className={`${CHIP} ${state.chip}`} style={glowStyle}>
      <span aria-hidden className="relative flex size-3 items-center justify-center">
        {Icon ? (
          <Icon className={`size-3 ${state.iconClass}`} strokeWidth={2.5} />
        ) : (
          <>
            <span
              className={`absolute inset-0.5 rounded-full opacity-0 [--animate-ping:ping_2.4s_cubic-bezier(0,0,0.2,1)_infinite] group-hover:animate-ping group-hover:opacity-50 group-focus-visible:animate-ping group-focus-visible:opacity-50 motion-reduce:animate-none! ${state.dot}`}
            />
            <span
              className={`relative size-1.5 rounded-full ${state.dot}`}
              style={state.glow ? { boxShadow: `0 0 0 2px rgb(${state.glow} / 0.16), 0 0 6px rgb(${state.glow} / 0.6)` } : undefined}
            />
          </>
        )}
      </span>
      {state.label}
    </span>
  );
}

/** Mosaico espejo (el tono solo se enciende cuando algo pide atención): la medalla con el icono queda en el borde exterior y el texto se alinea hacia el eje central. */
export function Tile({
  side,
  label,
  title,
  medal,
  tone = "none",
  empty = false,
  children,
}: {
  side: Side;
  label: string;
  title: string;
  medal: ReactNode;
  tone?: keyof typeof TILE_TONE;
  /** Sin dato: la medalla pasa a filete punteado, como el avatar de «Sin asignar». */
  empty?: boolean;
  children: ReactNode;
}) {
  const end = side === "end";
  return (
    <div
      title={title}
      className={`flex h-12 min-w-0 items-center gap-2.5 rounded-edge px-2.5 ring-1 ring-inset transition-colors duration-200 ${TILE_TONE[tone]} ${end ? "flex-row-reverse text-right" : ""}`}
    >
      <span aria-hidden className={`flex size-7 shrink-0 items-center justify-center rounded-[8px] ${
          empty ? "border border-dashed border-zinc-300" : "bg-white shadow-[0_1px_1px_rgba(35,35,43,0.05)] ring-1 ring-inset ring-line"
        }`}>
        {medal}
      </span>
      <div className={`flex min-w-0 flex-1 flex-col gap-0.5 ${end ? "items-end" : "items-start"}`}>
        <span className="h-3 font-heading text-[10px] font-bold uppercase leading-3 tracking-[0.08em] text-faint">{label}</span>
        <div className={`flex h-5 w-full min-w-0 items-center ${end ? "justify-end" : ""}`}>{children}</div>
      </div>
    </div>
  );
}

/** Cliente en un bloque con fondo y tres columnas espejo: rótulo a un lado, código al otro y el nombre centrado. */
export function ClientBlock({ client, code }: { client: string | null; code: string | null }) {
  return (
    <div className="flex h-9 items-center" title={client ? `Cliente: ${client}${code ? ` (#${code})` : ""}` : "Sin cliente asignado"}>
      <div className="grid h-9 w-full grid-cols-[6.5rem_minmax(0,1fr)_6.5rem] items-center gap-2 rounded-edge bg-canvas/80 px-2.5 ring-1 ring-inset ring-line-soft">
        <span className="font-heading text-[10px] font-bold uppercase leading-3 tracking-[0.08em] text-faint">Cliente</span>
        <span className="flex min-w-0 items-center justify-center gap-1.5">
          <span aria-hidden className={`size-1.5 shrink-0 rounded-full ${client ? clientDotColor(client) : "bg-zinc-300"}`} />
          <span className={`truncate text-[12.5px] leading-5 ${client ? "font-medium text-ink" : "text-faint"}`}>
            {client ?? "Sin cliente asignado"}
          </span>
          <span aria-hidden className="size-1.5 shrink-0" />
        </span>
        <span className="flex justify-end">{code && <span className={`${CHIP} border-line bg-white text-subtle`}>{code}</span>}</span>
      </div>
    </div>
  );
}

interface FitPart {
  text: string;
  className: string;
}

/** Piezas enteras o ninguna: la que no cabe salta a una segunda línea oculta en vez de cortarse a la mitad. */
export function FitParts({ parts }: { parts: FitPart[] }) {
  const [first, ...rest] = parts;
  return (
    <span className="flex h-5 min-w-0 flex-1 flex-wrap items-center overflow-hidden text-[12px] leading-5">
      <span className={`max-w-full truncate ${first.className}`}>{first.text}</span>
      {rest.map((part, i) => (
        <span key={i} className={`whitespace-nowrap ${part.className}`}>
          <span aria-hidden className="px-1.5 text-zinc-300">
            ·
          </span>
          {part.text}
        </span>
      ))}
    </span>
  );
}

export function PriorityMeter({ level, bar }: { level: number; bar: string }) {
  return (
    <span aria-hidden className="flex shrink-0 items-center gap-[2px]">
      {[1, 2, 3, 4].map((step) => (
        <span key={step} className={`h-2.5 w-[3px] rounded-full ${step <= level ? bar : "bg-zinc-200"}`} />
      ))}
    </span>
  );
}

/** Sede del departamento: rótulo discreto en el eje exacto de la cabecera: la cabecera es una rejilla 1fr·auto·1fr. */
export function SedeTag({ sede }: { sede: string }) {
  return (
    <span title={`Sede: ${sede}`} className="flex min-w-0 items-center justify-center gap-1 text-[11px] font-medium leading-5 text-subtle">
      <MapPin aria-hidden className="size-3 shrink-0 text-faint" strokeWidth={2.25} />
      <span className="truncate">{sede}</span>
    </span>
  );
}

/** Pie de la tarjeta: a quién está asignado y cuándo hubo la última actividad. */
export function TicketCardFooter({
  ticket: t,
  activity,
  className = "",
}: {
  ticket: Pick<TicketListItemResponse, "assignedStaffId" | "assignedStaffName">;
  activity: { compact: string; full: string };
  className?: string;
}) {
  return (
    <footer className={`flex items-center justify-between gap-3 ${className}`}>
      {t.assignedStaffName && t.assignedStaffId !== null ? (
        <span className="flex h-6 min-w-0 items-center gap-2" title={`Asignado a ${t.assignedStaffName}`}>
          <Avatar name={t.assignedStaffName} seed={t.assignedStaffId} size={20} />
          <span className="truncate text-[12px] font-medium text-zinc-800">{t.assignedStaffName}</span>
        </span>
      ) : (
        <span className="flex h-6 min-w-0 items-center gap-2 text-[12px] text-faint">
          <span aria-hidden className="size-5 shrink-0 rounded-full border border-dashed border-zinc-300" />
          Sin asignar
        </span>
      )}
      <span
        className="flex h-6 shrink-0 items-center gap-2 whitespace-nowrap text-[12px] font-medium tabular-nums text-subtle"
        title={`Última actividad: ${activity.full}`}
      >
        {activity.compact}
        <span aria-hidden className="flex size-5 items-center justify-center rounded-full bg-fill text-faint">
          <Clock className="size-3" strokeWidth={2.25} />
        </span>
      </span>
    </footer>
  );
}
