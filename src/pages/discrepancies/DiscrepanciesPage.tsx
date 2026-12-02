import { FileSpreadsheet, FileText, ShieldAlert } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ModuleHeader } from "../../components/app/ModuleHeader";
import { StatusTagSummary } from "../../components/app/StatusTagSummary";
import { PhoneCardList } from "../../components/phone-list/PhoneCardList";
import { PhoneListControls } from "../../components/phone-list/PhoneListControls";
import { PhoneListShell } from "../../components/phone-list/PhoneListShell";
import { ErrorRetry } from "../../components/ui/ErrorRetry";
import { ListEmptyState } from "../../components/ui/ListEmptyState";
import { ListPanel } from "../../components/ui/ListPanel";
import { Pagination } from "../../components/ui/Pagination";
import { TableSkeleton } from "../../components/ui/Skeleton";
import { TableSelectionBar } from "../../components/ui/TableSelectionBar";
import { useBulkExportActions } from "../../hooks/useBulkExportActions";
import { useIsMobile } from "../../hooks/useIsMobile";
import { useSelectedRows } from "../../hooks/useSelectedRows";
import { useTablePageSelection } from "../../hooks/useTablePageSelection";
import { captureListScrollY } from "../../lib/enterpriseListReturn";
import { exportDiscrepanciesListToExcel, exportDiscrepanciesListToPdf } from "../../lib/discrepancyListExport";
import { discrepancyStatusChipTone } from "./DiscrepancyStatusBadge";
import { DiscrepancySummaryDrawer } from "./DiscrepancySummaryDrawer";
import { DiscrepancyCard } from "./list/DiscrepancyCard";
import { DiscrepancyFiltersSheet } from "./list/DiscrepancyFiltersSheet";
import { DiscrepancyListToolbar } from "./list/DiscrepancyListToolbar";
import { DISCREPANCY_CHIPS, discrepancyExportDetail, discrepancyReturnSnapshot } from "./list/discrepancyListModel";
import { DiscrepancyTable } from "./list/DiscrepancyTable";
import { useDiscrepancyDirectory } from "./list/useDiscrepancyDirectory";

/** RF-D9: listado paginado con selección múltiple, exportación y resumen en drawer; en teléfono, tarjetas. */
export function DiscrepanciesPage() {
  const navigate = useNavigate();
  const phone = useIsMobile(639);
  const directory = useDiscrepancyDirectory();
  const { rows, data, error, listLoading, summaryId, counts } = directory;

  const { selectedIds, pageState, togglePage, toggleSelect, clearSelection } = useTablePageSelection(
    directory.pageIds,
    JSON.stringify({ ...directory.filters, pageSize: null, sort: null }),
  );
  const { cache, selectedItems } = useSelectedRows(rows, selectedIds);
  const bulk = useBulkExportActions(
    selectedItems,
    [
      {
        key: "excel",
        label: "Exportar Excel",
        icon: <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />,
        action: "exportar-discrepancias-excel",
        doneTitle: "Excel descargado",
        failedTitle: "No se pudo generar el Excel",
        run: exportDiscrepanciesListToExcel,
      },
      {
        key: "pdf",
        label: "Exportar PDF",
        icon: <FileText className="h-3.5 w-3.5 text-rose-600" />,
        action: "exportar-discrepancias-pdf",
        doneTitle: "PDF descargado",
        failedTitle: "No se pudo generar el PDF",
        run: exportDiscrepanciesListToPdf,
      },
    ],
    discrepancyExportDetail,
  );

  const getReturnSnapshot = () => {
    if (summaryId === null) return null;
    const row = cache.get(summaryId) ?? rows.find((r) => r.id === summaryId);
    return discrepancyReturnSnapshot(row, directory.filters, directory.page, summaryId, captureListScrollY());
  };

  const tags = counts
    ? DISCREPANCY_CHIPS.map((c) => {
        const count = counts[c.countKey];
        return {
          key: c.key,
          label: count === 1 ? c.singular : c.plural,
          count,
          tone: c.key === "todas" ? ("neutral" as const) : c.key === "hallazgo" ? ("amber" as const) : discrepancyStatusChipTone(c.key),
          dot: c.key !== "todas",
          title: c.title,
        };
      })
    : null;

  // En teléfono las etiquetas salen de la cabecera y bajan, altas para el dedo, sobre la lista.
  const summary = (
    <StatusTagSummary
      tags={tags}
      active={directory.filters.chip}
      onSelect={directory.selectChip}
      loadingLabel="Cargando las investigaciones de discrepancia…"
      touch={phone}
    />
  );
  const header = <ModuleHeader title="Discrepancias" summary={phone ? undefined : summary} />;
  const notices = error && (
    <ErrorRetry className="mb-3" onRetry={directory.refresh}>
      {error}
    </ErrorRetry>
  );
  const drawer = summaryId !== null && (
    <DiscrepancySummaryDrawer
      discrepancyId={summaryId}
      getReturnSnapshot={getReturnSnapshot}
      onClose={() => directory.setSummaryId(null)}
    />
  );
  const enterMotion = directory.listEnterMotion === "back" ? "animate-plf-side-panel-back motion-reduce:animate-none" : "";

  if (phone) {
    return (
      <>
        <PhoneListShell
          className={enterMotion}
          controls={
            <PhoneListControls
              search={directory.filters.search}
              onSearch={directory.setSearch}
              placeholder="Buscar investigaciones…"
              activeFilters={directory.sheetActiveCount}
              renderFilters={(close) => <DiscrepancyFiltersSheet directory={directory} onClose={close} />}
              selection={{
                count: selectedIds.size,
                pageState,
                busy: bulk.busy,
                onTogglePage: togglePage,
                onClear: clearSelection,
                actions: bulk.actions,
              }}
            />
          }
          header={header}
          summary={summary}
          notices={notices}
        >
          <PhoneCardList
            rows={rows}
            data={data}
            loading={listLoading}
            hasError={error !== null}
            pageSize={directory.filters.pageSize}
            skeletonLabel="Cargando investigaciones"
            hasCriteria={!directory.unfiltered}
            onClearCriteria={directory.clearFilters}
            empty={{
              icon: ShieldAlert,
              filteredTitle: "Ninguna investigación coincide con este filtro o búsqueda.",
              emptyTitle: "Todavía no hay investigaciones registradas.",
              emptyDescription: "Se registran desde el ticket: abre el ticket y entra a la pestaña «Discrepancia de carga».",
            }}
            noun="investigaciones"
            nounSingular="investigación"
            onPageChange={directory.setPage}
            onPageSizeChange={directory.setPageSize}
            renderCard={(item) => (
              <DiscrepancyCard
                key={item.id}
                item={item}
                checked={selectedIds.has(item.id)}
                onToggleSelect={toggleSelect}
                onOpenSummary={directory.setSummaryId}
                onOpenDocument={(id) => navigate(`/discrepancias/${id}`)}
              />
            )}
          />
        </PhoneListShell>
        {drawer}
      </>
    );
  }

  return (
    <div className={`flex h-full min-h-0 flex-col ${enterMotion}`}>
      {header}

      {notices}

      <div className="min-h-0 flex-1 overflow-y-auto pb-8">
        <ListPanel
          toolbar={
            selectedIds.size > 0 ? (
              <TableSelectionBar
                count={selectedIds.size}
                pageState={pageState}
                busy={bulk.busy}
                onTogglePage={togglePage}
                onClear={clearSelection}
                actions={bulk.actions}
              />
            ) : (
              <DiscrepancyListToolbar directory={directory} />
            )
          }
          footer={
            data !== null && (
              <Pagination
                loading={listLoading}
                page={data.page}
                pageSize={data.pageSize}
                total={data.total}
                totalPages={data.totalPages}
                onPageChange={directory.setPage}
                onPageSizeChange={directory.setPageSize}
                noun="investigaciones"
                nounSingular="investigación"
              />
            )
          }
        >
          {listLoading ? (
            error === null && <TableSkeleton rows={directory.filters.pageSize} columns={9} />
          ) : rows.length === 0 ? (
            <ListEmptyState
              icon={ShieldAlert}
              isFiltered={!directory.unfiltered}
              filteredTitle="Ninguna investigación coincide con este filtro o búsqueda."
              onClearFilters={directory.clearFilters}
              emptyTitle="Todavía no hay investigaciones registradas."
              emptyDescription="Se registran desde el ticket: abre el ticket y entra a la pestaña «Discrepancia de carga»."
            />
          ) : (
            <DiscrepancyTable
              rows={rows}
              sortOf={directory.sortOf}
              pageState={pageState}
              onTogglePage={togglePage}
              selectedIds={selectedIds}
              onToggleSelect={toggleSelect}
              onOpenSummary={directory.setSummaryId}
              onOpenDocument={(id) => navigate(`/discrepancias/${id}`)}
            />
          )}
        </ListPanel>
      </div>

      {drawer}
    </div>
  );
}
