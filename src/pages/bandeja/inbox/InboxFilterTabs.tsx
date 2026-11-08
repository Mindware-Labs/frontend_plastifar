import type { EmailListResponse } from "../../../types/api";
import { EmailFilterMenu } from "./EmailFilterMenu";
import { PRIMARY_FILTERS, SECONDARY_FILTERS, type TicketFilter } from "./inboxModel";

interface InboxFilterTabsProps {
  ticketFilter: TicketFilter;
  onSelect: (filter: TicketFilter) => void;
  counts: EmailListResponse["counts"] | undefined;
  assignedUnseen: number | undefined;
  /** Sale animada porque entra la barra de selección. */
  exiting: boolean;
  /** Tras la primera salida, volver a entrar también se anima. */
  animateIn: boolean;
}

/** Pestañas Todos y Pendientes más el menú de vistas secundarias. */
export function InboxFilterTabs({ ticketFilter, onSelect, counts, assignedUnseen, exiting, animateIn }: InboxFilterTabsProps) {
  return (
    <div
      className={`col-start-1 row-start-1 grid grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)_minmax(0,1fr)] gap-1.5 w-full h-8 items-center ${
        exiting ? "animate-plf-tabs-out pointer-events-none" : animateIn ? "animate-plf-tabs-in" : ""
      }`}
      inert={exiting ? true : undefined}
    >
      {PRIMARY_FILTERS.map(({ key, label, countKey }) => {
        const isActive = ticketFilter === key;
        const count = counts?.[countKey] ?? 0;
        return (
          <button
            key={key}
            type="button"
            onClick={() => onSelect(key)}
            title={key === "sin-responder" ? "Correos pendientes de responder" : `Ver ${label.toLowerCase()}`}
            className={`inline-flex h-8 w-full min-w-0 items-center justify-center gap-1 rounded-lg px-1 text-[12px] shadow-2xs transition-all outline-none select-none cursor-pointer active:scale-[0.98] ${
              isActive
                ? "border border-zinc-300 bg-zinc-100 font-semibold text-zinc-900"
                : "border border-zinc-200 bg-white font-medium text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-900"
            }`}
          >
            <span className="truncate">{label}</span>
            <span
              className={`shrink-0 rounded-full px-1.5 py-0.2 text-[10px] font-bold tabular-nums transition-colors ${
                isActive ? "bg-zinc-200 text-zinc-800" : "bg-zinc-100 text-zinc-500"
              }`}
            >
              {count}
            </span>
          </button>
        );
      })}

      <EmailFilterMenu
        options={SECONDARY_FILTERS}
        activeKey={ticketFilter}
        counts={counts}
        assignedUnseen={assignedUnseen}
        onSelect={onSelect}
      />
    </div>
  );
}
