import { FileSpreadsheet, FileText, PackageMinus } from "lucide-react";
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
import { exportWithdrawalsListToExcel, exportWithdrawalsListToPdf } from "../../lib/withdrawalListExport";
import { useWithdrawalDirectory } from "./list/useWithdrawalDirectory";
import { WithdrawalCard } from "./list/WithdrawalCard";
import { WithdrawalFiltersSheet } from "./list/WithdrawalFiltersSheet";
import { WithdrawalListToolbar } from "./list/WithdrawalListToolbar";
import { WITHDRAWAL_CHIPS, withdrawalExportDetail, withdrawalReturnSnapshot } from "./list/withdrawalListModel";
import { WithdrawalTable } from "./list/WithdrawalTable";
import { withdrawalStatusChipTone } from "./WithdrawalStatusBadge";
import { WithdrawalSummaryDrawer } from "./WithdrawalSummaryDrawer";

/** RF-W6: listado paginado con selección múltiple, exportación y resumen en drawer; en teléfono, tarjetas. */
export function WithdrawalsPage() {
  const navigate = useNavigate();
  const phone = useIsMobile(639);
  const directory = useWithdrawalDirectory();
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
        action: "exportar-retiros-excel",
        doneTitle: "Excel descargado",
        failedTitle: "No se pudo generar el Excel",
        run: exportWithdrawalsListToExcel,
      },
      {
        key: "pdf",
        label: "Exportar PDF",
        icon: <FileText className="h-3.5 w-3.5 text-rose-600" />,
        action: "exportar-retiros-pdf",
        doneTitle: "PDF descargado",
        failedTitle: "No se pudo generar el PDF",
        run: exportWithdrawalsListToPdf,
      },
    ],
    withdrawalExportDetail,
  );

  const getReturnSnapshot = () => {
    if (summaryId === null) return null;
    const row = cache.get(summaryId) ?? rows.find((r) => r.id === summaryId);
    return withdrawalReturnSnapshot(row, directory.filters, directory.page, summaryId, captureListScrollY());
  };

  const tags = counts
    ? WITHDRAWAL_CHIPS.map((c) => {
        const count = counts[c.countKey];
        return {
          key: c.key,
          label: count === 1 ? c.singular : c.plural,
          count,
          tone: c.status ? withdrawalStatusChipTone(c.status) : ("neutral" as const),
          dot: c.dot,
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
      loadingLabel="Cargando las solicitudes de retiro de mercancía…"
      touch={phone}
    />
  );
  const header = <ModuleHeader title="Retiros" summary={phone ? undefined : summary} />;
  const notices = error && (
    <ErrorRetry className="mb-3" onRetry={directory.refresh}>
      {error}
    </ErrorRetry>
  );
  const drawer = summaryId !== null && (
    <WithdrawalSummaryDrawer
      withdrawalId={summaryId}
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
              placeholder="Buscar retiros…"
              activeFilters={directory.sheetActiveCount}
              renderFilters={(close) => <WithdrawalFiltersSheet directory={directory} onClose={close} />}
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
            skeletonLabel="Cargando solicitudes de retiro"
            hasCriteria={!directory.unfiltered}
            onClearCriteria={directory.clearFilters}
            empty={{
              icon: PackageMinus,
              filteredTitle: "Ninguna solicitud coincide con este filtro o búsqueda.",
              emptyTitle: "Todavía no hay solicitudes de retiro registradas.",
              emptyDescription: "Se registran desde el ticket: abre el ticket y entra a la pestaña «Retiro de mercancía».",
            }}
            noun="solicitudes"
            nounSingular="solicitud"
            onPageChange={directory.setPage}
            onPageSizeChange={directory.setPageSize}
            renderCard={(item) => (
              <WithdrawalCard
                key={item.id}
                item={item}
                checked={selectedIds.has(item.id)}
                onToggleSelect={toggleSelect}
                onOpenSummary={directory.setSummaryId}
                onOpenDocument={(id) => navigate(`/retiros/${id}`)}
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
              <WithdrawalListToolbar directory={directory} />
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
                noun="solicitudes"
                nounSingular="solicitud"
              />
            )
          }
        >
          {listLoading ? (
            error === null && <TableSkeleton rows={directory.filters.pageSize} columns={9} />
          ) : rows.length === 0 ? (
            <ListEmptyState
              icon={PackageMinus}
              isFiltered={!directory.unfiltered}
              filteredTitle="Ninguna solicitud coincide con este filtro o búsqueda."
              onClearFilters={directory.clearFilters}
              emptyTitle="Todavía no hay solicitudes de retiro registradas."
              emptyDescription="Se registran desde el ticket: abre el ticket y entra a la pestaña «Retiro de mercancía»."
            />
          ) : (
            <WithdrawalTable
              rows={rows}
              sortOf={directory.sortOf}
              pageState={pageState}
              onTogglePage={togglePage}
              selectedIds={selectedIds}
              onToggleSelect={toggleSelect}
              onOpenSummary={directory.setSummaryId}
              onOpenDocument={(id) => navigate(`/retiros/${id}`)}
            />
          )}
        </ListPanel>
      </div>

      {drawer}
    </div>
  );
}
