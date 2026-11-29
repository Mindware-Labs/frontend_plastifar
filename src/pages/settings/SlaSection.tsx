import { Ban, CheckCircle2, Clock, Layers, ListTodo, Pencil, Plus, Power, Star, Ticket } from "lucide-react";
import { useMemo, useState } from "react";
import { ApiError } from "../../api/client";
import { settingsApi } from "../../api/settings";
import { catalogs, fetchCatalog } from "../../lib/catalogQueries";
import { ModuleHeader } from "../../components/app/ModuleHeader";
import { SheetField } from "../../components/phone-list/PhoneFilterSheet";
import { ErrorRetry } from "../../components/ui/ErrorRetry";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog, type ConfirmDialogProps } from "../../components/ui/ConfirmDialog";
import { DataTable, HeadRow, Row, Td, Th } from "../../components/ui/DataTable";
import { ClearFiltersButton, FilterDropdown } from "../../components/ui/FilterDropdown";
import { ListPanel } from "../../components/ui/ListPanel";
import { RowAction } from "../../components/ui/RowAction";
import { SearchInput } from "../../components/ui/SearchInput";
import { Pagination } from "../../components/ui/Pagination";
import { SelectBox } from "../../components/ui/SelectBox";
import { ListEmptyState } from "../../components/ui/ListEmptyState";
import { TableSkeleton } from "../../components/ui/Skeleton";
import { StatusDot } from "../../components/ui/StatusDot";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useTablePageSelection } from "../../hooks/useTablePageSelection";
import { useActionErrorReceipt, useLoadErrorReceipt } from "../../hooks/useNoticeReceipts";
import { useReceipts } from "../../context/useReceipts";
import { usePagedList } from "../../hooks/usePagedList";
import { useIsMobile } from "../../hooks/useIsMobile";
import { usePermissions } from "../../hooks/usePermissions";
import { humanizeMinutes, workdayMinutes } from "../../lib/sla";
import { invalidateActiveSlaPoliciesCache } from "../../lib/useActiveSlaPolicies";
import { priorityFilterDefaultIcon, priorityFilterOptions } from "../../lib/priorityFilterOptions";
import type { Holiday, Priority, SlaPolicy, SlaPolicyType } from "../../types/settings";
import { freshCopy, useReferenceData } from "./catalogState";
import { SettingsFiltersSheet } from "./phone/SettingsFiltersSheet";
import { SettingsPhoneCard } from "./phone/SettingsPhoneCard";
import { SettingsPhoneList } from "./phone/SettingsPhoneList";
import { SettingsTagSummary } from "./phone/SettingsTagSummary";
import { SlaModal } from "./SlaModal";

type ChipKey = "todas" | "activas" | "inactivas";

function toRequest(policy: SlaPolicy): Omit<SlaPolicy, "id"> {
  return {
    name: policy.name,
    type: policy.type,
    priority: policy.priority,
    firstResponseMinutes: policy.firstResponseMinutes,
    resolutionMinutes: policy.resolutionMinutes,
    businessHoursOnly: policy.businessHoursOnly,
    workdayStart: policy.workdayStart,
    workdayEnd: policy.workdayEnd,
    workDays: policy.workDays,
    isDefault: policy.isDefault,
    isActive: policy.isActive,
  };
}

/** Ticket or task policy, in the same chip on the table and on the phone card. */
function SlaTypeBadge({ type }: { type: SlaPolicyType }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-semibold tracking-wide border ${
        type === "Tarea"
          ? "border-blue-200/80 bg-blue-50/70 text-blue-700"
          : "border-purple-200/80 bg-purple-50/70 text-purple-700"
      }`}
    >
      {type === "Tarea" ? <ListTodo className="h-3 w-3 shrink-0" /> : <Ticket className="h-3 w-3 shrink-0" />}
      <span>{type === "Tarea" ? "Tarea" : "Ticket"}</span>
    </span>
  );
}

export function SlaSection() {
  const { can } = usePermissions();
  const canWrite = can("settings.write");
  const phone = useIsMobile(639);

  const [busyId, setBusyId] = useState<number | null>(null);
  const receipts = useReceipts();
  const [bulkBusy, setBulkBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<SlaPolicyType | "todas">("todas");
  const [priority, setPriority] = useState<Priority | "todas">("todas");
  const [chip, setChip] = useState<ChipKey>("todas");
  const [pageSize, setPageSize] = useState(10);

  const [modal, setModal] = useState<"nueva" | SlaPolicy | null>(null);
  const [confirmation, setConfirmation] = useState<Omit<ConfirmDialogProps, "onClose"> | null>(null);

  const debouncedSearch = useDebouncedValue(search).trim();

  const { data, isStale, error, page, setPage, refresh } = usePagedList({
    queryKey: ["sla-policies"],
    fetch: settingsApi.slaPolicies.list,
    criteria: {
      pageSize,
      search: debouncedSearch || undefined,
      status: chip === "todas" ? undefined : chip,
      sort: "recientes",
      priority: priority === "todas" ? undefined : priority,
      type: typeFilter === "todas" ? undefined : typeFilter,
    },
    fallbackError: "No se pudieron cargar las políticas de SLA",
  });

  const holidaysRef = useReferenceData<Holiday[]>(catalogs.activeHolidays().queryKey, () => fetchCatalog(catalogs.activeHolidays()), []);
  const holidays = holidaysRef.data;

  const listLoading = data === null || isStale;
  const rows = useMemo(() => (isStale ? [] : (data?.items ?? [])), [data?.items, isStale]);
  const counts = data?.counts;
  const isFiltering = debouncedSearch !== "" || chip !== "todas" || priority !== "todas" || typeFilter !== "todas";

  const pageIds = useMemo(() => rows.map((row) => row.id), [rows]);
  const { selectedIds, pageState, togglePage, toggleSelect, clearSelection } = useTablePageSelection(
    pageIds,
    JSON.stringify([debouncedSearch, chip, priority, typeFilter]),
  );
  const tableBusy = busyId !== null || bulkBusy;

  // El aviso en línea cubre la carga inicial; el toast solo avisa cuando
  // la tabla sigue mostrando datos previos y el aviso no se ve.
  useLoadErrorReceipt(data === null || isStale ? null : error, "settings-sla-list", refresh);
  useActionErrorReceipt(actionError, "settings-sla-action");

  function reloadAll() {
    invalidateActiveSlaPoliciesCache();
    refresh();
  }

  async function makeDefault(policy: SlaPolicy) {
    setBusyId(policy.id);
    setActionError(null);
    try {
      const current = await freshCopy(settingsApi.slaPolicies.get, policy);
      await settingsApi.slaPolicies.update(current.id, { ...toRequest(current), isDefault: true });
      receipts.done({ action: "sla-predeterminada", title: "Política predeterminada actualizada", detail: current.name });
      reloadAll();
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : "No se pudo marcar como predeterminada",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function runBulkSetActive(nextActive: boolean) {
    if (selectedIds.size === 0) return;
    setBulkBusy(true);
    setActionError(null);
    const ids = Array.from(selectedIds);
    let updated = 0;
    let skipped = 0;
    let failed = 0;
    let lastMessage = "No se pudo completar la acción en lote";

    for (const id of ids) {
      try {
        const current = await freshCopy(settingsApi.slaPolicies.get, { id } as SlaPolicy);
        if (current.isActive === nextActive) {
          skipped += 1;
          continue;
        }
        await settingsApi.slaPolicies.update(current.id, {
          ...toRequest(current),
          isActive: nextActive,
          isDefault: nextActive ? current.isDefault : false,
        });
        updated += 1;
      } catch (err) {
        failed += 1;
        lastMessage = err instanceof ApiError ? err.message : lastMessage;
      }
    }

    clearSelection();
    reloadAll();

    if (failed > 0) {
      setActionError(
        updated > 0 || skipped > 0
          ? `${lastMessage} (${updated} actualizadas, ${failed} con error).`
          : lastMessage,
      );
    } else if (updated > 0) {
      receipts.done({
        action: nextActive ? "reactivar-sla-lote" : "desactivar-sla-lote",
        title: nextActive ? "Políticas reactivadas" : "Políticas desactivadas",
        detail: `${updated} ${updated === 1 ? "política" : "políticas"}`,
      });
    }

    setBulkBusy(false);
  }

  function askBulkActivate() {
    setConfirmation({
      tone: "warn",
      icon: CheckCircle2,
      title: `Reactivar ${selectedIds.size} políticas`,
      description: "Volverán a estar disponibles para asignarse en tickets y tareas nuevos.",
      confirmLabel: "Reactivar",
      onConfirm: () => runBulkSetActive(true),
    });
  }

  function askBulkDeactivate() {
    setConfirmation({
      tone: "warn",
      icon: Ban,
      title: `Desactivar ${selectedIds.size} políticas`,
      description:
        "Dejarán de ofrecerse en registros nuevos. Si alguna era predeterminada, pierde ese rol. Los abiertos conservan sus plazos.",
      confirmLabel: "Desactivar",
      onConfirm: () => runBulkSetActive(false),
    });
  }

  function askToggle(policy: SlaPolicy) {
    setConfirmation({
      tone: "warn",
      icon: Power,
      title: policy.isActive ? "Desactivar política" : "Reactivar política",
      description: policy.isActive ? (
        <>
          <strong className="font-semibold text-ink">{policy.name}</strong> deja de aplicarse a
          nuevos registros. Los ya abiertos conservan las fechas que se les calcularon al crearse.
        </>
      ) : (
        <>
          <strong className="font-semibold text-ink">{policy.name}</strong> vuelve a estar disponible
          para asignarse a {policy.type === "Tarea" ? "tareas" : "tickets"} nuevos.
        </>
      ),
      confirmLabel: policy.isActive ? "Desactivar" : "Reactivar",
      onConfirm: async () => {
        setBusyId(policy.id);
        try {
          const current = await freshCopy(settingsApi.slaPolicies.get, policy);
          await settingsApi.slaPolicies.update(current.id, {
            ...toRequest(current),
            isActive: !current.isActive,
            isDefault: current.isActive ? false : current.isDefault,
          });
          receipts.done({
            action: current.isActive ? "desactivar-sla" : "reactivar-sla",
            title: current.isActive ? "Política desactivada" : "Política reactivada",
            detail: current.name,
          });
          reloadAll();
        } catch (err) {
          receipts.failed({
            action: "toggle-sla",
            title: policy.isActive ? "No se pudo desactivar la política" : "No se pudo reactivar la política",
            detail: err instanceof Error ? err.message : undefined,
          });
        } finally {
          setBusyId(null);
        }
      },
    });
  }

  function selectChip(next: ChipKey) {
    setChip(next);
    setPage(1);
  }

  function clearSheetFilters() {
    setPriority("todas");
    setTypeFilter("todas");
    setPage(1);
  }

  function clearAll() {
    setSearch("");
    setChip("todas");
    clearSheetFilters();
  }

  const bulkActions = [
    {
      key: "activate",
      label: "Reactivar",
      icon: <CheckCircle2 aria-hidden className="h-3.5 w-3.5 text-emerald-600" />,
      onClick: askBulkActivate,
    },
    {
      key: "deactivate",
      label: "Desactivar",
      icon: <Ban aria-hidden className="h-3.5 w-3.5 text-amber-600" />,
      onClick: askBulkDeactivate,
    },
  ];

  // Built once: the desktop toolbar and the phone sheet offer the same filters.
  const typeDropdown = (block: boolean) => (
    <FilterDropdown
      block={block}
      title="Tipo de política"
      aria-label="Filtrar por tipo"
      value={typeFilter}
      onChange={(value) => {
        setTypeFilter(value as SlaPolicyType | "todas");
        setPage(1);
      }}
      defaultIcon={<Layers className={block ? "h-4 w-4 text-zinc-500" : "h-3.5 w-3.5 text-faint"} />}
      options={[
        { value: "todas", label: "Todos los tipos" },
        { value: "Ticket", label: "Tickets" },
        { value: "Tarea", label: "Tareas" },
      ]}
    />
  );
  const priorityDropdown = (block: boolean) => (
    <FilterDropdown
      block={block}
      title="Prioridad"
      aria-label="Filtrar por prioridad"
      value={priority}
      onChange={(value) => {
        setPriority(value as Priority | "todas");
        setPage(1);
      }}
      defaultIcon={priorityFilterDefaultIcon}
      options={priorityFilterOptions()}
    />
  );

  // On phones the tags leave the header and drop, finger-sized, above the cards.
  const summary = (
    <SettingsTagSummary
      touch={phone}
      loadingLabel="Cargando las políticas de SLA…"
      tags={
        counts
          ? [
              {
                key: "todas",
                label: counts.all === 1 ? "política" : "políticas",
                count: counts.all,
                active: chip === "todas",
                onClick: () => selectChip("todas"),
                tone: "neutral",
                title: "Mostrar todas las políticas de SLA",
              },
              {
                key: "activas",
                label: counts.active === 1 ? "activa" : "activas",
                count: counts.active,
                active: chip === "activas",
                onClick: () => selectChip("activas"),
                tone: "emerald",
                dot: true,
                title: "Filtrar por políticas activas",
              },
              {
                key: "inactivas",
                label: counts.inactive === 1 ? "inactiva" : "inactivas",
                count: counts.inactive,
                active: chip === "inactivas",
                onClick: () => selectChip("inactivas"),
                tone: "red",
                dot: true,
                title: "Filtrar por políticas inactivas",
              },
            ]
          : null
      }
    />
  );
  const header = (
    <ModuleHeader
      title="Políticas de SLA"
      summary={phone ? undefined : summary}
      action={
        !phone &&
        canWrite && (
          <Button size="sm" onClick={() => setModal("nueva")} disabled={tableBusy}>
            <Plus className="h-[15px] w-[15px]" />
            Nueva política
          </Button>
        )
      }
    />
  );
  const dialogs = (
    <>
      {modal !== null && (
        <SlaModal
          policy={modal === "nueva" ? undefined : modal}
          holidays={holidays}
          onClose={() => setModal(null)}
          onSaved={(saved) => {
            const isEdit = modal !== "nueva";
            receipts.done({
              action: isEdit ? "editar-politica" : "crear-politica",
              title: isEdit ? "Política actualizada" : "Política creada exitosamente",
              detail: saved.name,
            });
            reloadAll();
          }}
        />
      )}

      {confirmation && <ConfirmDialog {...confirmation} onClose={() => setConfirmation(null)} />}
    </>
  );

  if (phone) {
    const sheetActiveCount = (priority !== "todas" ? 1 : 0) + (typeFilter !== "todas" ? 1 : 0);

    return (
      <>
        <SettingsPhoneList
          header={header}
          summary={summary}
          search={search}
          onSearch={setSearch}
          placeholder="Buscar política…"
          filters={{
            activeCount: sheetActiveCount,
            render: (close) => (
              <SettingsFiltersSheet
                eyebrow="Políticas de SLA"
                total={data?.total}
                noun="políticas"
                nounSingular="política"
                activeCount={sheetActiveCount}
                onClear={clearSheetFilters}
                pageSize={pageSize}
                onPageSizeChange={setPageSize}
                onClose={close}
              >
                <SheetField label="Tipo">{typeDropdown(true)}</SheetField>
                <SheetField label="Prioridad">{priorityDropdown(true)}</SheetField>
              </SettingsFiltersSheet>
            ),
          }}
          selection={{
            count: canWrite ? selectedIds.size : 0,
            pageState,
            busy: tableBusy,
            onTogglePage: togglePage,
            onClear: clearSelection,
            actions: bulkActions,
          }}
          create={canWrite ? { label: "Nueva política", onClick: () => setModal("nueva"), disabled: tableBusy } : undefined}
          error={error}
          onRetry={refresh}
          rows={rows}
          data={data}
          loading={listLoading}
          pageSize={pageSize}
          skeletonLabel="Cargando las políticas de SLA"
          hasCriteria={isFiltering}
          onClearCriteria={clearAll}
          empty={{
            icon: Clock,
            filteredTitle: "Ninguna política coincide con este filtro o búsqueda.",
            emptyTitle: "Todavía no hay ninguna política de SLA configurada.",
            emptyDescription: "Crea una política para definir plazos de respuesta y resolución en tickets y tareas.",
          }}
          noun="políticas"
          nounSingular="política"
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          renderCard={(policy) => {
            const workday = workdayMinutes(policy);
            const sameDeadline = policy.type === "Tarea" && policy.firstResponseMinutes === policy.resolutionMinutes;
            return (
              <SettingsPhoneCard
                key={policy.id}
                title={policy.name}
                active={policy.isActive}
                busy={busyId === policy.id || bulkBusy}
                onOpen={canWrite ? () => setModal(policy) : undefined}
                selection={
                  canWrite ? { checked: selectedIds.has(policy.id), onToggle: () => toggleSelect(policy.id) } : undefined
                }
                pills={
                  <>
                    <SlaTypeBadge type={policy.type} />
                    <Badge tone={policy.priority === "Emergencia" ? "red" : "neutral"}>{policy.priority}</Badge>
                    {policy.isDefault && (
                      <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink">
                        <Star aria-hidden className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                        Predeterminada
                      </span>
                    )}
                  </>
                }
                subtitle={
                  // Commitments as label/value rows: a wrapped table cell would hide which number is which.
                  <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[12.5px]">
                    <dt className="text-faint">1ª respuesta</dt>
                    <dd className="tabular-nums text-ink">
                      {sameDeadline ? "—" : humanizeMinutes(policy.firstResponseMinutes, workday)}
                    </dd>
                    <dt className="text-faint">Resolución</dt>
                    <dd className="tabular-nums text-ink">{humanizeMinutes(policy.resolutionMinutes, workday)}</dd>
                    <dt className="text-faint">Reloj</dt>
                    <dd className="text-ink">
                      {policy.businessHoursOnly ? (
                        <>
                          Solo jornada{" "}
                          <span className="tabular-nums text-faint">
                            {policy.workdayStart}–{policy.workdayEnd} · {policy.workDays.join("")}
                          </span>
                        </>
                      ) : (
                        "Continuo (24/7)"
                      )}
                    </dd>
                  </dl>
                }
                actions={
                  canWrite
                    ? [
                        ...(!policy.isDefault && policy.isActive
                          ? [
                              {
                                key: "default",
                                label: `Hacer predeterminada de ${policy.priority.toLowerCase()} (${policy.type.toLowerCase()}): ${policy.name}`,
                                icon: Star,
                                onClick: () => makeDefault(policy),
                                disabled: tableBusy,
                              },
                            ]
                          : []),
                        {
                          key: "edit",
                          label: `Editar ${policy.name}`,
                          icon: Pencil,
                          onClick: () => setModal(policy),
                          disabled: tableBusy,
                        },
                        {
                          key: "toggle",
                          label: policy.isActive ? `Desactivar ${policy.name}` : `Reactivar ${policy.name}`,
                          icon: Power,
                          onClick: () => askToggle(policy),
                          disabled: tableBusy,
                        },
                      ]
                    : []
                }
              />
            );
          }}
        />
        {dialogs}
      </>
    );
  }

  return (
    <>
      {header}

      <div className="min-h-0 flex-1 overflow-y-auto pb-8">
        <ListPanel
          selection={
            canWrite
              ? {
                  count: selectedIds.size,
                  pageState,
                  busy: tableBusy,
                  onTogglePage: togglePage,
                  onClear: clearSelection,
                  actions: bulkActions,
                }
              : undefined
          }
          toolbar={
            <>
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Buscar política…"
                className="w-full sm:w-[220px]"
              />

              {typeDropdown(false)}

              {priorityDropdown(false)}

              {(search || priority !== "todas" || typeFilter !== "todas") && (
                <ClearFiltersButton
                  onClick={() => {
                    setSearch("");
                    setPriority("todas");
                    setTypeFilter("todas");
                    setPage(1);
                  }}
                />
              )}
            </>
          }
          footer={
            data !== null &&
            data.total > 0 && (
              <Pagination
                loading={listLoading}
                page={page}
                pageSize={pageSize}
                total={data.total}
                totalPages={data.totalPages}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                noun="políticas"
              />
            )
          }
        >
          {listLoading ? (
            error !== null ? (
              <ErrorRetry className="p-4" onRetry={refresh}>{error}</ErrorRetry>
            ) : (
              <TableSkeleton rows={pageSize} columns={canWrite ? 10 : 9} />
            )
          ) : rows.length === 0 ? (
            <ListEmptyState
              icon={Clock}
              isFiltered={isFiltering}
              filteredTitle="Ninguna política coincide con este filtro o búsqueda."
              onClearFilters={() => {
                setSearch("");
                setPriority("todas");
                setTypeFilter("todas");
                setChip("todas");
                setPage(1);
              }}
              emptyTitle="Todavía no hay ninguna política de SLA configurada."
              emptyDescription="Crea una política para definir plazos de respuesta y resolución en tickets y tareas."
            />
          ) : (
            <div className="plf-results-in">
              <DataTable>
                <thead>
                  <HeadRow>
                    {canWrite && (
                      <Th className="w-10 text-center">
                        <div className="flex items-center justify-center">
                          <SelectBox
                            checked={pageState}
                            onToggle={togglePage}
                            label={
                              pageState === true
                                ? "Quitar la selección de esta página"
                                : "Seleccionar toda la página"
                            }
                          />
                        </div>
                      </Th>
                    )}
                    <Th>Política</Th>
                    <Th>Tipo</Th>
                    <Th>Prioridad</Th>
                    <Th>1ª respuesta</Th>
                    <Th>Resolución</Th>
                    <Th>Reloj</Th>
                    <Th>Predeterminada</Th>
                    <Th>Estado</Th>
                    {canWrite && <Th className="w-24 text-right">Acciones</Th>}
                  </HeadRow>
                </thead>

                <tbody>
                  {rows.map((policy) => {
                    const checked = selectedIds.has(policy.id);
                    return (
                    <Row key={policy.id} busy={busyId === policy.id || bulkBusy} data-checked={checked}>
                      {canWrite && (
                        <Td className="w-10 text-center">
                          <div className="flex items-center justify-center">
                            <SelectBox
                              checked={checked}
                              onToggle={() => toggleSelect(policy.id)}
                              label={`Seleccionar ${policy.name}`}
                            />
                          </div>
                        </Td>
                      )}
                      <Td className="text-[12.5px] font-medium text-ink">{policy.name}</Td>
                      <Td>
                        <SlaTypeBadge type={policy.type} />
                      </Td>
                      <Td>
                        <Badge tone={policy.priority === "Emergencia" ? "red" : "neutral"}>
                          {policy.priority}
                        </Badge>
                      </Td>
                      <Td className="text-[12.5px] tabular-nums text-brand-gray">
                        {policy.type === "Tarea" && policy.firstResponseMinutes === policy.resolutionMinutes ? (
                          <span className="text-faint text-[11.5px]">—</span>
                        ) : (
                          humanizeMinutes(policy.firstResponseMinutes, workdayMinutes(policy))
                        )}
                      </Td>
                      <Td className="text-[12.5px] tabular-nums text-brand-gray">
                        {humanizeMinutes(policy.resolutionMinutes, workdayMinutes(policy))}
                      </Td>
                      <Td className="text-[12.5px] text-brand-gray">
                        {policy.businessHoursOnly ? (
                          <span className="flex flex-col gap-0.5">
                            <span className="leading-tight">Solo jornada</span>
                            <span className="text-[11px] leading-tight tabular-nums text-faint">
                              {policy.workdayStart}–{policy.workdayEnd} · {policy.workDays.join("")}
                            </span>
                          </span>
                        ) : (
                          "Continuo (24/7)"
                        )}
                      </Td>
                      <Td>
                        {policy.isDefault ? (
                          <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[12px] font-medium text-ink">
                            <Star aria-hidden className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                            De {policy.priority.toLowerCase()} ({policy.type.toLowerCase()})
                          </span>
                        ) : (
                          <span className="text-[12.5px] text-faint">—</span>
                        )}
                      </Td>
                      <Td>
                        <StatusDot active={policy.isActive} />
                      </Td>
                      {canWrite && (
                        <Td>
                          <div className="flex items-center justify-end gap-1">
                            {!policy.isDefault && policy.isActive && (
                              <RowAction
                                label={`Hacer predeterminada de ${policy.priority.toLowerCase()} (${policy.type.toLowerCase()}): ${policy.name}`}
                                icon={Star}
                                onClick={() => makeDefault(policy)}
                                disabled={tableBusy}
                              />
                            )}
                            <RowAction
                              label={`Editar ${policy.name}`}
                              icon={Pencil}
                              onClick={() => setModal(policy)}
                              disabled={tableBusy}
                            />
                            <RowAction
                              label={
                                policy.isActive
                                  ? `Desactivar ${policy.name}`
                                  : `Reactivar ${policy.name}`
                              }
                              icon={Power}
                              onClick={() => askToggle(policy)}
                              disabled={tableBusy}
                            />
                          </div>
                        </Td>
                      )}
                    </Row>
                    );
                  })}
                </tbody>
              </DataTable>
            </div>
          )}
        </ListPanel>
      </div>

      {dialogs}
    </>
  );
}
