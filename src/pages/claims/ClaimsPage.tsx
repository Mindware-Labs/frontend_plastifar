import {
  Building2,
  ClipboardList,
  Eye,
  Factory,
  FileSpreadsheet,
  FileText,
  Tag,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { claimsApi, type ClaimListResponse, type ClaimQuery } from "../../api/claims";
import { fetchAllPages } from "../../api/paging";
import { settingsApi } from "../../api/settings";
import { ticketTopicsApi } from "../../api/ticketTopics";
import { ModuleHeader } from "../../components/app/ModuleHeader";
import { StatusTagSummary } from "../../components/app/StatusTagSummary";
import { PhoneCardList } from "../../components/phone-list/PhoneCardList";
import { PhoneListControls } from "../../components/phone-list/PhoneListControls";
import { PhoneListShell } from "../../components/phone-list/PhoneListShell";
import { DataTable, HeadRow, Row, Td, Th } from "../../components/ui/DataTable";
import { ErrorRetry } from "../../components/ui/ErrorRetry";
import {
  ClearFiltersButton,
  DateRangeFilterDropdown,
  FilterDropdown,
  LookupFilterDropdown,
} from "../../components/ui/FilterDropdown";
import { ListPanel } from "../../components/ui/ListPanel";
import { Pagination } from "../../components/ui/Pagination";
import { RowAction } from "../../components/ui/RowAction";
import { SearchInput } from "../../components/ui/SearchInput";
import { SelectBox } from "../../components/ui/SelectBox";
import { ListEmptyState } from "../../components/ui/ListEmptyState";
import { TableSkeleton } from "../../components/ui/Skeleton";
import { TableSelectionBar, type TableSelectionAction } from "../../components/ui/TableSelectionBar";
import { Tooltip } from "../../components/ui/Tooltip";
import { useReceipts } from "../../context/useReceipts";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useIsMobile } from "../../hooks/useIsMobile";
import { usePagedList } from "../../hooks/usePagedList";
import { useSort } from "../../hooks/useSort";
import { useTablePageSelection } from "../../hooks/useTablePageSelection";
import { useEnterpriseListReturnRestore } from "../../hooks/useEnterpriseListReturnRestore";
import { captureListScrollY } from "../../lib/enterpriseListReturn";
import { exportClaimsListToExcel, exportClaimsListToPdf } from "../../lib/claimExcelExport";
import { formatDay } from "../../lib/dates";
import { resolveClientLabel, searchClients } from "../../lib/lookups";
import { parseSortParam } from "../../lib/sortValue";
import { formatAmount } from "../../lib/numbers";
import type { TicketTopicResponse } from "../../types/api";
import { topicRequiresOther, type ClaimStatus, type ClaimSummary } from "../../types/claims";
import type { Plant } from "../../types/settings";
import { ClaimStatusBadge } from "./ClaimStatusBadge";
import { ClaimSummaryDrawer } from "./ClaimSummaryDrawer";
import { ClaimCard } from "./list/ClaimCard";
import { ClaimFiltersSheet, type ClaimFiltersState } from "./list/ClaimFiltersSheet";
import { DEFAULT_CLAIM_SORT_VALUE, type ClaimSortKey } from "./list/claimListModel";
import { enterpriseFormDashboardPath } from "../../lib/enterpriseFormRoutes";

type ChipKey = "todas" | ClaimStatus;

const CHIPS: { key: ChipKey; label: string; status?: string; countKey: "all" | "registered" | "inTreatment" | "closed" }[] = [
  { key: "todas", label: "Todas", countKey: "all" },
  { key: "Registrada", label: "Registradas", status: "Registrada", countKey: "registered" },
  { key: "Cerrada", label: "Cerradas", status: "Cerrada", countKey: "closed" },
];

/** RF-R8: listado paginado de reclamaciones con selección múltiple, exportación en común (... */
export function ClaimsPage() {
  const navigate = useNavigate();
  const receipts = useReceipts();
  const phone = useIsMobile(639);
  const [plants, setPlants] = useState<Plant[]>([]);
  const [topics, setTopics] = useState<TicketTopicResponse[]>([]);

  const [search, setSearch] = useState("");
  const [reason, setReason] = useState("todos");
  const [plantId, setPlantId] = useState("todas");
  const [clientId, setClientId] = useState("todos");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [chip, setChip] = useState<ChipKey>("todas");
  const { sort, sortOf, setSort } = useSort<ClaimSortKey>("fecha", "desc");
  const [pageSize, setPageSize] = useState(10);

  // Resumen modal/drawer
  const [summaryClaimId, setSummaryClaimId] = useState<number | null>(null);

  const [bulkBusy, setBulkBusy] = useState(false);
  const [selectionCache, setSelectionCache] = useState<Map<number, ClaimSummary>>(() => new Map());

  const debouncedSearch = useDebouncedValue(search).trim();

  // Las plantas son catálogo acotado: se recorren enteras para el filtro.
  useEffect(() => {
    fetchAllPages<Plant>((page, size) => settingsApi.plants.list({ page, pageSize: size }))
      .then(setPlants)
      .catch(() => setPlants([]));
  }, []);

  useEffect(() => {
    fetchAllPages<TicketTopicResponse>((page, size) =>
      ticketTopicsApi.list({ page, pageSize: size, status: "activos" }),
    )
      .then(setTopics)
      .catch(() => setTopics([]));
  }, []);

  const criteria: Omit<ClaimQuery, "page"> = {
    pageSize,
    search: debouncedSearch || undefined,
    topicId: reason === "todos" ? undefined : Number(reason),
    plantId: plantId === "todas" ? undefined : Number(plantId),
    clientId: clientId === "todos" ? undefined : Number(clientId),
    from: from || undefined,
    to: to || undefined,
    status: CHIPS.find((c) => c.key === chip)?.status,
    sort: sort.key,
    dir: sort.dir,
  };

  const { data, isStale, error, page, setPage, refresh } = usePagedList<ClaimQuery, ClaimListResponse>({
    fetch: claimsApi.list,
    criteria,
    fallbackError: "No se pudieron cargar las reclamaciones. Vuelve a intentarlo.",
  });

  const listLoading = data === null || isStale;
  const rows = useMemo(() => (isStale ? [] : (data?.items ?? [])), [data?.items, isStale]);
  const counts = data?.counts;

  // Multi-row selection
  const pageIds = useMemo(() => rows.map((r) => r.id), [rows]);
  const { selectedIds, pageState, togglePage, toggleSelect, clearSelection } = useTablePageSelection(
    pageIds,
    JSON.stringify([debouncedSearch, reason, plantId, clientId, from, to, chip]),
  );

  useEffect(() => {
    setSelectionCache((prev) => {
      const next = new Map(prev);
      for (const id of next.keys()) {
        if (!selectedIds.has(id)) next.delete(id);
      }
      for (const row of rows) {
        if (selectedIds.has(row.id)) next.set(row.id, row);
      }
      return next;
    });
  }, [rows, selectedIds]);

  const applyListState = useCallback(
    (state: Record<string, unknown>) => {
      if (typeof state.search === "string") setSearch(state.search);
      if (typeof state.reason === "string") setReason(state.reason);
      if (typeof state.plantId === "string") setPlantId(state.plantId);
      if (typeof state.clientId === "string") setClientId(state.clientId);
      if (typeof state.from === "string") setFrom(state.from);
      if (typeof state.to === "string") setTo(state.to);
      if (typeof state.chip === "string") setChip(state.chip as ChipKey);
      if (typeof state.pageSize === "number") setPageSize(state.pageSize);
      if (typeof state.sortKey === "string" && (state.sortDir === "asc" || state.sortDir === "desc")) {
        setSort({ key: state.sortKey as ClaimSortKey, dir: state.sortDir });
      }
    },
    [setSort],
  );

  const getReturnSnapshot = useCallback(() => {
    if (summaryClaimId === null) return null;
    const row = selectionCache.get(summaryClaimId) ?? rows.find((r) => r.id === summaryClaimId);
    return {
      listPath: "/reclamaciones",
      scrollY: captureListScrollY(),
      bannerTitle: "Reclamaciones",
      bannerDetail: row ? `${row.ticketNumber} · ${row.clientName}` : undefined,
      listState: {
        search,
        reason,
        plantId,
        clientId,
        from,
        to,
        chip,
        pageSize,
        page,
        sortKey: sort.key,
        sortDir: sort.dir,
        summaryId: summaryClaimId,
      },
    };
  }, [
    summaryClaimId,
    selectionCache,
    rows,
    search,
    reason,
    plantId,
    clientId,
    from,
    to,
    chip,
    pageSize,
    page,
    sort.key,
    sort.dir,
  ]);

  const { listEnterMotion } = useEnterpriseListReturnRestore({
    applyListState,
    setPage,
    openSummary: setSummaryClaimId,
    listReady: !listLoading && data !== null,
  });

  const selectedClaims = useMemo(
    () =>
      Array.from(selectedIds)
        .map((id) => selectionCache.get(id))
        .filter((claim): claim is ClaimSummary => claim !== undefined),
    [selectedIds, selectionCache],
  );

  const filtrosPuestos =
    (reason !== "todos" ? 1 : 0) +
    (plantId !== "todas" ? 1 : 0) +
    (clientId !== "todos" ? 1 : 0) +
    (from !== "" ? 1 : 0) +
    (to !== "" ? 1 : 0);

  function clearNarrowFilters() {
    setReason("todos");
    setPlantId("todas");
    setClientId("todos");
    setFrom("");
    setTo("");
    setPage(1);
  }

  const unfiltered = chip === "todas" && filtrosPuestos === 0 && !debouncedSearch;

  // Actividades en común (Bulk actions)
  async function handleBulkExportExcel() {
    if (selectedClaims.length === 0) return;
    try {
      setBulkBusy(true);
      await exportClaimsListToExcel(selectedClaims);
      const count = selectedClaims.length;
      receipts.done({
        action: "exportar-reclamaciones-excel",
        title: "Excel descargado",
        detail: `${count} ${count === 1 ? "reclamación en el archivo" : "reclamaciones en el archivo"}`,
      });
    } catch {
      receipts.failed({
        action: "exportar-reclamaciones-excel",
        title: "No se pudo generar el Excel",
      });
    } finally {
      setBulkBusy(false);
    }
  }

  async function handleBulkExportPdf() {
    if (selectedClaims.length === 0) return;
    try {
      setBulkBusy(true);
      await exportClaimsListToPdf(selectedClaims);
      const count = selectedClaims.length;
      receipts.done({
        action: "exportar-reclamaciones-pdf",
        title: "PDF descargado",
        detail: `${count} ${count === 1 ? "reclamación en el archivo" : "reclamaciones en el archivo"}`,
      });
    } catch {
      receipts.failed({
        action: "exportar-reclamaciones-pdf",
        title: "No se pudo generar el PDF",
      });
    } finally {
      setBulkBusy(false);
    }
  }

  const bulkActions: TableSelectionAction[] = [
    {
      key: "excel",
      label: "Exportar Excel",
      icon: <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />,
      onClick: handleBulkExportExcel,
    },
    {
      key: "pdf",
      label: "Exportar PDF",
      icon: <FileText className="h-3.5 w-3.5 text-rose-600" />,
      onClick: handleBulkExportPdf,
    },
  ];

  const tags = counts
    ? [
        {
          key: "todas" as const,
          label: counts.all === 1 ? "reclamación" : "reclamaciones",
          count: counts.all,
          tone: "neutral" as const,
          title: "Mostrar todas las reclamaciones",
        },
        {
          key: "Registrada" as const,
          label: counts.registered === 1 ? "registrada" : "registradas",
          count: counts.registered,
          tone: "blue" as const,
          dot: true,
          title: "Filtrar por reclamaciones registradas",
        },
        {
          key: "Cerrada" as const,
          label: counts.closed === 1 ? "cerrada" : "cerradas",
          count: counts.closed,
          tone: "emerald" as const,
          dot: true,
          title: "Filtrar por reclamaciones cerradas",
        },
      ]
    : null;

  // En teléfono las etiquetas salen de la cabecera y bajan, altas para el dedo, sobre la lista.
  const summary = (
    <StatusTagSummary
      tags={tags}
      active={chip}
      onSelect={(next: ChipKey) => {
        setChip(next);
        setPage(1);
      }}
      loadingLabel="Cargando las reclamaciones de clientes…"
      loadingTextClass="text-zinc-400"
      touch={phone}
    />
  );
  const header = <ModuleHeader title="Reclamaciones" summary={phone ? undefined : summary} />;
  const notices = error && (
    <ErrorRetry className="mb-3" onRetry={refresh}>
      {error}
    </ErrorRetry>
  );
  const drawer = summaryClaimId !== null && (
    <ClaimSummaryDrawer
      claimId={summaryClaimId}
      getReturnSnapshot={getReturnSnapshot}
      onClose={() => setSummaryClaimId(null)}
    />
  );
  const enterMotion = listEnterMotion === "back" ? "animate-plf-side-panel-back motion-reduce:animate-none" : "";

  if (phone) {
    const sortValue = `${sort.key}:${sort.dir}`;
    const sheetActiveCount = filtrosPuestos + (sortValue !== DEFAULT_CLAIM_SORT_VALUE ? 1 : 0);
    const filtersState: ClaimFiltersState = {
      reason,
      setReason,
      plantId,
      setPlantId,
      clientId,
      setClientId,
      from,
      setFrom,
      to,
      setTo,
      sortValue,
      onSortChange: (value) => {
        const next = parseSortParam<ClaimSortKey>(value);
        if (next) setSort(next);
      },
      pageSize,
      setPageSize,
      activeCount: sheetActiveCount,
      onClear: () => {
        clearNarrowFilters();
        setSort({ key: "fecha", dir: "desc" });
      },
      total: data?.total,
      topics,
      plants,
    };

    return (
      <>
        <PhoneListShell
          className={enterMotion}
          controls={
            <PhoneListControls
              search={search}
              onSearch={setSearch}
              placeholder="Buscar reclamaciones…"
              activeFilters={sheetActiveCount}
              renderFilters={(close) => <ClaimFiltersSheet filters={filtersState} onClose={close} />}
              selection={{
                count: selectedIds.size,
                pageState,
                busy: bulkBusy,
                onTogglePage: togglePage,
                onClear: clearSelection,
                actions: bulkActions,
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
            pageSize={pageSize}
            skeletonLabel="Cargando reclamaciones"
            hasCriteria={!unfiltered}
            onClearCriteria={() => {
              setSearch("");
              clearNarrowFilters();
            }}
            empty={{
              icon: ClipboardList,
              filteredTitle: "Ninguna reclamación coincide con este filtro o búsqueda.",
              emptyTitle: "Todavía no hay reclamaciones registradas.",
              emptyDescription: "Se registran desde el ticket: abre el ticket de la reclamación y entra a su pestaña «Reclamación».",
            }}
            noun="reclamaciones"
            nounSingular="reclamación"
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            renderCard={(claim) => (
              <ClaimCard
                key={claim.id}
                claim={claim}
                checked={selectedIds.has(claim.id)}
                onToggleSelect={toggleSelect}
                onOpenSummary={setSummaryClaimId}
                onOpenDocument={(id) => navigate(`/reclamaciones/${id}`)}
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
                busy={bulkBusy}
                onTogglePage={togglePage}
                onClear={clearSelection}
                actions={bulkActions}
              />
            ) : (
              <>
                <SearchInput
                  value={search}
                  onChange={setSearch}
                  placeholder="Ticket, cliente, factura, PO o producto…"
                  className="w-[280px]"
                />

                <FilterDropdown
                  title="Seleccionar motivo"
                  triggerLabel={reason === "todos" ? "Motivo" : undefined}
                  aria-label="Filtrar por motivo del reclamo"
                  value={reason}
                  onChange={setReason}
                  searchable
                  searchPlaceholder="Buscar motivo…"
                  defaultIcon={<Tag className="h-3.5 w-3.5 text-zinc-500" />}
                  options={[
                    { value: "todos", label: "Todos los motivos" },
                    ...topics.map((topic) => ({ value: String(topic.id), label: topic.name })),
                  ]}
                />

                <FilterDropdown
                  title="Seleccionar planta"
                  triggerLabel={plantId === "todas" ? "Planta" : undefined}
                  aria-label="Filtrar por planta involucrada"
                  value={plantId}
                  onChange={setPlantId}
                  searchable
                  searchPlaceholder="Buscar planta…"
                  defaultIcon={<Factory className="h-3.5 w-3.5 text-zinc-500" />}
                  options={[
                    { value: "todas", label: "Todas las plantas" },
                    ...plants.map((plant) => ({ value: String(plant.id), label: plant.name })),
                  ]}
                />

                <LookupFilterDropdown
                  title="Seleccionar cliente"
                  aria-label="Filtrar por cliente"
                  placeholder="Todos los clientes"
                  triggerLabel="Cliente"
                  searchPlaceholder="Buscar cliente…"
                  defaultIcon={<Building2 className="h-3.5 w-3.5 text-zinc-500" />}
                  value={clientId === "todos" ? "" : clientId}
                  onChange={(value) => setClientId(value === "" ? "todos" : value)}
                  search={searchClients}
                  resolveSelectedLabel={resolveClientLabel}
                />

                <DateRangeFilterDropdown
                  from={from}
                  to={to}
                  onFromChange={setFrom}
                  onToChange={setTo}
                  placeholder="Fecha"
                  aria-label="Filtrar por fecha"
                />

                {(search || filtrosPuestos > 0) && (
                  <ClearFiltersButton
                    onClick={() => {
                      setSearch("");
                      clearNarrowFilters();
                    }}
                  />
                )}
              </>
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
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                noun="reclamaciones"
                nounSingular="reclamación"
              />
            )
          }
        >
          {listLoading ? (
            error === null && <TableSkeleton rows={pageSize} columns={8} />
          ) : rows.length === 0 ? (
            <ListEmptyState
              icon={ClipboardList}
              isFiltered={!unfiltered}
              filteredTitle="Ninguna reclamación coincide con este filtro o búsqueda."
              onClearFilters={() => {
                setSearch("");
                clearNarrowFilters();
              }}
              emptyTitle="Todavía no hay reclamaciones registradas."
              emptyDescription="Se registran desde el ticket: abre el ticket de la reclamación y entra a su pestaña «Reclamación»."
            />
          ) : (
            <div className="plf-results-in">
              <DataTable>
                <thead>
                  <HeadRow>
                    <Th className="w-9 px-2 text-center">
                      <SelectBox
                        checked={pageState}
                        label={pageState === true ? "Quitar selección de la página" : "Seleccionar toda la página"}
                        onToggle={togglePage}
                      />
                    </Th>
                    <Th sort={sortOf("ticket")}>Ticket</Th>
                    <Th sort={sortOf("cliente")}>Cliente</Th>
                    <Th sort={sortOf("fecha")}>Fecha</Th>
                    <Th>Motivo</Th>
                    <Th>Plantas</Th>
                    <Th className="text-right" sort={sortOf("total")}>
                      Total
                    </Th>
                    <Th>Estado</Th>
                    <Th className="w-24 text-right">Acciones</Th>
                  </HeadRow>
                </thead>
                <tbody>
                  {rows.map((claim) => {
                    const isChecked = selectedIds.has(claim.id);
                    return (
                      <Row
                        key={claim.id}
                        className={`cursor-pointer ${isChecked ? "bg-brand-red/[0.03]" : ""}`}
                        onClick={() => setSummaryClaimId(claim.id)}
                      >
                        <Td className="w-9 px-2 text-center" onClick={(e) => e.stopPropagation()}>
                          <SelectBox
                            checked={isChecked}
                            label={`Seleccionar reclamación ${claim.ticketNumber}`}
                            onToggle={() => toggleSelect(claim.id)}
                          />
                        </Td>
                        <Td>
                          <Link
                            to={enterpriseFormDashboardPath("claim", claim.id, claim.ticketId)}
                            onClick={(event) => event.stopPropagation()}
                            className="whitespace-nowrap font-mono text-[12px] font-medium text-ink hover:text-brand-red"
                          >
                            {claim.ticketNumber}
                          </Link>
                        </Td>
                        <Td className="text-[12.5px] text-brand-gray">
                          <span title={claim.clientName} className="block max-w-[200px] truncate">
                            {claim.clientName}
                          </span>
                        </Td>
                        <Td className="whitespace-nowrap text-[12.5px] tabular-nums text-brand-gray">
                          {formatDay(claim.claimDate)}
                        </Td>
                        <Td className="text-[12.5px] text-brand-gray">
                          {topicRequiresOther(claim.reason) && claim.reasonOther ? (
                            <span title={claim.reasonOther}>Otros · {claim.reasonOther}</span>
                          ) : (
                            claim.reason
                          )}
                        </Td>
                        <Td className="text-[12.5px] text-brand-gray">
                          <span title={claim.plants.join(", ")} className="block max-w-[180px] truncate">
                            {claim.plants.join(", ") || "—"}
                          </span>
                        </Td>
                        <Td className="whitespace-nowrap text-right text-[12.5px] font-medium tabular-nums text-ink">
                          {claim.currency ? formatAmount(claim.totalAmount, claim.currency) : "—"}
                        </Td>
                        <Td>
                          <span className="flex items-center gap-2">
                            <ClaimStatusBadge status={claim.status} />
                            {claim.hasHca && (
                              <Tooltip content="Tiene una HCA ligada al ticket">
                                <ClipboardList aria-hidden className="h-3.5 w-3.5 text-faint" />
                              </Tooltip>
                            )}
                          </span>
                        </Td>
                        <Td>
                          <div className="flex h-7 items-center justify-end gap-1" onClick={(event) => event.stopPropagation()}>
                            <RowAction
                              label={`Ver resumen ejecutivo de ${claim.ticketNumber}`}
                              icon={Eye}
                              onClick={() => setSummaryClaimId(claim.id)}
                            />
                            <RowAction
                              label={`Documento oficial de ${claim.ticketNumber}`}
                              icon={FileText}
                              onClick={() => navigate(`/reclamaciones/${claim.id}`)}
                            />
                          </div>
                        </Td>
                      </Row>
                    );
                  })}
                </tbody>
              </DataTable>
            </div>
          )}
        </ListPanel>
      </div>

      {drawer}
    </div>
  );
}
