import { Ban, CheckCircle2, MapPin, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { sedesApi } from "../../api/sedes";
import { ModuleHeader } from "../../components/app/ModuleHeader";
import { ListEmptyState } from "../../components/ui/ListEmptyState";
import { EmptyResult } from "../../components/ui/EmptyResult";
import { ErrorRetry } from "../../components/ui/ErrorRetry";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { ClearFiltersButton } from "../../components/ui/FilterDropdown";
import { HeaderTag } from "../../components/ui/HeaderTag";
import { ListPanel } from "../../components/ui/ListPanel";
import { Pagination } from "../../components/ui/Pagination";
import { SearchInput } from "../../components/ui/SearchInput";
import { TableSkeleton } from "../../components/ui/Skeleton";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useLoadErrorReceipt } from "../../hooks/useNoticeReceipts";
import { useReceipts } from "../../context/useReceipts";
import { usePagedList } from "../../hooks/usePagedList";
import { usePermissions } from "../../hooks/usePermissions";
import { useTablePageSelection } from "../../hooks/useTablePageSelection";
import type { Sede, SedeQuery } from "../../types/sedes";
import { SedeModal } from "./SedeModal";
import { SedesTable } from "./list/SedesTable";
import { useSedeActions } from "./list/useSedeActions";

type ChipKey = "todos" | "activos" | "inactivos";
type PagedSedeQuery = SedeQuery & { page: number };

/** Lista vacía estable: un arreglo nuevo por render rompería el useMemo de pageIds. */
const NO_SEDES: Sede[] = [];

export function SedesPage() {
  const { can } = usePermissions();
  const canWrite = can("settings.write");

  const receipts = useReceipts();
  const [search, setSearch] = useState("");
  const [chip, setChip] = useState<ChipKey>("todos");
  const [pageSize, setPageSize] = useState(15);

  const [modal, setModal] = useState<"nuevo" | Sede | null>(null);

  const debouncedSearch = useDebouncedValue(search).trim();

  const { data, isStale, error, page, setPage, refresh } = usePagedList<
    PagedSedeQuery,
    Awaited<ReturnType<typeof sedesApi.list>>
  >({
    queryKey: ["sedes"],
    fetch: sedesApi.list,
    criteria: {
      pageSize,
      search: debouncedSearch || undefined,
      status: chip === "todos" ? undefined : chip,
      includeInactive: true,
      sort: "recientes",
    },
    fallbackError: "No se pudieron cargar las sedes",
  });

  // El aviso en línea cubre la carga inicial; el toast solo avisa cuando
  // la tabla sigue mostrando datos previos y el aviso no se ve.
  useLoadErrorReceipt(data === null || isStale ? null : error, "sedes-list", refresh);

  const listLoading = data === null || isStale;
  const rows = isStale || !data ? NO_SEDES : data.items;
  const counts = data?.counts;
  const isFiltering = debouncedSearch !== "" || chip !== "todos";

  const pageIds = useMemo(() => rows.map((row) => row.id), [rows]);
  const { selectedIds, pageState, togglePage, toggleSelect, clearSelection } =
    useTablePageSelection(pageIds, JSON.stringify([debouncedSearch, chip]));

  const actions = useSedeActions({ selectedIds, clearSelection, refresh });
  const { busyId, bulkBusy } = actions;

  return (
    <div className="flex h-full flex-col">
      <ModuleHeader
        title="Sedes"
        summary={
          counts ? (
            <div className="flex flex-wrap items-center gap-1.5 tabular-nums">
              <HeaderTag
                label={counts.all === 1 ? "sede" : "sedes"}
                count={counts.all}
                active={chip === "todos"}
                onClick={() => setChip("todos")}
                tone="neutral"
                title="Mostrar todas las sedes"
              />
              <span aria-hidden className="text-zinc-300">·</span>
              <HeaderTag
                label={counts.active === 1 ? "activa" : "activas"}
                count={counts.active}
                active={chip === "activos"}
                onClick={() => setChip("activos")}
                tone="emerald"
                dot
                title="Filtrar por sedes activas"
              />
              <span aria-hidden className="text-zinc-300">·</span>
              <HeaderTag
                label={counts.inactive === 1 ? "inactiva" : "inactivas"}
                count={counts.inactive}
                active={chip === "inactivos"}
                onClick={() => setChip("inactivos")}
                tone="red"
                dot
                title="Filtrar por sedes inactivas"
              />
            </div>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[12px] text-faint">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-zinc-300" />
              Cargando catálogo de sedes…
            </span>
          )
        }
        action={
          canWrite && (
            <Button size="sm" onClick={() => setModal("nuevo")} disabled={busyId !== null}>
              <Plus className="h-[15px] w-[15px]" />
              Nueva sede
            </Button>
          )
        }
      />

      <div className="min-h-0 flex-1 overflow-y-auto pb-8">
        <ListPanel
          toolbar={
            <div className="flex flex-wrap items-center justify-between gap-3 w-full">
              <div className="flex flex-wrap items-center gap-2">
                <SearchInput
                  value={search}
                  onChange={setSearch}
                  placeholder="Buscar sede por nombre o dirección…"
                  className="w-full sm:w-[300px]"
                />
                {isFiltering && (
                  <ClearFiltersButton
                    onClick={() => {
                      setSearch("");
                      setChip("todos");
                    }}
                  />
                )}
              </div>
            </div>
          }
          selection={
            canWrite && selectedIds.size > 0
              ? {
                  count: selectedIds.size,
                  pageState,
                  busy: bulkBusy,
                  onTogglePage: togglePage,
                  onClear: clearSelection,
                  actions: [
                    {
                      key: "activate",
                      label: "Reactivar",
                      icon: <CheckCircle2 aria-hidden className="h-3.5 w-3.5 text-emerald-600" />,
                      onClick: actions.askBulkActivate,
                    },
                    {
                      key: "deactivate",
                      label: "Desactivar",
                      icon: <Ban aria-hidden className="h-3.5 w-3.5 text-amber-600" />,
                      onClick: actions.askBulkDeactivate,
                    },
                    {
                      key: "delete",
                      label: "Eliminar",
                      icon: <Trash2 aria-hidden className="h-3.5 w-3.5 text-brand-red" />,
                      onClick: actions.askBulkDelete,
                    },
                  ],
                }
              : undefined
          }
          footer={
            data && data.total > 0 && (
              <Pagination
                loading={listLoading}
                page={page}
                pageSize={pageSize}
                total={data.total}
                totalPages={data.totalPages}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                noun="sedes"
              />
            )
          }
        >
          {listLoading ? (
            error !== null ? (
            <ErrorRetry className="p-4" onRetry={refresh}>{error}</ErrorRetry>
          ) : (
            <TableSkeleton rows={pageSize} columns={5} />
          )
          ) : rows.length === 0 ? (
            isFiltering ? (
              <EmptyResult
                message="Ninguna sede coincide con este filtro o búsqueda."
                onClear={() => {
                  setSearch("");
                  setChip("todos");
                  setPage(1);
                }}
              />
            ) : (
              <ListEmptyState
                icon={MapPin}
                isFiltered={false}
                filteredTitle=""
                emptyTitle="Todavía no hay ninguna sede registrada."
                action={
                  canWrite && (
                    <Button size="sm" onClick={() => setModal("nuevo")}>
                      <Plus className="h-[15px] w-[15px]" />
                      Nueva sede
                    </Button>
                  )
                }
              />
            )
          ) : (
            <SedesTable
              rows={rows}
              canWrite={canWrite}
              pageState={pageState}
              selectedIds={selectedIds}
              busyId={busyId}
              bulkBusy={bulkBusy}
              onTogglePage={togglePage}
              onToggleSelect={toggleSelect}
              onEdit={setModal}
              onToggle={actions.askToggle}
              onDelete={actions.askDelete}
            />
          )}
        </ListPanel>
      </div>

      {modal !== null && (
        <SedeModal
          sede={modal === "nuevo" ? undefined : modal}
          onClose={() => setModal(null)}
          onSaved={(saved) => {
            const isEdit = modal !== "nuevo";
            receipts.done({
              action: isEdit ? "editar-sede" : "crear-sede",
              title: isEdit ? "Sede actualizada" : "Sede creada exitosamente",
              detail: saved.name,
            });
            refresh();
          }}
        />
      )}

      {actions.confirmation && <ConfirmDialog {...actions.confirmation} onClose={actions.closeConfirmation} />}
    </div>
  );
}
