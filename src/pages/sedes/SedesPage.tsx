import { Ban, CheckCircle2, MapPin, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { sedesApi } from "../../api/sedes";
import { ModuleHeader } from "../../components/app/ModuleHeader";
import { PhoneCardList } from "../../components/phone-list/PhoneCardList";
import { PhoneFilterSheet, SheetSortFields } from "../../components/phone-list/PhoneFilterSheet";
import { PhoneListControls } from "../../components/phone-list/PhoneListControls";
import { PhoneListShell } from "../../components/phone-list/PhoneListShell";
import { ListEmptyState } from "../../components/ui/ListEmptyState";
import { EmptyResult } from "../../components/ui/EmptyResult";
import { ErrorRetry } from "../../components/ui/ErrorRetry";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { ClearFiltersButton } from "../../components/ui/FilterDropdown";
import { ListPanel } from "../../components/ui/ListPanel";
import { Pagination } from "../../components/ui/Pagination";
import { SearchInput } from "../../components/ui/SearchInput";
import { TableSkeleton } from "../../components/ui/Skeleton";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useIsMobile } from "../../hooks/useIsMobile";
import { useLoadErrorReceipt } from "../../hooks/useNoticeReceipts";
import { useReceipts } from "../../context/useReceipts";
import { usePagedList } from "../../hooks/usePagedList";
import { usePermissions } from "../../hooks/usePermissions";
import { useTablePageSelection } from "../../hooks/useTablePageSelection";
import type { Sede, SedeQuery } from "../../types/sedes";
import { SedeModal } from "./SedeModal";
import { SedeCard } from "./list/SedeCard";
import { SedesSummary, type SedeChipKey } from "./list/SedesSummary";
import { SedesTable } from "./list/SedesTable";
import { useSedeActions } from "./list/useSedeActions";

type PagedSedeQuery = SedeQuery & { page: number };

/** Lista vacía estable: un arreglo nuevo por render rompería el useMemo de pageIds. */
const NO_SEDES: Sede[] = [];

/** Catalog of physical sedes; on phones, cards. */
export function SedesPage() {
  const { can } = usePermissions();
  const canWrite = can("sedes.write") || can("settings.write");
  const phone = useIsMobile(639);

  const receipts = useReceipts();
  const [search, setSearch] = useState("");
  const [chip, setChip] = useState<SedeChipKey>("todos");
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

  const clearCriteria = () => {
    setSearch("");
    setChip("todos");
    setPage(1);
  };
  const bulkActions = [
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
  ];

  // On phones the tags leave the header and drop, finger-sized, above the cards.
  const summary = <SedesSummary counts={counts} chip={chip} onSelect={setChip} touch={phone} />;
  const header = (
    <ModuleHeader
      title="Sedes"
      summary={phone ? undefined : summary}
      action={
        canWrite &&
        !phone && (
          <Button size="sm" onClick={() => setModal("nuevo")} disabled={busyId !== null}>
            <Plus className="h-[15px] w-[15px]" />
            Nueva sede
          </Button>
        )
      }
    />
  );
  const dialogs = (
    <>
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
    </>
  );

  if (phone) {
    return (
      <>
        <PhoneListShell
          controls={
            <PhoneListControls
              search={search}
              onSearch={setSearch}
              placeholder="Buscar sedes…"
              renderFilters={(close) => (
                // Status lives in the tags and the search above: the sheet only holds the page size.
                <PhoneFilterSheet
                  eyebrow="Sedes"
                  doneLabel={data === null ? "Listo" : `Ver ${data.total} ${data.total === 1 ? "sede" : "sedes"}`}
                  canClear={false}
                  onClear={() => {}}
                  onClose={close}
                >
                  <SheetSortFields pageSize={pageSize} onPageSizeChange={setPageSize} noun="sedes" />
                </PhoneFilterSheet>
              )}
              selection={{
                count: canWrite ? selectedIds.size : 0,
                pageState,
                busy: bulkBusy,
                onTogglePage: togglePage,
                onClear: clearSelection,
                actions: bulkActions,
              }}
              trailing={
                canWrite ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setModal("nuevo")}
                    disabled={busyId !== null}
                    aria-label="Nueva sede"
                    title="Nueva sede"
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
            // With stale cards on screen the load receipt reports the failure instead.
            listLoading && error !== null ? (
              <ErrorRetry className="mb-3" onRetry={refresh}>
                {error}
              </ErrorRetry>
            ) : null
          }
        >
          <PhoneCardList
            rows={rows}
            data={data}
            loading={listLoading}
            hasError={error !== null}
            pageSize={pageSize}
            skeletonLabel="Cargando las sedes"
            hasCriteria={isFiltering}
            onClearCriteria={clearCriteria}
            empty={{
              icon: MapPin,
              filteredTitle: "Ninguna sede coincide con este filtro o búsqueda.",
              emptyTitle: "Todavía no hay ninguna sede registrada.",
              emptyDescription: canWrite
                ? "Registra la primera con el botón «+» de arriba."
                : "Cuando se registren sedes, aparecerán aquí.",
            }}
            noun="sedes"
            nounSingular="sede"
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            renderCard={(sede) => (
              <SedeCard
                key={sede.id}
                sede={sede}
                canWrite={canWrite}
                checked={selectedIds.has(sede.id)}
                busy={busyId === sede.id || bulkBusy}
                onToggleSelect={toggleSelect}
                onEdit={setModal}
                onToggle={actions.askToggle}
                onDelete={actions.askDelete}
              />
            )}
          />
        </PhoneListShell>
        {dialogs}
      </>
    );
  }

  return (
    <div className="flex h-full flex-col">
      {header}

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
                  actions: bulkActions,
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
              <EmptyResult message="Ninguna sede coincide con este filtro o búsqueda." onClear={clearCriteria} />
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

      {dialogs}
    </div>
  );
}
