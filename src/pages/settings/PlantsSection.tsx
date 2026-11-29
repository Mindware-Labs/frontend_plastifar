import { Globe, Pencil, Plus, Power, Trash2, Factory, UserRound } from "lucide-react";
import { useState } from "react";
import { settingsApi } from "../../api/settings";
import { ModuleHeader } from "../../components/app/ModuleHeader";
import { SheetField } from "../../components/phone-list/PhoneFilterSheet";
import { ListEmptyState } from "../../components/ui/ListEmptyState";
import { EmptyResult } from "../../components/ui/EmptyResult";
import { ErrorRetry } from "../../components/ui/ErrorRetry";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { DataTable, HeadRow, Row, Td, Th } from "../../components/ui/DataTable";
import { ClearFiltersButton, FilterDropdown } from "../../components/ui/FilterDropdown";
import { ListPanel } from "../../components/ui/ListPanel";
import { Pagination } from "../../components/ui/Pagination";
import { RowAction } from "../../components/ui/RowAction";
import { SearchInput } from "../../components/ui/SearchInput";
import { TableSkeleton } from "../../components/ui/Skeleton";
import { StatusDot } from "../../components/ui/StatusDot";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useLoadErrorReceipt } from "../../hooks/useNoticeReceipts";
import { useReceipts } from "../../context/useReceipts";
import { usePagedList } from "../../hooks/usePagedList";
import { useIsMobile } from "../../hooks/useIsMobile";
import { usePermissions } from "../../hooks/usePermissions";
import { PLANT_COUNTRIES, type Plant, type PlantCountry } from "../../types/settings";
import { MetaPill } from "../tickets/list/TicketCardCompact";
import { freshCopy } from "./catalogState";
import { SettingsFiltersSheet } from "./phone/SettingsFiltersSheet";
import { SettingsPhoneCard } from "./phone/SettingsPhoneCard";
import { SettingsPhoneList } from "./phone/SettingsPhoneList";
import { SettingsTagSummary } from "./phone/SettingsTagSummary";
import { PlantModal } from "./PlantModal";
import { useCatalogRowActions } from "./useCatalogRowActions";

type ChipKey = "todas" | "activas" | "inactivas";

const COUNTRY_LABEL: Record<PlantCountry, string> = Object.fromEntries(
  PLANT_COUNTRIES.map(({ value, label }) => [value, label]),
) as Record<PlantCountry, string>;

export function PlantsSection() {
  const { can } = usePermissions();
  const canWrite = can("settings.write");
  const phone = useIsMobile(639);

  const receipts = useReceipts();

  const [search, setSearch] = useState("");
  const [country, setCountry] = useState<PlantCountry | "todos">("todos");
  const [chip, setChip] = useState<ChipKey>("todas");
  // Regla 4 del plan: localizar las plantas sin administrador, o con uno
  // desactivado, para corregirlas. Es un filtro aparte del estado.
  const [onlyWithoutManager, setOnlyWithoutManager] = useState(false);
  const [pageSize, setPageSize] = useState(10);

  const [modal, setModal] = useState<"nueva" | Plant | null>(null);

  const debouncedSearch = useDebouncedValue(search).trim();

  // Seccion 4.1: la pagina, los filtros, la busqueda y los contadores los
  // resuelve SQL. La vista solo dibuja lo que llega.
  const { data, isStale, error, page, setPage, refresh } = usePagedList({
    queryKey: ["plants"],
    fetch: settingsApi.plants.list,
    criteria: {
      pageSize,
      search: debouncedSearch || undefined,
      country: country === "todos" ? undefined : country,
      status: chip === "todas" ? undefined : chip,
      sort: "recientes",
      manager: onlyWithoutManager ? ("sin-activo" as const) : undefined,
    },
    fallbackError: "No se pudieron cargar las plantas",
  });

  // El aviso en línea cubre la carga inicial; el toast solo avisa cuando
  // la tabla sigue mostrando datos previos y el aviso no se ve.
  useLoadErrorReceipt(data === null || isStale ? null : error, "settings-plants-list", refresh);

  const listLoading = data === null || isStale;
  const rows = isStale ? [] : (data?.items ?? []);
  const counts = data?.counts;
  const isFiltering =
    debouncedSearch !== "" || chip !== "todas" || country !== "todos" || onlyWithoutManager;

  const { busyId, confirmation, closeConfirmation, askToggle, askDelete } = useCatalogRowActions<Plant>({
    refresh,
    toggle: {
      confirm: (plant) => ({
        tone: "warn",
        icon: Power,
        title: plant.isActive ? "Desactivar planta" : "Reactivar planta",
        description: plant.isActive ? (
          <>
            <strong className="font-semibold text-ink">{plant.name}</strong> dejará de ofrecerse donde
            se elija una planta. Lo que ya la referencia la conserva.
          </>
        ) : (
          <>
            <strong className="font-semibold text-ink">{plant.name}</strong> vuelve a estar disponible.
          </>
        ),
        confirmLabel: plant.isActive ? "Desactivar" : "Reactivar",
      }),
      run: async (plant) => {
        const current = await freshCopy(settingsApi.plants.get, plant);
        await settingsApi.plants.update(current.id, {
          name: current.name,
          country: current.country,
          managerStaffId: current.managerStaffId,
          isActive: !current.isActive,
        });
        return current;
      },
      done: (current) => ({
        action: current.isActive ? "desactivar-planta" : "reactivar-planta",
        title: current.isActive ? "Planta desactivada" : "Planta reactivada",
        detail: current.name,
      }),
      failed: (plant) => ({
        action: "toggle-planta",
        title: plant.isActive ? "No se pudo desactivar la planta" : "No se pudo reactivar la planta",
      }),
    },
    /* El servidor es quien sabe si algun equipo o producto la usa: su 409 sube al
       recibo de error con el motivo, y la salida que ofrece es desactivarla. */
    remove: {
      confirm: (plant) => ({
        tone: "danger",
        icon: Trash2,
        title: "Eliminar planta",
        description: (
          <>
            <strong className="font-semibold text-ink">{plant.name}</strong> se borrará del catálogo.
            Solo es posible si ningún equipo ni producto la usa; si alguno lo hace, desactívala en su
            lugar.
          </>
        ),
        confirmLabel: "Eliminar",
      }),
      run: async (plant) => {
        await settingsApi.plants.remove(plant.id);
        return plant;
      },
      done: (plant) => ({ action: "eliminar-planta", title: "Planta eliminada", detail: plant.name }),
      failed: () => ({ action: "eliminar-planta", title: "No se pudo eliminar la planta" }),
    },
  });

  function selectChip(next: ChipKey) {
    setChip(next);
    setPage(1);
  }

  function clearAll() {
    setSearch("");
    setChip("todas");
    setCountry("todos");
    setOnlyWithoutManager(false);
    setPage(1);
  }

  // Built once: the desktop toolbar and the phone sheet offer the same countries.
  const countryOptions = [{ value: "todos", label: "Todos los países" }, ...PLANT_COUNTRIES];
  const countryDropdown = (block: boolean) => (
    <FilterDropdown
      block={block}
      title="Seleccionar país"
      aria-label="Filtrar por país"
      value={country}
      onChange={(value) => setCountry(value as PlantCountry | "todos")}
      defaultIcon={<Globe className={block ? "h-4 w-4 text-zinc-500" : "h-3.5 w-3.5 text-faint"} />}
      options={countryOptions}
    />
  );

  // On phones the tags leave the header and drop, finger-sized, above the cards.
  const summary = (
    <SettingsTagSummary
      touch={phone}
      loadingLabel="Cargando las plantas configuradas…"
      tags={
        counts
          ? [
              {
                key: "todas",
                label: counts.all === 1 ? "planta" : "plantas",
                count: counts.all,
                active: chip === "todas" && !onlyWithoutManager,
                onClick: () => {
                  setOnlyWithoutManager(false);
                  selectChip("todas");
                },
                tone: "neutral",
                title: "Mostrar todas las plantas",
              },
              {
                key: "activas",
                label: counts.active === 1 ? "activa" : "activas",
                count: counts.active,
                active: chip === "activas",
                onClick: () => selectChip("activas"),
                tone: "emerald",
                dot: true,
                title: "Filtrar por plantas activas",
              },
              {
                key: "inactivas",
                label: counts.inactive === 1 ? "inactiva" : "inactivas",
                count: counts.inactive,
                active: chip === "inactivas",
                onClick: () => selectChip("inactivas"),
                tone: "red",
                dot: true,
                title: "Filtrar por plantas inactivas",
              },
              {
                key: "sin-administrador",
                label: "sin administrador",
                count: counts.withoutActiveManager,
                active: onlyWithoutManager,
                onClick: () => {
                  setOnlyWithoutManager((current) => !current);
                  setPage(1);
                },
                tone: "amber",
                dot: true,
                title: "Filtrar por plantas sin administrador activo",
              },
            ]
          : null
      }
    />
  );
  const header = (
    <ModuleHeader
      title="Plantas"
      summary={phone ? undefined : summary}
      action={
        !phone &&
        canWrite && (
          <Button size="sm" onClick={() => setModal("nueva")} disabled={busyId !== null}>
            <Plus className="h-[15px] w-[15px]" />
            Nueva planta
          </Button>
        )
      }
    />
  );
  const dialogs = (
    <>
      {modal !== null && (
        <PlantModal
          plant={modal === "nueva" ? undefined : modal}
          onClose={() => setModal(null)}
          onSaved={(saved) => {
            const isEdit = modal !== "nueva";
            receipts.done({
              action: isEdit ? "editar-planta" : "crear-planta",
              title: isEdit ? "Planta actualizada" : "Planta creada exitosamente",
              detail: saved.name,
            });
            refresh();
          }}
        />
      )}

      {confirmation && <ConfirmDialog {...confirmation} onClose={closeConfirmation} />}
    </>
  );

  if (phone) {
    const sheetActiveCount = country !== "todos" ? 1 : 0;

    return (
      <>
        <SettingsPhoneList
          header={header}
          summary={summary}
          search={search}
          onSearch={setSearch}
          placeholder="Buscar planta…"
          filters={{
            activeCount: sheetActiveCount,
            render: (close) => (
              <SettingsFiltersSheet
                eyebrow="Plantas"
                total={data?.total}
                noun="plantas"
                nounSingular="planta"
                activeCount={sheetActiveCount}
                onClear={() => setCountry("todos")}
                pageSize={pageSize}
                onPageSizeChange={setPageSize}
                onClose={close}
              >
                <SheetField label="País">{countryDropdown(true)}</SheetField>
              </SettingsFiltersSheet>
            ),
          }}
          create={
            canWrite ? { label: "Nueva planta", onClick: () => setModal("nueva"), disabled: busyId !== null } : undefined
          }
          error={error}
          onRetry={refresh}
          rows={rows}
          data={data}
          loading={listLoading}
          pageSize={pageSize}
          skeletonLabel="Cargando las plantas"
          hasCriteria={isFiltering}
          onClearCriteria={clearAll}
          empty={{
            icon: Factory,
            filteredTitle: "Ninguna planta coincide con este filtro o búsqueda.",
            emptyTitle: "Todavía no hay ninguna planta registrada.",
            emptyDescription: canWrite
              ? "Registra la primera con el botón «+» de arriba."
              : "Cuando un administrador registre plantas, aparecerán aquí.",
          }}
          noun="plantas"
          nounSingular="planta"
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          renderCard={(plant) => (
            <SettingsPhoneCard
              key={plant.id}
              title={plant.name}
              active={plant.isActive}
              busy={busyId === plant.id}
              onOpen={canWrite ? () => setModal(plant) : undefined}
              pills={
                <>
                  <MetaPill tone="none" title="País">
                    <Globe aria-hidden className="size-3.5 shrink-0 text-faint" strokeWidth={2.25} />
                    <span className="truncate font-medium text-ink">{COUNTRY_LABEL[plant.country] ?? plant.country}</span>
                  </MetaPill>
                  <MetaPill
                    tone={plant.managerName === null || plant.managerIsActive === false ? "warn" : "none"}
                    title="Administrador"
                  >
                    <UserRound aria-hidden className="size-3.5 shrink-0 text-faint" strokeWidth={2.25} />
                    <span className={`truncate font-medium ${plant.managerName === null ? "text-faint" : "text-ink"}`}>
                      {plant.managerName ?? "Sin administrador"}
                    </span>
                  </MetaPill>
                  {plant.managerName !== null && plant.managerIsActive === false && (
                    <Badge tone="neutral">Administrador inactivo</Badge>
                  )}
                </>
              }
              actions={
                canWrite
                  ? [
                      { key: "edit", label: `Editar ${plant.name}`, icon: Pencil, onClick: () => setModal(plant) },
                      {
                        key: "toggle",
                        label: plant.isActive ? `Desactivar ${plant.name}` : `Reactivar ${plant.name}`,
                        icon: Power,
                        onClick: () => askToggle(plant),
                      },
                      {
                        key: "delete",
                        label: `Eliminar ${plant.name}`,
                        icon: Trash2,
                        onClick: () => askDelete(plant),
                        danger: true,
                      },
                    ]
                  : []
              }
            />
          )}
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
          toolbar={
            <>
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Buscar planta…"
                className="w-full sm:w-[240px]"
              />

              {countryDropdown(false)}

              {(search || country !== "todos") && (
                <ClearFiltersButton
                  onClick={() => {
                    setSearch("");
                    setCountry("todos");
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
                noun="plantas"
              />
            )
          }
        >
          {listLoading ? (
            error !== null ? (
              <ErrorRetry className="p-4" onRetry={refresh}>{error}</ErrorRetry>
            ) : (
              <TableSkeleton rows={pageSize} columns={4} />
            )
          ) : rows.length === 0 ? (
            isFiltering ? (
              <EmptyResult
                message="Ninguna planta coincide con este filtro o búsqueda."
                onClear={() => {
                  setSearch("");
                  setChip("todas");
                  setCountry("todos");
                  setOnlyWithoutManager(false);
                  setPage(1);
                }}
              />
            ) : (
              <ListEmptyState
                icon={Factory}
                isFiltered={false}
                filteredTitle=""
                emptyTitle="Todavía no hay ninguna planta registrada."
                action={
                  canWrite && (
                    <Button size="sm" onClick={() => setModal("nueva")}>
                      <Plus className="h-[15px] w-[15px]" />
                      Nueva planta
                    </Button>
                  )
                }
              />
            )
          ) : (
            <div className="plf-results-in">
              <DataTable>
                <thead>
                  <HeadRow>
                    <Th>Planta</Th>
                    <Th>País</Th>
                    <Th>Administrador</Th>
                    <Th>Estado</Th>
                    {canWrite && <Th className="w-32 text-right">Acciones</Th>}
                  </HeadRow>
                </thead>

                <tbody>
                  {rows.map((plant) => (
                    <Row key={plant.id} busy={busyId === plant.id}>
                      <Td className="text-[12.5px] font-medium text-ink">{plant.name}</Td>
                      <Td className="text-[12.5px] text-subtle">
                        {COUNTRY_LABEL[plant.country] ?? plant.country}
                      </Td>
                      <Td className="text-[12.5px] text-subtle">
                        {plant.managerName === null ? (
                          <span className="text-faint">Sin administrador</span>
                        ) : (
                          <span className="inline-flex items-center gap-2">
                            {plant.managerName}
                            {plant.managerIsActive === false && <Badge tone="neutral">Inactivo</Badge>}
                          </span>
                        )}
                      </Td>
                      <Td>
                        <StatusDot active={plant.isActive} />
                      </Td>
                      {canWrite && (
                        <Td>
                          <div className="flex items-center justify-end gap-1">
                            <RowAction
                              label={`Editar ${plant.name}`}
                              icon={Pencil}
                              onClick={() => setModal(plant)}
                              disabled={busyId === plant.id}
                            />
                            <RowAction
                              label={plant.isActive ? `Desactivar ${plant.name}` : `Reactivar ${plant.name}`}
                              icon={Power}
                              onClick={() => askToggle(plant)}
                              disabled={busyId === plant.id}
                            />
                            <RowAction
                              label={`Eliminar ${plant.name}`}
                              icon={Trash2}
                              danger
                              onClick={() => askDelete(plant)}
                              disabled={busyId === plant.id}
                            />
                          </div>
                        </Td>
                      )}
                    </Row>
                  ))}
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
