import { Plus } from "lucide-react";
import { ModuleHeader } from "../../../components/app/ModuleHeader";
import { Button } from "../../../components/ui/Button";
import { SEGMENTED_TAB_COUNT_BADGE_CLASS } from "../../../components/ui/SegmentedTabs";
import { useIsMobile } from "../../../hooks/useIsMobile";
import type { TicketListResponse } from "../../../types/api";
import { TICKETS_LIST_ROUTES, type TicketOriginFilter } from "../ticketLegacy";
import type { TicketFilterKey } from "./ticketListModel";
import { TicketStatusTags } from "./TicketStatusTags";

interface TicketsListHeaderProps {
  origin: TicketOriginFilter;
  counts: TicketListResponse["counts"] | undefined;
  filter: TicketFilterKey;
  onSelectFilter: (filter: TicketFilterKey) => void;
  /** Solo en Actuales y con permiso de crear. */
  showCreate: boolean;
  onCreate: () => void;
}

function TabLabel({ label, count }: { label: string; count: number | undefined }) {
  return (
    <span className="flex items-center gap-1.5">
      <span>{label}</span>
      {count != null && <span className={SEGMENTED_TAB_COUNT_BADGE_CLASS}>{count}</span>}
    </span>
  );
}

/**
 * Pestañas Actuales/Histórico con su total, etiquetas de vista por estado y alta de ticket.
 * Bajo lg las pestañas bajan a su propia fila y las etiquetas salen de la cabecera (las muestra la página).
 */
export function TicketsListHeader({ origin, counts, filter, onSelectFilter, showCreate, onCreate }: TicketsListHeaderProps) {
  const narrow = useIsMobile(1023);

  return (
    <ModuleHeader
      title="Tickets"
      sections={[
        { label: <TabLabel label="Actuales" count={counts?.plastifar} />, to: TICKETS_LIST_ROUTES.actuales, end: true },
        { label: <TabLabel label="Histórico" count={counts?.legacy} />, to: TICKETS_LIST_ROUTES.historico, end: true },
      ]}
      summary={
        narrow ? undefined : (
          <TicketStatusTags origin={origin} counts={counts} filter={filter} onSelectFilter={onSelectFilter} />
        )
      }
      stackBelowLg
      fillTabsBelowLg
      action={
        showCreate ? (
          <Button
            size="sm"
            onClick={onCreate}
            aria-label="Nuevo ticket"
            title="Nuevo ticket"
            className="h-8 gap-1.5 px-3.5 text-[12.5px] font-semibold shadow-2xs active:scale-[0.98] max-sm:w-8 max-sm:px-0"
          >
            <Plus className="h-4 w-4" strokeWidth={2.5} />
            <span className="max-sm:hidden">Nuevo ticket</span>
          </Button>
        ) : undefined
      }
    />
  );
}
