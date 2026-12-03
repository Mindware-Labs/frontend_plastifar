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
  /** La lista mezcla Actuales e Histórico (llegada con `?origen=todos`). */
  includeHistory: boolean;
  onExcludeHistory: () => void;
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
 * Pestañas Actuales/Histórico (y «Todos» si se mezclan) con su total, etiquetas de vista por estado y alta de ticket.
 * Bajo lg las pestañas bajan a su propia fila y las etiquetas salen de la cabecera (las muestra la página).
 * En teléfono el alta de ticket vive en la fila superior de la lista, no aquí.
 */
export function TicketsListHeader({
  origin,
  counts,
  filter,
  onSelectFilter,
  showCreate,
  onCreate,
  includeHistory,
  onExcludeHistory,
}: TicketsListHeaderProps) {
  const narrow = useIsMobile(1023);
  const current = <TabLabel label="Actuales" count={counts?.plastifar} />;
  const history = { label: <TabLabel label="Histórico" count={counts?.legacy} />, to: TICKETS_LIST_ROUTES.historico, end: true };
  // Con los dos orígenes a la vista, «Actuales» deja de ser la ruta activa y pasa a quitar el histórico.
  const sections = includeHistory
    ? [
        { label: current, onClick: onExcludeHistory },
        history,
        { label: <TabLabel label="Todos" count={counts && counts.plastifar + counts.legacy} />, active: true },
      ]
    : [{ label: current, to: TICKETS_LIST_ROUTES.actuales, end: true }, history];

  return (
    <ModuleHeader
      title="Tickets"
      sections={sections}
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
