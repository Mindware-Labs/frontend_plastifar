import {
  ArrowUpRight,
  Building2,
  Check,
  Clock,
  Lock,
  Minus,
  Package,
  Pause,
  Slash,
  Timer,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { Avatar } from "../../../../components/ui/Avatar";
import { SelectBox } from "../../../../components/ui/SelectBox";
import { formatActivityDate, formatSlaRemaining } from "../../../../lib/format";
import { formatTicketProductsSummary } from "../../../../lib/ticketProducts";
import type { TicketListItemResponse } from "../../../../types/api";
import { clientDotColor } from "../../../tickets/list/ticketListModel";
import { cardButtonProps } from "./cardBehavior";
import { CopyCodeButton, type TicketCardVariantProps } from "./variantParts";

type SlaTone = ReturnType<typeof formatSlaRemaining>["tone"];

// Escala: 10 rótulo · 11.5 chip · 12.5 dato · 15 título. Bloques con alto fijo para que la cuadrícula alinee.

const normalize = (value: string) =>
  value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/** Grosor del riel izquierdo según prioridad: a más urgencia, más trazo. */
const PRIORITY: Record<string, { rail: number; text: string; label: string }> = {
  emergencia: { rail: 4, text: "font-bold text-red-700", label: "Emergencia" },
  alta: { rail: 3, text: "font-semibold text-amber-800", label: "Alta" },
  normal: { rail: 2, text: "font-medium text-zinc-600", label: "Normal" },
  baja: { rail: 2, text: "font-medium text-faint", label: "Baja" },
};

const SLA_TONE: Record<SlaTone, { icon: LucideIcon; text: string; bar: string; glow: string | null }> = {
  overdue: { icon: TriangleAlert, text: "font-semibold text-red-700", bar: "bg-red-500", glow: "220 38 38" },
  warning: { icon: Timer, text: "font-semibold text-amber-800", bar: "bg-amber-500", glow: "217 119 6" },
  ok: { icon: Timer, text: "font-semibold text-ink", bar: "bg-zinc-400", glow: null },
  paused: { icon: Pause, text: "font-medium text-subtle", bar: "bg-zinc-300", glow: null },
  completed: { icon: Check, text: "font-semibold text-emerald-700", bar: "bg-emerald-500", glow: null },
};

interface Lifecycle {
  label: string;
  text: string;
  /** Canal RGB de la luz de estado; null en los terminales neutros, que no brillan. */
  glow: string | null;
  icon?: LucideIcon;
}

function lifecycle(status: string): Lifecycle {
  switch (normalize(status)) {
    case "abierto":
      return { label: "Abierto", text: "text-emerald-800", glow: "16 185 129" };
    case "en espera":
    case "en espera del cliente":
      return { label: "En espera", text: "text-amber-800", glow: "245 158 11" };
    case "reenvio de producto":
      return { label: "Reenvío", text: "text-blue-800", glow: "59 130 246" };
    case "solucionado":
    case "solucionada":
      return { label: "Solucionado", text: "text-emerald-800", glow: "16 185 129", icon: Check };
    case "cerrado":
      return { label: "Cerrado", text: "text-zinc-600", glow: null, icon: Lock };
    case "cancelado":
      return { label: "Cancelado", text: "text-zinc-600", glow: null, icon: Slash };
    default:
      return { label: status, text: "text-zinc-700", glow: null };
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

/** El último tramo de la ruta es el que distingue; los superiores quedan como contexto en gris. */
function splitDepartment(path: string | null) {
  if (!path) return null;
  const parts = path.split(" / ");
  return { leaf: parts[parts.length - 1], parent: parts.slice(0, -1).join(" / ") || null };
}

/** Punto de luz del estado: el halo nace del propio punto, sin pastilla ni borde. */
function StatusLight({ status }: { status: string }) {
  const state = lifecycle(status);
  const Icon = state.icon;
  return (
    <span title={status} className={`inline-flex h-5 shrink-0 items-center gap-1.5 text-[12px] font-semibold ${state.text}`}>
      <span aria-hidden className="relative flex size-3.5 items-center justify-center">
        {Icon ? (
          <Icon className="size-3.5" strokeWidth={2.5} />
        ) : (
          <>
            {state.glow && (
              <span
                className="absolute inset-0 rounded-full opacity-0 transition-opacity duration-300 group-hover:animate-ping group-hover:opacity-40 group-focus-visible:opacity-40 motion-reduce:animate-none!"
                style={{ backgroundColor: `rgb(${state.glow})` }}
              />
            )}
            <span
              className="relative size-2 rounded-full"
              style={
                state.glow
                  ? { backgroundColor: `rgb(${state.glow})`, boxShadow: `0 0 0 3px rgb(${state.glow} / 0.14), 0 0 8px rgb(${state.glow} / 0.55)` }
                  : { backgroundColor: "#d4d4d8" }
              }
            />
          </>
        )}
      </span>
      {state.label}
    </span>
  );
}

/** Bloque del bento: fondo ultraligero y rótulo en versalitas; sin filetes entre zonas. */
function Tile({
  label,
  title,
  height,
  className = "",
  children,
}: {
  label: string;
  title: string;
  height: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      title={title}
      className={`flex min-w-0 flex-col justify-between rounded-edge bg-canvas/80 px-3 py-2 ring-1 ring-inset ring-line-soft transition-colors duration-200 group-hover:bg-canvas ${height} ${className}`}
    >
      <span className="block h-3 truncate font-heading text-[10px] font-bold uppercase leading-3 tracking-[0.08em] text-faint">
        {label}
      </span>
      {children}
    </div>
  );
}

/** Pastilla de recurso: icono y texto que se corta entero; «grow» la deja comerse el ancho sobrante. */
function Chip({
  icon: Icon,
  children,
  grow = false,
  muted = false,
  title,
}: {
  icon?: LucideIcon;
  children: ReactNode;
  grow?: boolean;
  muted?: boolean;
  title?: string;
}) {
  return (
    <span
      title={title}
      className={`inline-flex h-[22px] min-w-0 items-center gap-1 rounded-pill border bg-white px-2 text-[11.5px] leading-none ${
        grow ? "flex-1" : "shrink-0"
      } ${muted ? "border-dashed border-zinc-300 font-normal text-faint" : "border-line font-medium text-ink"}`}
    >
      {Icon && <Icon aria-hidden className="size-3 shrink-0 text-faint" strokeWidth={2.25} />}
      <span className="truncate">{children}</span>
    </span>
  );
}

/** Propuesta C: barra superior con identidad y estado, bloques bento y pie anclado. */
export function BentoCard({ ticket: t, checked, department, onToggleSelect, onOpen }: TicketCardVariantProps) {
  const sla = formatSlaRemaining(t.resolutionDueAt, Boolean(t.pausedAt), t.status, t.closedAt);
  const noSla = sla.text === "Sin SLA" || sla.text === "Cancelado";
  const consumed = slaConsumed(t, sla.tone, sla.text);
  const slaTone = SLA_TONE[sla.tone];
  const SlaIcon = noSla ? Minus : slaTone.icon;
  const activity = formatActivityDate(t.lastActivityAt);
  const client = t.clientName && t.clientName !== "Sin cliente" ? t.clientName : null;
  const clientCode = t.clientCode && t.clientCode !== "-" ? t.clientCode : null;
  const topic = t.topicName?.trim() ? t.topicName : null;
  const dept = splitDepartment(department);
  const products = t.products ?? [];
  const productsSummary = formatTicketProductsSummary(products);
  const priority = PRIORITY[normalize(t.priority)] ?? PRIORITY.normal;
  const state = lifecycle(t.status);
  const readOnly = t.accessLevel === "readOnly";

  // La urgencia del plazo manda sobre el estado: vencido en rojo, por vencer en ámbar, si no la luz del estado.
  const glow = noSla ? state.glow : (slaTone.glow ?? state.glow);
  const railStyle: CSSProperties | undefined = glow
    ? {
        width: priority.rail,
        backgroundImage: `linear-gradient(180deg, rgb(${glow} / 0), rgb(${glow}) 22%, rgb(${glow}) 78%, rgb(${glow} / 0))`,
        boxShadow: `0 0 10px rgb(${glow} / 0.35)`,
      }
    : undefined;
  const bandStyle: CSSProperties | undefined = glow
    ? { backgroundImage: `linear-gradient(90deg, rgb(${glow} / 0.09), rgb(${glow} / 0.02) 55%, transparent)` }
    : undefined;

  return (
    <article
      {...cardButtonProps(t, onOpen)}
      data-checked={checked || undefined}
      className={`group relative flex h-full min-w-0 flex-col overflow-hidden rounded-card border bg-white outline-none transition-[border-color,box-shadow,transform] duration-200 ease-out motion-safe:hover:-translate-y-0.5 hover:shadow-[0_1px_2px_rgba(35,35,43,0.04),0_18px_40px_-20px_rgba(35,35,43,0.22)] ${
        checked
          ? "border-brand-red/45 ring-2 ring-brand-red/12 shadow-card"
          : "border-line shadow-card hover:border-hairline-hover/60 focus-visible:ring-2 focus-visible:ring-brand-red/25"
      }`}
    >
      {railStyle && <span aria-hidden className="absolute top-3 bottom-3 left-0 rounded-r-full" style={railStyle} />}

      <header className="flex h-10 shrink-0 items-center justify-between gap-3 pr-4 pl-5" style={bandStyle}>
        <div className="flex min-w-0 items-center gap-2">
          <SelectBox checked={checked} label={`Seleccionar ${t.number}`} onToggle={() => onToggleSelect(t.id)} />
          <span
            className="truncate font-heading text-[12.5px] font-bold tabular-nums tracking-[0.02em] text-ink"
            title={readOnly ? `${t.number} · solo lectura` : t.number}
          >
            {t.number}
          </span>
          {readOnly && <Lock aria-label="Solo lectura" className="size-3 shrink-0 text-faint" strokeWidth={2.5} />}
          <CopyCodeButton number={t.number} />
        </div>
        <StatusLight status={t.status} />
      </header>

      <div className="flex flex-1 flex-col px-4 pt-1">
        <h3
          title={t.subject}
          className="line-clamp-2 h-10 text-balance font-heading text-[15px] font-bold leading-5 tracking-[-0.015em] text-ink transition-colors duration-200 group-hover:text-brand-red"
        >
          {t.subject}
        </h3>

        <div className="mt-3 grid gap-1.5">
          <div className="grid grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-1.5">
            <Tile label="Cliente" height="h-[52px]" title={client ? `${client}${clientCode ? ` (#${clientCode})` : ""}` : "Sin cliente asignado"}>
              <span className="flex h-5 min-w-0 items-center gap-1.5">
                <span aria-hidden className={`size-1.5 shrink-0 rounded-full ${client ? clientDotColor(client) : "bg-zinc-300"}`} />
                <span className={`truncate text-[12.5px] leading-5 ${client ? "font-semibold text-ink" : "text-faint"}`}>
                  {client ?? "Sin cliente"}
                </span>
                {clientCode && (
                  <span className="shrink-0 font-heading text-[10.5px] font-bold tabular-nums text-faint">#{clientCode}</span>
                )}
              </span>
            </Tile>
            <Tile label="Motivo" height="h-[52px]" title={topic ?? "Sin motivo"}>
              <span className={`block h-5 truncate text-[12.5px] leading-5 ${topic ? "font-semibold text-ink" : "text-faint"}`}>
                {topic ?? "Sin motivo"}
              </span>
            </Tile>
          </div>

          <Tile label="Operación" height="h-[52px]" title={`${department ?? "Sin departamento"} · ${productsSummary ?? "Sin productos"}`}>
            <span className="flex h-[22px] min-w-0 items-center gap-1.5">
              <span className="flex max-w-[48%] min-w-0 shrink">
                <Chip icon={Building2} grow muted={!dept} title={department ?? undefined}>
                  {dept ? dept.leaf : "Sin departamento"}
                </Chip>
              </span>
              <Chip icon={Package} grow muted={products.length === 0} title={productsSummary ?? undefined}>
                {products[0]?.productName ?? "Sin productos"}
              </Chip>
              {products.length > 1 && (
                <span
                  title={productsSummary ?? undefined}
                  className="inline-flex h-[22px] shrink-0 items-center rounded-pill bg-fill px-2 font-heading text-[10.5px] font-bold tabular-nums text-subtle"
                >
                  +{products.length - 1}
                </span>
              )}
            </span>
          </Tile>

          <Tile
            label="Compromiso SLA"
            height="h-[60px]"
            title={`Compromiso SLA: ${slaLabel(sla.text)}${consumed === null ? "" : ` · consumido el ${Math.round(consumed * 100)} % del plazo`} · prioridad ${t.priority.toLowerCase()}`}
          >
            <div className="flex h-5 min-w-0 items-center justify-between gap-3">
              <span className={`flex min-w-0 items-center gap-1.5 text-[12.5px] leading-5 tabular-nums ${noSla ? "font-medium text-faint" : slaTone.text}`}>
                <SlaIcon aria-hidden className="size-3.5 shrink-0" strokeWidth={2.25} />
                <span className="truncate">{slaLabel(sla.text)}</span>
              </span>
              <span className={`shrink-0 text-[11.5px] leading-5 ${priority.text}`}>{priority.label}</span>
            </div>
            <span aria-hidden className="relative mt-1 block h-[3px] overflow-hidden rounded-full bg-zinc-200/80">
              {consumed !== null && (
                <span
                  className={`absolute inset-y-0 left-0 rounded-full transition-[width] duration-500 ${slaTone.bar}`}
                  style={{ width: `${Math.max(2, consumed * 100)}%` }}
                />
              )}
            </span>
          </Tile>
        </div>
      </div>

      <footer className="mt-auto flex h-11 shrink-0 items-center justify-between gap-3 border-t border-line-soft px-4">
        {t.assignedStaffName && t.assignedStaffId !== null ? (
          <span className="flex min-w-0 items-center gap-2" title={`Asignado a ${t.assignedStaffName}`}>
            <Avatar name={t.assignedStaffName} seed={t.assignedStaffId} size={22} />
            <span className="truncate text-[12px] font-medium text-zinc-800">{t.assignedStaffName}</span>
          </span>
        ) : (
          <span className="flex min-w-0 items-center gap-2 text-[12px] text-faint">
            <span aria-hidden className="size-[22px] shrink-0 rounded-full border border-dashed border-zinc-300" />
            Sin asignar
          </span>
        )}
        <span className="flex shrink-0 items-center gap-2">
          <span
            className="inline-flex items-center gap-1.5 whitespace-nowrap text-[12px] font-medium tabular-nums text-subtle"
            title={`Última actividad: ${activity.full}`}
          >
            <Clock aria-hidden className="size-3 text-faint" strokeWidth={2.25} />
            {activity.compact}
          </span>
          <span
            aria-hidden
            className="flex size-6 translate-x-1 items-center justify-center rounded-full bg-fill text-faint opacity-0 transition-[opacity,transform,background-color,color] duration-200 group-hover:translate-x-0 group-hover:bg-brand-red/10 group-hover:text-brand-red group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
          >
            <ArrowUpRight className="size-3.5" strokeWidth={2.5} />
          </span>
        </span>
      </footer>
    </article>
  );
}
