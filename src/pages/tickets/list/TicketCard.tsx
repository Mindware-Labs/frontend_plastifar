import { Clock, Minus } from "lucide-react";
import { Avatar } from "../../../components/ui/Avatar";
import { formatActivityDate, formatSlaRemaining } from "../../../lib/format";
import type { TicketListItemResponse } from "../../../types/api";
import { PRIORITY, SLA_MARK, SLA_TEXT, normalize, slaLabel, splitDepartment } from "./ticketCardModel";
import { Cell, ClientBlock, CopyCodeButton, FitParts, MirrorRow, PriorityMeter, SelectChip, StatusBeacon } from "./ticketCardParts";

interface TicketCardProps {
  ticket: TicketListItemResponse;
  checked: boolean;
  department: string | null;
  onToggleSelect: (id: number) => void;
  onOpen: (id: number) => void;
}

/** Tarjeta de 274px de alto exterior: cabecera, asunto, bloque de cliente y dos pares espejo; el pie va anclado. */
export function TicketCard({ ticket: t, checked, department, onToggleSelect, onOpen }: TicketCardProps) {
  const sla = formatSlaRemaining(t.resolutionDueAt, Boolean(t.pausedAt), t.status, t.closedAt);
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
      tabIndex={0}
      role="button"
      aria-label={`Abrir ticket ${t.number}: ${t.subject}`}
      data-checked={checked || undefined}
      onClick={(event) => (event.ctrlKey || event.metaKey ? onToggleSelect(t.id) : onOpen(t.id))}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen(t.id);
        }
      }}
      className={`group relative flex h-full min-w-0 flex-col rounded-card border bg-white p-4 outline-none transition-[border-color,box-shadow] duration-200 hover:shadow-[0_1px_2px_rgba(35,35,43,0.04),0_16px_36px_-18px_rgba(35,35,43,0.2)] ${
        checked
          ? "border-brand-red/45 ring-2 ring-brand-red/12 shadow-card"
          : "border-line shadow-card hover:border-hairline-hover/70 focus-visible:ring-2 focus-visible:ring-brand-red/25"
      }`}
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
            <Cell side="end" label="Compromiso" title={`Compromiso SLA: ${slaLabel(sla.text)}`}>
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
