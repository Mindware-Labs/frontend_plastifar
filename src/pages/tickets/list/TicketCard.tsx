import { Network, Tag } from "lucide-react";
import type { TicketListItemResponse } from "../../../types/api";
import { SLA_MARK, SLA_TEXT, deriveTicketCard, slaLabel } from "./ticketCardModel";
import { TicketCardCompactBody } from "./TicketCardCompact";
import { ClientBlock, FitParts, PriorityMeter, SedeTag, SelectChip, StatusBeacon, TicketCardFooter, Tile } from "./ticketCardParts";

interface TicketCardProps {
  ticket: TicketListItemResponse;
  checked: boolean;
  department: string | null;
  /** Versión de teléfono: una columna, sin mosaicos espejo. */
  compact?: boolean;
  onToggleSelect: (id: number) => void;
  onOpen: (id: number) => void;
}

/** Tarjeta de alto uniforme: cabecera, asunto, bloque de cliente y cuatro mosaicos espejo; el pie va anclado. */
export function TicketCard({ ticket: t, checked, department, compact = false, onToggleSelect, onOpen }: TicketCardProps) {
  const view = deriveTicketCard(t, department);
  const { sla, noSla, SlaIcon, activity, client, clientCode, topic, dept, priority, readOnly, priorityTone } = view;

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
      className={`group relative flex h-full min-w-0 flex-col rounded-card border bg-white outline-none transition-[border-color,box-shadow,transform] duration-200 ${
        compact
          ? "p-3.5"
          : "p-4 hover:-translate-y-0.5 hover:shadow-[0_1px_2px_rgba(35,35,43,0.04),0_16px_36px_-18px_rgba(35,35,43,0.2)] motion-reduce:hover:translate-y-0"
      } ${
        checked
          ? "border-brand-red/45 ring-2 ring-brand-red/12 shadow-card"
          : "border-line shadow-card hover:border-hairline-hover/70 focus-visible:ring-2 focus-visible:ring-brand-red/25"
      }`}
    >
      {compact ? (
        <TicketCardCompactBody ticket={t} view={view} checked={checked} onToggleSelect={onToggleSelect} />
      ) : (
        <>
          <header className="grid h-6 grid-cols-[minmax(auto,1fr)_minmax(0,auto)_minmax(auto,1fr)] items-center gap-3">
            <span className="flex items-center justify-self-start gap-1.5">
              <SelectChip number={t.number} checked={checked} readOnly={readOnly} onToggle={() => onToggleSelect(t.id)} />
            </span>
            {dept?.sede ? <SedeTag sede={dept.sede} /> : <span aria-hidden />}
            <span className="flex justify-end">
              <StatusBeacon status={t.status} />
            </span>
          </header>

          <h3
            title={t.subject}
            className="mt-2.5 h-5 truncate text-center font-heading text-[15px] font-bold leading-5 tracking-[-0.015em] text-ink transition-colors duration-200 group-hover:text-brand-red"
          >
            {t.subject}
          </h3>

          <div className="mt-3 flex flex-col gap-2">
            <ClientBlock client={client} code={clientCode} />

            <div className="grid grid-cols-2 gap-2">
              <Tile side="start" label="Departamento" title={dept ? `${dept.parent ? `${dept.parent} / ` : ""}${dept.leaf}` : "Sin departamento"} medal={<Network className="size-3.5 text-subtle" strokeWidth={2} />} empty={!dept}>
                {dept ? (
                  <FitParts
                    parts={[
                      { text: dept.leaf, className: "font-semibold text-ink" },
                      ...(dept.parent ? [{ text: dept.parent, className: "text-faint" }] : []),
                    ]}
                  />
                ) : (
                  <span className="text-[12.5px] leading-5 text-faint">Sin departamento</span>
                )}
              </Tile>

              <Tile side="end" label="Motivo" title={topic ?? "Sin motivo"} medal={<Tag className="size-3.5 text-subtle" strokeWidth={2} />} empty={!topic}>
                <span className={`min-w-0 truncate text-[12.5px] leading-5 ${topic ? "font-semibold text-ink" : "text-faint"}`}>{topic ?? "Sin motivo"}</span>
              </Tile>

              <Tile side="start" label="Prioridad" title={`Prioridad ${t.priority.toLowerCase()}`} medal={<PriorityMeter level={priority.level} bar={priority.bar} />} tone={priorityTone}>
                <span className={`truncate text-[12.5px] leading-5 ${priority.text}`}>{t.priority}</span>
              </Tile>

              <Tile
                side="end"
                label="Compromiso"
                title={`Compromiso SLA: ${slaLabel(sla.text)}`}
                medal={<SlaIcon className={`size-3.5 ${noSla ? "text-faint" : SLA_MARK[sla.tone].className}`} strokeWidth={2.25} />}
              >
                <span className={`min-w-0 truncate text-[12.5px] leading-5 tabular-nums ${noSla ? "font-medium text-faint" : SLA_TEXT[sla.tone]}`}>
                  {slaLabel(sla.text)}
                </span>
              </Tile>
            </div>
          </div>

          <TicketCardFooter ticket={t} activity={activity} className="mt-auto pt-3" />
        </>
      )}
    </article>
  );
}
