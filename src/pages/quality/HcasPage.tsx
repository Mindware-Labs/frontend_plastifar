import { FileSpreadsheet, FileText, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ModuleHeader } from "../../components/app/ModuleHeader";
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
import { exportHcasListToExcel, exportHcasListToPdf } from "../../lib/hcaListExport";
import { HcaSummaryDrawer } from "./HcaSummaryDrawer";
import { HcaCard } from "./list/HcaCard";
import { HcaFiltersSheet } from "./list/HcaFiltersSheet";
import { hcaListState, hcaReturnSnapshot } from "./list/hcaListModel";
import { HcaListToolbar } from "./list/HcaListToolbar";
import { HcaStatusSummary } from "./list/HcaStatusSummary";
import { HcaTable } from "./list/HcaTable";
import { useHcaDirectory } from "./list/useHcaDirectory";
import { useHcaFilterCatalogs } from "./list/useHcaFilterCatalogs";

/** Listado de HCA («Hecho, Causa y Acción», PF-FOR-109), con resumen lateral, ficha completa y exportación de lo marcado; en teléfono, tarjetas. */
export function HcasPage() {
  const navigate = useNavigate();
  const phone = useIsMobile(639);
  const { plantOptions, productLineOptions } = useHcaFilterCatalogs();
  const directory = useHcaDirectory();
  const { rows, data, error, listLoading, summarySheetId } = directory;

  const { selectedIds, pageState, toggleSelect, togglePage, clearSelection } = useTablePageSelection(
    rows.map((r) => r.id),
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
        action: "exportar-hca-excel",
        doneTitle: "Excel descargado",
        failedTitle: "No se pudo generar el Excel",
        run: exportHcasListToExcel,
      },
      {
        key: "pdf",
        label: "Exportar PDF",
        icon: <FileText className="h-3.5 w-3.5 text-rose-600" />,
        action: "exportar-hca-pdf",
        doneTitle: "PDF descargado",
        failedTitle: "No se pudo generar el PDF",
        run: exportHcasListToPdf,
      },
    ],
    (count) => `${count} HCA en el archivo`,
  );

  const getReturnSnapshot = () => {
    if (summarySheetId === null) return null;
    const row = cache.get(summarySheetId) ?? rows.find((r) => r.id === summarySheetId);
    return hcaReturnSnapshot(row, hcaListState(directory.filters, directory.page, summarySheetId), captureListScrollY());
  };

  // En teléfono las etiquetas salen de la cabecera y bajan, altas para el dedo, sobre la lista.
  const summary = (
    <HcaStatusSummary counts={directory.counts} chip={directory.filters.chip} onSelectChip={directory.selectChip} touch={phone} />
  );
  const header = <ModuleHeader title="Hecho, Causa y Acción (HCA)" summary={phone ? undefined : summary} />;
  const notices = error && (
    <ErrorRetry className="mb-3" onRetry={directory.refresh}>
      {error}
    </ErrorRetry>
  );
  const drawer = summarySheetId !== null && (
    <HcaSummaryDrawer
      sheetId={summarySheetId}
      getReturnSnapshot={getReturnSnapshot}
      onClose={() => directory.setSummarySheetId(null)}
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
              placeholder="Buscar HCA…"
              activeFilters={directory.sheetActiveCount}
              renderFilters={(close) => (
                <HcaFiltersSheet
                  directory={directory}
                  plantOptions={plantOptions}
                  productLineOptions={productLineOptions}
                  onClose={close}
                />
              )}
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
            skeletonLabel="Cargando HCA"
            hasCriteria={!directory.unfiltered}
            onClearCriteria={directory.clearAllFilters}
            empty={{
              icon: ShieldCheck,
              filteredTitle: "Ninguna HCA coincide con este filtro o búsqueda.",
              emptyTitle: "Todavía no hay HCA registradas.",
              emptyDescription: "Las HCA se generan y gestionan derivadas directamente desde un ticket o reclamación.",
            }}
            noun="HCA"
            nounSingular="HCA"
            onPageChange={directory.setPage}
            onPageSizeChange={directory.setPageSize}
            renderCard={(item) => (
              <HcaCard
                key={item.id}
                item={item}
                checked={selectedIds.has(item.id)}
                onToggleSelect={toggleSelect}
                onOpenSummary={directory.setSummarySheetId}
                onOpenDocument={(id) => navigate(`/calidad/hca/${id}?documento=1`)}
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
              <HcaListToolbar directory={directory} plantOptions={plantOptions} productLineOptions={productLineOptions} />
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
                noun="HCA"
                nounSingular="HCA"
              />
            )
          }
        >
          {listLoading ? (
            error === null && <TableSkeleton rows={directory.filters.pageSize} columns={8} />
          ) : rows.length === 0 ? (
            <ListEmptyState
              icon={ShieldCheck}
              isFiltered={!directory.unfiltered}
              filteredTitle="Ninguna HCA coincide con este filtro o búsqueda."
              onClearFilters={directory.clearAllFilters}
              emptyTitle="Todavía no hay HCA registradas."
              emptyDescription="Las HCA se generan y gestionan derivadas directamente desde un ticket o reclamación."
            />
          ) : (
            <HcaTable
              rows={rows}
              sortOf={directory.sortOf}
              pageState={pageState}
              onTogglePage={togglePage}
              selectedIds={selectedIds}
              onToggleSelect={toggleSelect}
              onOpenSummary={directory.setSummarySheetId}
              onOpenDocument={(id) => navigate(`/calidad/hca/${id}?documento=1`)}
            />
          )}
        </ListPanel>
      </div>

      {drawer}
    </div>
  );
}
