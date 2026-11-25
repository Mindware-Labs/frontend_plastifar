import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { ListEmptyState } from "../ui/ListEmptyState";
import { Pagination } from "../ui/Pagination";
import { TicketCardsSkeleton } from "../ui/Skeleton";

interface PhoneCardListProps<T extends { id: number }> {
  rows: T[];
  /** Datos de la página actual; null mientras no llega la primera respuesta. */
  data: { page: number; pageSize: number; total: number; totalPages: number } | null;
  loading: boolean;
  /** Con error no se muestra el esqueleto: el aviso ya está sobre la lista. */
  hasError: boolean;
  pageSize: number;
  skeletonLabel: string;
  hasCriteria: boolean;
  onClearCriteria: () => void;
  empty: { icon: LucideIcon; filteredTitle: string; emptyTitle: string; emptyDescription: string };
  noun: string;
  nounSingular: string;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  renderCard: (row: T) => ReactNode;
}

/** Listado en una columna de tarjetas, con su paginación táctil debajo; en teléfono sustituye a la tabla. */
export function PhoneCardList<T extends { id: number }>({
  rows,
  data,
  loading,
  hasError,
  pageSize,
  skeletonLabel,
  hasCriteria,
  onClearCriteria,
  empty,
  noun,
  nounSingular,
  onPageChange,
  onPageSizeChange,
  renderCard,
}: PhoneCardListProps<T>) {
  if (loading) {
    return hasError ? null : <TicketCardsSkeleton count={pageSize} compact label={skeletonLabel} />;
  }

  if (rows.length === 0) {
    return (
      <section className="overflow-hidden rounded-card border border-line bg-white shadow-card">
        <ListEmptyState
          icon={empty.icon}
          isFiltered={hasCriteria}
          filteredTitle={empty.filteredTitle}
          onClearFilters={onClearCriteria}
          emptyTitle={empty.emptyTitle}
          emptyDescription={empty.emptyDescription}
        />
      </section>
    );
  }

  return (
    <div className="plf-results-in">
      <div className="grid grid-cols-1 gap-2.5">{rows.map((row) => renderCard(row))}</div>

      {data && data.total > 0 && (
        <div className="mt-2">
          <Pagination
            page={data.page}
            pageSize={data.pageSize}
            total={data.total}
            totalPages={data.totalPages}
            onPageChange={onPageChange}
            onPageSizeChange={onPageSizeChange}
            layout="compact"
            noun={noun}
            nounSingular={nounSingular}
          />
        </div>
      )}
    </div>
  );
}
