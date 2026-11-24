import { Ticket as TicketIcon } from "lucide-react";
import type { RefObject } from "react";
import { ListEmptyState } from "../../../components/ui/ListEmptyState";
import { Pagination } from "../../../components/ui/Pagination";
import { TicketCardsSkeleton } from "../../../components/ui/Skeleton";
import type { TicketListItemResponse, TicketListResponse } from "../../../types/api";
import type { TicketOriginFilter } from "../ticketLegacy";
import { TicketCard } from "./TicketCard";
import { CARD_PAGE_SIZES, cardDepartmentLabel } from "./ticketListModel";

interface TicketCardGridProps {
  origin: TicketOriginFilter;
  data: TicketListResponse | null;
  rows: TicketListItemResponse[];
  loading: boolean;
  /** Con error no se muestra el esqueleto: el aviso ya está en el recibo. */
  hasError: boolean;
  pageSize: number;
  /** Teléfono: una columna de tarjetas compactas y paginación en botones grandes. */
  compact: boolean;
  hasCriteria: boolean;
  onClearCriteria: () => void;
  gridRef: RefObject<HTMLDivElement | null>;
  departmentPathById: ReadonlyMap<number, string>;
  selectedIds: ReadonlySet<number>;
  onToggleSelect: (id: number) => void;
  onOpen: (id: number) => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

/** Las tarjetas flotan directamente sobre el lienzo tintado (sin anidar tarjetas), con su paginación debajo. */
export function TicketCardGrid({
  origin,
  data,
  rows,
  loading,
  hasError,
  pageSize,
  compact,
  hasCriteria,
  onClearCriteria,
  gridRef,
  departmentPathById,
  selectedIds,
  onToggleSelect,
  onOpen,
  onPageChange,
  onPageSizeChange,
}: TicketCardGridProps) {
  if (loading) {
    return hasError ? null : <TicketCardsSkeleton count={pageSize} compact={compact} />;
  }

  if (rows.length === 0) {
    return (
      <section className="overflow-hidden rounded-card border border-line bg-white shadow-card">
        <ListEmptyState
          icon={TicketIcon}
          isFiltered={hasCriteria}
          filteredTitle="Ningún ticket coincide con estos criterios."
          onClearFilters={onClearCriteria}
          emptyTitle={origin === "legacy" ? "El histórico está vacío." : "Todavía no hay tickets."}
          emptyDescription={
            origin === "legacy"
              ? "Aquí verás los tickets migrados del sistema anterior."
              : "Se crean desde un correo de la bandeja o a mano con «Nuevo ticket»."
          }
        />
      </section>
    );
  }

  return (
    <div className="plf-results-in">
      <div
        ref={gridRef}
        className={
          compact ? "grid grid-cols-1 gap-2.5" : "grid auto-rows-fr grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3"
        }
      >
        {rows.map((t) => (
          <TicketCard
            key={t.id}
            ticket={t}
            checked={selectedIds.has(t.id)}
            department={cardDepartmentLabel(t, departmentPathById)}
            compact={compact}
            onToggleSelect={onToggleSelect}
            onOpen={onOpen}
          />
        ))}
      </div>

      {data && data.total > 0 && (
        <div className="mt-2">
          <Pagination
            page={data.page}
            pageSize={data.pageSize}
            total={data.total}
            totalPages={data.totalPages}
            onPageChange={onPageChange}
            onPageSizeChange={onPageSizeChange}
            layout={compact ? "compact" : "toolbar"}
            pageSizes={CARD_PAGE_SIZES}
            rowsLabel="Tarjetas"
            noun="tickets"
            nounSingular="ticket"
          />
        </div>
      )}
    </div>
  );
}
