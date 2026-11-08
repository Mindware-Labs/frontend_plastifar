import { Check, Copy, Lock, Slash, type LucideIcon } from "lucide-react";
import { useState, type CSSProperties, type ReactNode } from "react";
import { CHIP, normalize } from "./ticketCardModel";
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

export function CopyCodeButton({ number }: { number: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      title={copied ? "Código copiado" : `Copiar código ${number}`}
      aria-label={`Copiar código ${number}`}
      onClick={(event) => {
        event.stopPropagation();
        void navigator.clipboard.writeText(number);
        setCopied(true);
        setTimeout(() => setCopied(false), 1400);
      }}
      className="inline-flex size-5 shrink-0 items-center justify-center rounded text-faint opacity-0 transition-opacity hover:bg-canvas hover:text-ink focus-visible:opacity-100 group-hover:opacity-100"
    >
      {copied ? <Check className="size-3 text-emerald-600" /> : <Copy className="size-3" />}
    </button>
  );
}

/** El chip del código es el control de selección: al marcarlo se llena de rojo y antepone un check; al pasar el mouse lo insinúa. */
export function SelectChip({
  number,
  checked,
  readOnly,
  onToggle,
}: {
  number: string;
  checked: boolean;
  readOnly: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={`Seleccionar ${number}`}
      title={checked ? `${number} · seleccionado. Clic para quitar` : `${number}${readOnly ? " · solo lectura" : ""}. Clic para seleccionar`}
      onClick={(event) => {
        event.stopPropagation();
        onToggle();
      }}
      className={`group/chip inline-flex h-5 min-w-0 shrink-0 items-center whitespace-nowrap rounded-[6px] border px-1.5 font-heading text-[11px] font-semibold leading-none tabular-nums outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-brand-red/25 active:scale-[0.97] ${
        checked ? "border-brand-red bg-brand-red text-white" : "border-line bg-canvas text-subtle hover:border-zinc-300 hover:bg-white hover:text-ink"
      }`}
    >
      <span
        aria-hidden
        className={`flex items-center justify-center overflow-hidden transition-[width,margin,opacity] duration-150 ${
          checked ? "mr-1 w-3 opacity-100" : "mr-0 w-0 opacity-0 group-hover/chip:mr-1 group-hover/chip:w-3 group-hover/chip:opacity-100"
        }`}
      >
        <Check className="size-3" strokeWidth={3} />
      </span>
      {readOnly && <Lock aria-label="Solo lectura" className={`mr-1 size-2.5 ${checked ? "text-white/80" : "text-faint"}`} strokeWidth={2.5} />}
      {number}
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

export function Cell({ side, label, title, children }: { side: Side; label: string; title: string; children: ReactNode }) {
  const end = side === "end";
  return (
    <div className={`flex min-w-0 flex-col gap-1 ${end ? "items-end text-right" : "items-start"}`} title={title}>
      <span className="h-3 font-heading text-[10px] font-bold uppercase leading-3 tracking-[0.08em] text-faint">{label}</span>
      <div className={`flex h-5 w-full min-w-0 items-center gap-1.5 ${end ? "justify-end" : ""}`}>{children}</div>
    </div>
  );
}

/** Dos columnas iguales y el filete como columna propia de 1 px: el eje queda en el centro exacto. */
export function MirrorRow({ start, end }: { start: ReactNode; end: ReactNode }) {
  return (
    <div className="grid h-11 grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)] items-center gap-x-3">
      {start}
      <span aria-hidden className="h-6 w-px bg-line" />
      {end}
    </div>
  );
}

/** Cliente en un bloque con fondo y tres columnas espejo: rótulo a un lado, código al otro y el nombre centrado. */
export function ClientBlock({ client, code }: { client: string | null; code: string | null }) {
  return (
    <div className="flex h-11 items-center py-1.5" title={client ? `Cliente: ${client}${code ? ` (#${code})` : ""}` : "Sin cliente asignado"}>
      <div className="grid h-8 w-full grid-cols-[4.5rem_minmax(0,1fr)_4.5rem] items-center gap-2 rounded-edge bg-canvas/80 px-2.5 ring-1 ring-inset ring-line-soft">
        <span className="font-heading text-[10px] font-bold uppercase leading-3 tracking-[0.08em] text-faint">Cliente</span>
        <span className="flex min-w-0 items-center justify-center gap-1.5">
          <span aria-hidden className={`size-1.5 shrink-0 rounded-full ${client ? clientDotColor(client) : "bg-zinc-300"}`} />
          <span className={`truncate text-[12.5px] leading-5 ${client ? "font-semibold text-ink" : "text-faint"}`}>
            {client ?? "Sin cliente asignado"}
          </span>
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
    <span className="flex h-5 min-w-0 flex-1 flex-wrap items-center overflow-hidden text-[12.5px] leading-5">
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
