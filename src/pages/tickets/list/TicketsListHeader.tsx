import { Plus } from "lucide-react";
import type { ReactNode } from "react";
import { ModuleHeader } from "../../../components/app/ModuleHeader";
import { Button } from "../../../components/ui/Button";
import { HeaderTag } from "../../../components/ui/HeaderTag";
import { SEGMENTED_TAB_COUNT_BADGE_CLASS } from "../../../components/ui/SegmentedTabs";
import type { TicketListResponse } from "../../../types/api";
import { TICKETS_LIST_ROUTES, type TicketOriginFilter } from "../ticketLegacy";
import type { TicketFilterKey } from "./ticketListModel";

interface TicketsListHeaderProps {
  origin: TicketOriginFilter;
  counts: TicketListResponse["counts"] | undefined;
  filter: TicketFilterKey;
  onSelectFilter: (filter: TicketFilterKey) => void;
  /** Solo en Actuales y con permiso de crear. */
  showCreate: boolean;
  onCreate: () => void;
}

const SEPARATOR = (
  <span aria-hidden className="text-zinc-300">
    ·
  </span>
);

function TabLabel({ label, count }: { label: string; count: number | undefined }) {
  return (
    <span className="flex items-center gap-1.5">
      <span>{label}</span>
      {count != null && <span className={SEGMENTED_TAB_COUNT_BADGE_CLASS}>{count}</span>}
    </span>
  );
}

/** Pestañas Actuales/Histórico con su total, etiquetas de vista por estado y alta de ticket. */
export function TicketsListHeader({ origin, counts, filter, onSelectFilter, showCreate, onCreate }: TicketsListHeaderProps) {
  let summary: ReactNode;
  if (counts) {
    summary = (
      <div key={origin} className="animate-plf-header-fade flex flex-wrap items-center gap-1.5 tabular-nums">
        <HeaderTag
          label={counts.all === 1 ? "ticket" : "tickets"}
          count={counts.all}
          active={filter === "todos"}
          onClick={() => onSelectFilter("todos")}
          tone="neutral"
          title="Mostrar todos los tickets"
        />

        {(counts.open > 0 || filter === "abiertos") && (
          <>
            {SEPARATOR}
            <HeaderTag
              label={counts.open === 1 ? "abierto" : "abiertos"}
              count={counts.open}
              active={filter === "abiertos"}
              onClick={() => onSelectFilter("abiertos")}
              tone="emerald"
              dot
              title="Filtrar por tickets abiertos"
            />
          </>
        )}

        {(counts.overdue > 0 || filter === "vencidos") && (
          <>
            {SEPARATOR}
            <HeaderTag
              label={counts.overdue === 1 ? "vencido" : "vencidos"}
              count={counts.overdue}
              active={filter === "vencidos"}
              onClick={() => onSelectFilter("vencidos")}
              tone="red"
              dot
              title="Filtrar por tickets vencidos de SLA"
            />
          </>
        )}

        {(counts.waitingOnClient > 0 || filter === "espera") && (
          <>
            {SEPARATOR}
            <HeaderTag
              label="en espera"
              count={counts.waitingOnClient}
              active={filter === "espera"}
              onClick={() => onSelectFilter("espera")}
              tone="amber"
              dot
              title="Filtrar por tickets en espera del cliente"
            />
          </>
        )}

        {filter === "cerrados" && (
          <>
            {SEPARATOR}
            <HeaderTag
              label="cerrados"
              count={counts.closed}
              active={filter === "cerrados"}
              onClick={() => onSelectFilter("cerrados")}
              tone="neutral"
              title="Filtrar por tickets cerrados"
            />
          </>
        )}
      </div>
    );
  } else {
    summary = (
      <span className="inline-flex items-center gap-1.5 text-[12px] text-zinc-400">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-zinc-300" />
        Cargando los tickets…
      </span>
    );
  }

  return (
    <ModuleHeader
      title="Tickets"
      sections={[
        { label: <TabLabel label="Actuales" count={counts?.plastifar} />, to: TICKETS_LIST_ROUTES.actuales, end: true },
        { label: <TabLabel label="Histórico" count={counts?.legacy} />, to: TICKETS_LIST_ROUTES.historico, end: true },
      ]}
      summary={summary}
      action={
        showCreate ? (
          <Button
            size="sm"
            onClick={onCreate}
            className="h-8 gap-1.5 px-3.5 text-[12.5px] font-semibold shadow-2xs active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" strokeWidth={2.5} />
            <span>Nuevo ticket</span>
          </Button>
        ) : undefined
      }
    />
  );
}
