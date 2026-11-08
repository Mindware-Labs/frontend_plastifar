import { Building2, Check, Clock, Copy, Lock, Package } from "lucide-react";
import { useState } from "react";
import { SelectBox } from "../../../components/ui/SelectBox";
import { formatActivityDate, formatSlaRemaining } from "../../../lib/format";
import { formatTicketProductsSummary } from "../../../lib/ticketProducts";
import type { TicketListItemResponse } from "../../../types/api";
import { AssigneeCell, CardPriorityStatus, SlaCell } from "../ticketCells";
import { CodeBadge, FactRow, ProductValue } from "./ticketCardParts";
import { clientDotColor } from "./ticketListModel";

interface TicketCardProps {
  ticket: TicketListItemResponse;
  checked: boolean;
  department: string | null;
  onToggleSelect: (id: number) => void;
  onOpen: (id: number) => void;
}

/**
 * Ficha de ticket. El alto exterior medido sigue en 278px: el borde de la tarjeta
 * suma 2px al presupuesto interior, que no cambió.
 *
 * Presupuesto interior, idéntico al anterior:
 * 16 + 24 + 10 + 40 + 12 + 126 + 8 + 24 + 16 = 276.
 * 1. Cabecera `h-6`: código a la izquierda; prioridad y estado a la derecha.
 * 2. Asunto `h-[40px]`: dos líneas de 20px, alineadas por arriba entre tarjetas.
 * 3. Panel `126px`: tres franjas de 28px (cliente, departamento, productos) sobre el mismo eje,
 *    y una banda blanca de 40px partida al 50% (motivo | SLA). El borde del panel suma 2px.
 * 4. Pie `h-6`: responsable a la izquierda, actividad a la derecha.
 */
export function TicketCard({ ticket: t, checked, department, onToggleSelect, onOpen }: TicketCardProps) {
  const [copied, setCopied] = useState(false);
  const sla = formatSlaRemaining(t.resolutionDueAt, Boolean(t.pausedAt), t.status, t.closedAt);
  const activity = formatActivityDate(t.lastActivityAt);
  const client = t.clientName && t.clientName !== "Sin cliente" ? t.clientName : null;
  const clientCode = t.clientCode && t.clientCode !== "-" ? t.clientCode : null;
  const productsSummary = formatTicketProductsSummary(t.products);
  const topic = t.topicName?.trim() ? t.topicName : null;

  return (
    <article
      tabIndex={0}
      role="button"
      aria-label={`Abrir ticket ${t.number}: ${t.subject}`}
      data-checked={checked || undefined}
      onClick={() => onOpen(t.id)}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen(t.id);
        }
      }}
      className={`group relative flex min-w-0 flex-col justify-between rounded-card border bg-white p-4 outline-none transition-all duration-180 ${
        checked
          ? "border-brand-red/45 ring-2 ring-brand-red/12 shadow-card"
          : "border-line shadow-card hover:border-hairline-hover/70 focus-visible:ring-2 focus-visible:ring-brand-red/25"
      }`}
    >
      <div className="flex h-6 items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <SelectBox checked={checked} label={`Seleccionar ${t.number}`} onToggle={() => onToggleSelect(t.id)} />
          <span className="truncate font-heading text-[12.5px] font-bold tabular-nums tracking-[0.01em] text-ink">
            {t.number}
          </span>
          <button
            type="button"
            title={copied ? "Código copiado" : `Copiar código ${t.number}`}
            aria-label={`Copiar código ${t.number}`}
            onClick={(event) => {
              event.stopPropagation();
              void navigator.clipboard.writeText(t.number);
              setCopied(true);
              setTimeout(() => setCopied(false), 1400);
            }}
            className="inline-flex size-5 shrink-0 items-center justify-center rounded text-faint opacity-0 transition-opacity hover:bg-canvas hover:text-ink focus-visible:opacity-100 group-hover:opacity-100"
          >
            {copied ? <Check className="size-3 text-emerald-600" /> : <Copy className="size-3" />}
          </button>
          {t.accessLevel === "readOnly" && (
            <span title="Solo lectura" className="inline-flex items-center text-faint" aria-label="Ticket de solo lectura">
              <Lock className="size-3" />
            </span>
          )}
        </div>

        <CardPriorityStatus priority={t.priority} status={t.status} />
      </div>

      <div className="mt-2.5 flex h-[40px] items-start">
        <h3
          className="line-clamp-2 font-heading text-[13.5px] font-bold leading-[20px] tracking-[-0.012em] text-ink transition-colors group-hover:text-brand-red"
          title={t.subject}
        >
          {t.subject}
        </h3>
      </div>

      <div className="mt-3 overflow-hidden rounded-inset border border-line bg-canvas/85 divide-y divide-line">
        <FactRow
          mark={<span aria-hidden className={`size-1.5 rounded-full ${client ? clientDotColor(client) : "bg-zinc-300"}`} />}
          label="Cliente"
          title={client ? `${client}${clientCode ? ` (#${clientCode})` : ""}` : "Sin cliente asignado"}
        >
          <span className="flex min-w-0 items-center justify-between gap-2">
            <span
              className={`truncate text-[12px] leading-[16px] ${client ? "font-semibold text-ink" : "font-normal text-faint"}`}
            >
              {client ?? "Sin cliente"}
            </span>
            {clientCode && <CodeBadge>{`#${clientCode}`}</CodeBadge>}
          </span>
        </FactRow>

        <FactRow
          mark={<Building2 aria-hidden className="size-3" />}
          label="Depto."
          title={department ?? "Sin departamento"}
        >
          <span
            className={`block truncate text-[12px] leading-[16px] ${
              department ? "font-medium text-ink" : "font-normal text-faint"
            }`}
          >
            {department ?? "Sin departamento"}
          </span>
        </FactRow>

        <FactRow mark={<Package aria-hidden className="size-3" />} label="Productos" title={productsSummary ?? "Sin productos"}>
          <ProductValue products={t.products} />
        </FactRow>

        <div className="grid h-10 grid-cols-2 divide-x divide-line bg-white/55">
          <div className="flex min-w-0 flex-col justify-center gap-0.5 px-3" title={topic ?? "Sin motivo"}>
            <span className="truncate font-heading text-[10px] font-bold uppercase leading-[12px] tracking-[0.06em] text-faint">
              Motivo
            </span>
            <span
              className={`truncate text-[12px] leading-[16px] ${topic ? "font-medium text-ink" : "font-normal text-faint"}`}
            >
              {topic ?? "Sin motivo"}
            </span>
          </div>

          <div className="flex min-w-0 flex-col justify-center gap-0.5 px-3" title="Compromiso SLA">
            <span className="truncate font-heading text-[10px] font-bold uppercase leading-[12px] tracking-[0.06em] text-faint">
              Compromiso SLA
            </span>
            <div className="flex min-w-0 items-center">
              <SlaCell sla={sla} />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-2 flex h-6 items-center justify-between gap-3 border-t border-line-soft">
        <div className="min-w-0 flex-1">
          <AssigneeCell id={t.assignedStaffId} name={t.assignedStaffName} />
        </div>
        <span
          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[12px] font-medium tabular-nums leading-none text-subtle"
          title={`Última actividad: ${activity.full}`}
        >
          <Clock aria-hidden className="size-3 shrink-0 text-faint" />
          {activity.compact}
        </span>
      </div>
    </article>
  );
}
