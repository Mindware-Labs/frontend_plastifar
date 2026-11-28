import { Plus, type LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { PhoneCardList } from "../../../components/phone-list/PhoneCardList";
import { PhoneListControls } from "../../../components/phone-list/PhoneListControls";
import { PhoneListShell } from "../../../components/phone-list/PhoneListShell";
import { Button } from "../../../components/ui/Button";
import { ErrorRetry } from "../../../components/ui/ErrorRetry";

type Selection = ComponentProps<typeof PhoneListControls>["selection"];

/** Sections without bulk actions still feed the controls an empty selection. */
const NO_SELECTION: Selection = {
  count: 0,
  pageState: false,
  busy: false,
  onTogglePage: () => {},
  onClear: () => {},
  actions: [],
};

interface SettingsPhoneListProps<T extends { id: number }> {
  header: ReactNode;
  summary: ReactNode;
  search: string;
  onSearch: (value: string) => void;
  placeholder: string;
  /** Only sections with their own filters get the sheet button. */
  filters?: { activeCount: number; render: (close: () => void) => ReactNode };
  selection?: Selection;
  /** The section's primary action, as a square "+" at the end of the controls row. */
  create?: { label: string; onClick: () => void; disabled?: boolean };
  /** Load failure with nothing on screen; with stale rows the load receipt reports it instead. */
  error: string | null;
  onRetry: () => void;
  rows: T[];
  data: { page: number; pageSize: number; total: number; totalPages: number } | null;
  loading: boolean;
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

/** Phone layout shared by every Configuración catalog: fixed controls row, header and tags, then one column of cards. */
export function SettingsPhoneList<T extends { id: number }>({
  header,
  summary,
  search,
  onSearch,
  placeholder,
  filters,
  selection = NO_SELECTION,
  create,
  error,
  onRetry,
  loading,
  ...list
}: SettingsPhoneListProps<T>) {
  return (
    <PhoneListShell
      controls={
        <PhoneListControls
          search={search}
          onSearch={onSearch}
          placeholder={placeholder}
          activeFilters={filters?.activeCount}
          renderFilters={filters?.render}
          selection={selection}
          trailing={
            create ? (
              <Button
                type="button"
                size="sm"
                onClick={create.onClick}
                disabled={create.disabled}
                aria-label={create.label}
                title={create.label}
                className="!h-10 w-10 shrink-0 !px-0"
              >
                <Plus className="size-5" strokeWidth={2.5} />
              </Button>
            ) : null
          }
        />
      }
      header={header}
      summary={summary}
      notices={
        loading && error !== null ? (
          <ErrorRetry className="mb-3" onRetry={onRetry}>
            {error}
          </ErrorRetry>
        ) : null
      }
    >
      <PhoneCardList {...list} loading={loading} hasError={error !== null} />
    </PhoneListShell>
  );
}
