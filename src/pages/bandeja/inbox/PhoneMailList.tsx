import { Inbox } from "lucide-react";
import { ListEmptyState } from "../../../components/ui/ListEmptyState";
import { Pagination } from "../../../components/ui/Pagination";
import { InboxListSkeleton } from "../../../components/ui/Skeleton";
import type { EmailListResponse, EmailSummaryResponse } from "../../../types/api";
import { PhoneMailRow } from "../PhoneMailRow";

interface PhoneMailListProps {
  loading: boolean;
  pageSize: number;
  rows: EmailSummaryResponse[];
  data: Pick<EmailListResponse, "total" | "totalPages"> | null;
  page: number;
  /** Sin búsqueda ni filtros: el vacío es de la carpeta, no del filtro. */
  unfiltered: boolean;
  emptyText: string;
  onClearFilters: () => void;
  starOverrides: Record<number, boolean>;
  starPendingIds: ReadonlySet<number>;
  checked: ReadonlySet<number>;
  selectable: boolean;
  onOpen: (email: EmailSummaryResponse) => void;
  onToggle: (email: EmailSummaryResponse, shiftKey: boolean) => void;
  /** Sin permiso de gestionar correo no se ofrece la estrella. */
  onToggleStar?: (id: number) => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

/** Lista de conversaciones de la carpeta en una columna de filas táctiles, con su paginación debajo; en teléfono sustituye al panel doble. */
export function PhoneMailList({
  loading,
  pageSize,
  rows,
  data,
  page,
  unfiltered,
  emptyText,
  onClearFilters,
  starOverrides,
  starPendingIds,
  checked,
  selectable,
  onOpen,
  onToggle,
  onToggleStar,
  onPageChange,
  onPageSizeChange,
}: PhoneMailListProps) {
  if (loading) {
    return (
      <div className="-mx-3 overflow-hidden">
        <InboxListSkeleton rows={Math.min(pageSize, 8)} />
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <section className="overflow-hidden rounded-card border border-line bg-white shadow-card">
        <ListEmptyState
          icon={Inbox}
          isFiltered={!unfiltered}
          filteredTitle="Ningún correo coincide con esta búsqueda."
          onClearFilters={onClearFilters}
          emptyTitle={emptyText}
        />
      </section>
    );
  }

  return (
    <div className="plf-results-in">
      <div className="flex flex-col gap-1.5">
        {rows.map((email) => (
          <PhoneMailRow
            key={email.id}
            email={email}
            starred={starOverrides[email.id] ?? email.starred}
            starPending={starPendingIds.has(email.id)}
            checked={checked.has(email.id)}
            selecting={checked.size > 0}
            selectable={selectable}
            onOpen={() => onOpen(email)}
            onToggle={(shiftKey) => onToggle(email, shiftKey)}
            onToggleStar={onToggleStar ? () => onToggleStar(email.id) : undefined}
          />
        ))}
      </div>

      {data && data.total > 0 && (
        <div className="mt-2">
          <Pagination
            page={page}
            pageSize={pageSize}
            total={data.total}
            totalPages={data.totalPages}
            onPageChange={onPageChange}
            onPageSizeChange={onPageSizeChange}
            layout="compact"
            noun="conversaciones"
            nounSingular="conversación"
          />
        </div>
      )}
    </div>
  );
}
