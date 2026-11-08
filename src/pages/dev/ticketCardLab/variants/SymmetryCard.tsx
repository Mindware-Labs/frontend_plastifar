import { Check, Clock, Lock, Minus, Pause, Slash, Timer, TriangleAlert, type LucideIcon } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { Avatar } from "../../../../components/ui/Avatar";
import { formatActivityDate, formatSlaRemaining } from "../../../../lib/format";
import type { TicketListItemResponse } from "../../../../types/api";
import { clientDotColor } from "../../../tickets/list/ticketListModel";
import { cardButtonProps, cardFrameClass } from "./cardBehavior";
import { CopyCodeButton, type TicketCardVariantProps } from "./variantParts";

type SlaTone = ReturnType<typeof formatSlaRemaining>["tone"];
type Side = "start" | "end";

// Escala ≈×1.125: 10 rótulo · 11 chip · 12.5 dato · 14 título; espaciado en múltiplos de 4: 16 marco · 12 secciones · 4.

/** Geometría única de toda insignia: mismo alto, radio, relleno y cuerpo de letra. */
const CHIP =
  "inline-flex h-5 shrink-0 items-center gap-1 whitespace-nowrap rounded-[6px] border px-1.5 font-heading text-[11px] font-semibold leading-none tabular-nums";

const normalize = (value: string) =>
  value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

const PRIORITY: Record<string, { level: number; bar: string; text: string }> = {
  emergencia: { level: 4, bar: "bg-red-600", text: "font-semibold text-red-700" },
  alta: { level: 3, bar: "bg-amber-500", text: "font-semibold text-amber-800" },
  normal: { level: 2, bar: "bg-zinc-500", text: "font-medium text-ink" },
  baja: { level: 1, bar: "bg-zinc-400", text: "font-medium text-subtle" },
};

const SLA_TEXT: Record<SlaTone, string> = {
  overdue: "font-semibold text-red-700",
  warning: "font-semibold text-amber-800",
  ok: "font-medium text-ink",
  paused: "font-medium text-subtle",
  completed: "font-semibold text-emerald-700",
};

const SLA_MARK: Record<SlaTone, { icon: LucideIcon; className: string }> = {
  overdue: { icon: TriangleAlert, className: "text-red-600" },
  warning: { icon: Timer, className: "text-amber-600" },
  ok: { icon: Timer, className: "text-faint" },
  paused: { icon: Pause, className: "text-faint" },
  completed: { icon: Check, className: "text-emerald-600" },
};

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

/** Parte del plazo de resolución ya consumida (0 a 1); null si no hay compromiso que medir. */
function slaConsumed(t: TicketListItemResponse, tone: SlaTone, text: string): number | null {
  if (!t.resolutionDueAt || text === "Cancelado") return null;
  if (tone === "overdue") return 1;
  const start = new Date(t.createdAt).getTime();
  const due = new Date(t.resolutionDueAt).getTime();
  const end = new Date(t.closedAt ?? t.pausedAt ?? Date.now()).getTime();
  if (!(due > start)) return 1;
  return Math.min(1, Math.max(0, (end - start) / (due - start)));
}

function slaLabel(text: string) {
  if (text === "Sin SLA") return "Sin compromiso";
  if (text === "Cancelado") return "Sin SLA";
  return text;
}

/** El último tramo de la ruta es el que distingue; los superiores quedan en gris y se cortan primero. */
function splitDepartment(path: string | null) {
  if (!path) return null;
  const parts = path.split(" / ");
  return { leaf: parts[parts.length - 1], parent: parts.slice(0, -1).join(" / ") || null };
}

/** El chip del código es el control de selección: al marcarlo se llena de rojo y antepone un check; al pasar el mouse lo insinúa. */
function SelectChip({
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
function StatusBeacon({ status }: { status: string }) {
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

function Cell({ side, label, title, children }: { side: Side; label: string; title: string; children: ReactNode }) {
  const end = side === "end";
  return (
    <div className={`flex min-w-0 flex-col gap-1 ${end ? "items-end text-right" : "items-start"}`} title={title}>
      <span className="h-3 font-heading text-[10px] font-bold uppercase leading-3 tracking-[0.08em] text-faint">{label}</span>
      <div className={`flex h-5 w-full min-w-0 items-center gap-1.5 ${end ? "justify-end" : ""}`}>{children}</div>
    </div>
  );
}

/** Dos columnas iguales y el filete como columna propia de 1 px: el eje queda en el centro exacto. */
function MirrorRow({ start, end }: { start: ReactNode; end: ReactNode }) {
  return (
    <div className="grid h-11 grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)] items-center gap-x-3">
      {start}
      <span aria-hidden className="h-6 w-px bg-line" />
      {end}
    </div>
  );
}

/** Cliente en un bloque con fondo y tres columnas espejo: rótulo a un lado, código al otro y el nombre centrado. */
function ClientBlock({ client, code }: { client: string | null; code: string | null }) {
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
function FitParts({ parts }: { parts: FitPart[] }) {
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

function PriorityMeter({ level, bar }: { level: number; bar: string }) {
  return (
    <span aria-hidden className="flex shrink-0 items-center gap-[2px]">
      {[1, 2, 3, 4].map((step) => (
        <span key={step} className={`h-2.5 w-[3px] rounded-full ${step <= level ? bar : "bg-zinc-200"}`} />
      ))}
    </span>
  );
}

/** Propuesta C: dos rieles y un eje; lo largo va de riel a riel y lo breve en pares espejo. */
export function SymmetryCard({ ticket: t, checked, department, onToggleSelect, onOpen }: TicketCardVariantProps) {
  const sla = formatSlaRemaining(t.resolutionDueAt, Boolean(t.pausedAt), t.status, t.closedAt);
  const consumed = slaConsumed(t, sla.tone, sla.text);
  const noSla = sla.text === "Sin SLA" || sla.text === "Cancelado";
  const SlaIcon = noSla ? Minus : SLA_MARK[sla.tone].icon;
  const activity = formatActivityDate(t.lastActivityAt);
  const client = t.clientName && t.clientName !== "Sin cliente" ? t.clientName : null;
  const clientCode = t.clientCode && t.clientCode !== "-" ? t.clientCode : null;
  const topic = t.topicName?.trim() ? t.topicName : null;
  const dept = splitDepartment(department);
  const priority = PRIORITY[normalize(t.priority)] ?? PRIORITY.normal;
  const readOnly = t.accessLevel === "readOnly";

  return (
    <article
      {...cardButtonProps(t, onOpen)}
      onClick={(event) => (event.ctrlKey || event.metaKey ? onToggleSelect(t.id) : onOpen(t.id))}
      data-checked={checked || undefined}
      className={`group relative flex h-full min-w-0 flex-col rounded-card border bg-white p-4 outline-none transition-[border-color,box-shadow] duration-200 hover:shadow-[0_1px_2px_rgba(35,35,43,0.04),0_16px_36px_-18px_rgba(35,35,43,0.2)] ${cardFrameClass(checked)}`}
    >
      <header className="flex h-6 items-center justify-between gap-3">
        <span className="flex min-w-0 items-center gap-1.5">
          <SelectChip number={t.number} checked={checked} readOnly={readOnly} onToggle={() => onToggleSelect(t.id)} />
          <CopyCodeButton number={t.number} />
        </span>
        <StatusBeacon status={t.status} />
      </header>

      <h3
        title={t.subject}
        className="mt-3 h-5 truncate text-center font-heading text-[15px] font-bold leading-5 tracking-[-0.015em] text-ink transition-colors duration-200 group-hover:text-brand-red"
      >
        {t.subject}
      </h3>

      <div className="mt-3 divide-y divide-line-soft border-y border-line">
        <ClientBlock client={client} code={clientCode} />

        <MirrorRow
          start={
            <Cell side="start" label="Departamento" title={department ?? "Sin departamento"}>
              {dept ? (
                <FitParts
                  parts={[
                    { text: dept.leaf, className: "font-medium text-ink" },
                    ...(dept.parent ? [{ text: dept.parent, className: "text-faint" }] : []),
                  ]}
                />
              ) : (
                <span className="text-[12.5px] leading-5 text-faint">Sin departamento</span>
              )}
            </Cell>
          }
          end={
            <Cell side="end" label="Motivo" title={topic ?? "Sin motivo"}>
              <span className={`min-w-0 truncate text-[12.5px] leading-5 ${topic ? "font-medium text-ink" : "text-faint"}`}>
                {topic ?? "Sin motivo"}
              </span>
            </Cell>
          }
        />

        <MirrorRow
          start={
            <Cell side="start" label="Prioridad" title={`Prioridad ${t.priority.toLowerCase()}`}>
              <PriorityMeter level={priority.level} bar={priority.bar} />
              <span className={`truncate text-[12.5px] leading-5 ${priority.text}`}>{t.priority}</span>
            </Cell>
          }
          end={
            <Cell
              side="end"
              label="Compromiso"
              title={`Compromiso SLA: ${slaLabel(sla.text)}${consumed === null ? "" : ` · consumido el ${Math.round(consumed * 100)} % del plazo`}`}
            >
              <span
                className={`min-w-0 truncate text-[12.5px] leading-5 tabular-nums ${noSla ? "font-medium text-faint" : SLA_TEXT[sla.tone]}`}
              >
                {slaLabel(sla.text)}
              </span>
              <SlaIcon aria-hidden className={`size-3.5 shrink-0 ${noSla ? "text-faint" : SLA_MARK[sla.tone].className}`} strokeWidth={2.25} />
            </Cell>
          }
        />
      </div>

      <footer className="mt-auto flex items-center justify-between gap-3 pt-3">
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
    </article>
  );
}
