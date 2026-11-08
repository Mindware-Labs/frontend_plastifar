import { Inbox } from "lucide-react";
import { ScrollArea } from "../../../components/shadcn/scroll-area";
import { ListEmptyState } from "../../../components/ui/ListEmptyState";
import { InboxListSkeleton } from "../../../components/ui/Skeleton";
import type { EmailSummaryResponse } from "../../../types/api";
import { ConversationRow } from "../ConversationRow";

interface InboxConversationListProps {
  loading: boolean;
  pageSize: number;
  rows: EmailSummaryResponse[];
  /** Sin búsqueda ni filtros: el vacío es de la carpeta, no del filtro. */
  unfiltered: boolean;
  emptyText: string;
  onClearFilters: () => void;
  starOverrides: Record<number, boolean>;
  starPendingIds: ReadonlySet<number>;
  selectedId: number | null;
  checked: ReadonlySet<number>;
  selectable: boolean;
  onOpen: (email: EmailSummaryResponse) => void;
  onToggle: (email: EmailSummaryResponse, shiftKey: boolean) => void;
  /** Sin permiso de gestionar correo no se ofrece la estrella. */
  onToggleStar?: (id: number) => void;
}

/** Lista de conversaciones de la carpeta, con su esqueleto y sus estados vacíos. */
export function InboxConversationList({
  loading,
  pageSize,
  rows,
  unfiltered,
  emptyText,
  onClearFilters,
  starOverrides,
  starPendingIds,
  selectedId,
  checked,
  selectable,
  onOpen,
  onToggle,
  onToggleStar,
}: InboxConversationListProps) {
  if (loading) {
    return (
      <div className="min-h-0 flex-1 overflow-hidden">
        <InboxListSkeleton rows={pageSize} />
      </div>
    );
  }

  return (
    <ScrollArea className="min-h-0 flex-1">
      {rows.length === 0 ? (
        <ListEmptyState
          icon={Inbox}
          isFiltered={!unfiltered}
          filteredTitle="Ningún correo coincide con esta búsqueda."
          onClearFilters={onClearFilters}
          emptyTitle={emptyText}
        />
      ) : (
        <div className="flex flex-col gap-1 p-3 pt-0">
          {rows.map((email) => (
            <ConversationRow
              key={email.id}
              email={email}
              starred={starOverrides[email.id] ?? email.starred}
              starPending={starPendingIds.has(email.id)}
              selected={selectedId === email.id}
              checked={checked.has(email.id)}
              selecting={checked.size > 0}
              selectable={selectable}
              onOpen={() => onOpen(email)}
              onToggle={(shiftKey) => onToggle(email, shiftKey)}
              onToggleStar={onToggleStar ? () => onToggleStar(email.id) : undefined}
            />
          ))}
        </div>
      )}
    </ScrollArea>
  );
}
