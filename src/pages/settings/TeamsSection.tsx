import { Factory, Pencil, Plus, Power, Trash2, Users } from "lucide-react";
import { useState } from "react";
import { settingsApi } from "../../api/settings";
import { ModuleHeader } from "../../components/app/ModuleHeader";
import { ListEmptyState } from "../../components/ui/ListEmptyState";
import { EmptyResult } from "../../components/ui/EmptyResult";
import { ErrorRetry } from "../../components/ui/ErrorRetry";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { DataTable, HeadRow, Row, Td, Th } from "../../components/ui/DataTable";
import { ClearFiltersButton } from "../../components/ui/FilterDropdown";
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
import type { Team } from "../../types/settings";
import { MetaPill } from "../tickets/list/TicketCardCompact";
import { freshCopy } from "./catalogState";
import { SettingsPhoneCard } from "./phone/SettingsPhoneCard";
import { SettingsPhoneList } from "./phone/SettingsPhoneList";
import { SettingsTagSummary } from "./phone/SettingsTagSummary";
import { TeamModal } from "./TeamModal";
import { useCatalogRowActions } from "./useCatalogRowActions";

type ChipKey = "todos" | "activos" | "inactivos";

export function TeamsSection() {
  const { can } = usePermissions();
  const canWrite = can("settings.write");
  const phone = useIsMobile(639);

  const receipts = useReceipts();

  const [search, setSearch] = useState("");
  const [chip, setChip] = useState<ChipKey>("todos");
  // Regla 4 del plan: localizar los equipos sin ningun integrante activo
  // (vacios, o con todos desactivados). Es un filtro aparte del estado.
  const [onlyWithoutMembers, setOnlyWithoutMembers] = useState(false);
  const [pageSize, setPageSize] = useState(10);

  const [modal, setModal] = useState<"nuevo" | Team | null>(null);

  const debouncedSearch = useDebouncedValue(search).trim();

  // Seccion 4.1: la pagina, los filtros, la busqueda, los contadores y el
  // numero de integrantes los resuelve SQL. La vista solo dibuja lo que llega.
  const { data, isStale, error, page, setPage, refresh } = usePagedList({
    queryKey: ["teams"],
    fetch: settingsApi.teams.list,
    criteria: {
      pageSize,
      search: debouncedSearch || undefined,
      status: chip === "todos" ? undefined : chip,
      sort: "recientes",
      members: onlyWithoutMembers ? ("sin-activos" as const) : undefined,
    },
    fallbackError: "No se pudieron cargar los equipos",
  });

  // El aviso en línea cubre la carga inicial; el toast solo avisa cuando
  // la tabla sigue mostrando datos previos y el aviso no se ve.
  useLoadErrorReceipt(data === null || isStale ? null : error, "settings-teams-list", refresh);

  const listLoading = data === null || isStale;
  const rows = isStale ? [] : (data?.items ?? []);
  const counts = data?.counts;
  const isFiltering = debouncedSearch !== "" || chip !== "todos" || onlyWithoutMembers;

  const { busyId, confirmation, closeConfirmation, askToggle, askDelete } = useCatalogRowActions<Team>({
    refresh,
    toggle: {
      confirm: (team) => ({
        tone: "warn",
        icon: Power,
        title: team.isActive ? "Desactivar equipo" : "Reactivar equipo",
        description: team.isActive ? (
          <>
            <strong className="font-semibold text-ink">{team.name}</strong> dejará de ofrecerse donde
            se elija un equipo. Conserva a sus integrantes.
          </>
        ) : (
          <>
            <strong className="font-semibold text-ink">{team.name}</strong> vuelve a estar disponible.
          </>
        ),
        confirmLabel: team.isActive ? "Desactivar" : "Reactivar",
      }),
      run: async (team) => {
        const current = await freshCopy(settingsApi.teams.get, team);
        await settingsApi.teams.update(current.id, {
          name: current.name,
          plantId: current.plantId,
          isActive: !current.isActive,
        });
        return current;
      },
      done: (current) => ({
        action: current.isActive ? "desactivar-equipo" : "reactivar-equipo",
        title: current.isActive ? "Equipo desactivado" : "Equipo reactivado",
        detail: current.name,
      }),
      failed: (team) => ({
        action: "toggle-equipo",
        title: team.isActive ? "No se pudo desactivar el equipo" : "No se pudo reactivar el equipo",
      }),
    },
    /* El servidor es quien sabe si el equipo conserva integrantes: su 409 sube al
       recibo de error con el motivo, y las salidas que ofrece son quitarlos o desactivarlo. */
    remove: {
      confirm: (team) => ({
        tone: "danger",
        icon: Trash2,
        title: "Eliminar equipo",
        description: (
          <>
            <strong className="font-semibold text-ink">{team.name}</strong> se borrará del catálogo.
            Solo es posible si no tiene integrantes; si los tiene, quítalos antes o desactívalo en su
            lugar.
          </>
        ),
        confirmLabel: "Eliminar",
      }),
      run: async (team) => {
        await settingsApi.teams.remove(team.id);
        return team;
      },
      done: (team) => ({ action: "eliminar-equipo", title: "Equipo eliminado", detail: team.name }),
      failed: () => ({ action: "eliminar-equipo", title: "No se pudo eliminar el equipo" }),
    },
  });

  function selectChip(next: ChipKey) {
    setChip(next);
    setPage(1);
  }

  function clearAll() {
    setSearch("");
    setChip("todos");
    setOnlyWithoutMembers(false);
    setPage(1);
  }

  // On phones the tags leave the header and drop, finger-sized, above the cards.
  const summary = (
    <SettingsTagSummary
      touch={phone}
      loadingLabel="Cargando los equipos de trabajo…"
      tags={
        counts
          ? [
              {
                key: "todos",
                label: counts.all === 1 ? "equipo" : "equipos",
                count: counts.all,
                active: chip === "todos" && !onlyWithoutMembers,
                onClick: () => {
                  setOnlyWithoutMembers(false);
                  selectChip("todos");
                },
                tone: "neutral",
                title: "Mostrar todos los equipos",
              },
              {
                key: "activos",
                label: counts.active === 1 ? "activo" : "activos",
                count: counts.active,
                active: chip === "activos",
                onClick: () => selectChip("activos"),
                tone: "emerald",
                dot: true,
                title: "Filtrar por equipos activos",
              },
              {
                key: "inactivos",
                label: counts.inactive === 1 ? "inactivo" : "inactivos",
                count: counts.inactive,
                active: chip === "inactivos",
                onClick: () => selectChip("inactivos"),
                tone: "red",
                dot: true,
                title: "Filtrar por equipos inactivos",
              },
              {
                key: "sin-integrantes",
                label: "sin integrantes",
                count: counts.withoutActiveMembers,
                active: onlyWithoutMembers,
                onClick: () => {
                  setOnlyWithoutMembers((current) => !current);
                  setPage(1);
                },
                tone: "amber",
                dot: true,
                title: "Filtrar por equipos sin integrantes activos",
              },
            ]
          : null
      }
    />
  );
  const header = (
    <ModuleHeader
      title="Equipos"
      summary={phone ? undefined : summary}
      action={
        !phone &&
        canWrite && (
          <Button size="sm" onClick={() => setModal("nuevo")} disabled={busyId !== null}>
            <Plus className="h-[15px] w-[15px]" />
            Nuevo equipo
          </Button>
        )
      }
    />
  );
  const dialogs = (
    <>
      {modal !== null && (
        <TeamModal
          team={modal === "nuevo" ? undefined : modal}
          onClose={() => setModal(null)}
          onSaved={(saved) => {
            const isEdit = modal !== "nuevo";
            receipts.done({
              action: isEdit ? "editar-equipo" : "crear-equipo",
              title: isEdit ? "Equipo actualizado" : "Equipo creado exitosamente",
              detail: saved.name,
            });
            refresh();
          }}
          onMembersChanged={refresh}
        />
      )}

      {confirmation && <ConfirmDialog {...confirmation} onClose={closeConfirmation} />}
    </>
  );

  if (phone) {
    return (
      <>
        <SettingsPhoneList
          header={header}
          summary={summary}
          search={search}
          onSearch={setSearch}
          placeholder="Buscar equipo…"
          create={
            canWrite ? { label: "Nuevo equipo", onClick: () => setModal("nuevo"), disabled: busyId !== null } : undefined
          }
          error={error}
          onRetry={refresh}
          rows={rows}
          data={data}
          loading={listLoading}
          pageSize={pageSize}
          skeletonLabel="Cargando los equipos"
          hasCriteria={isFiltering}
          onClearCriteria={clearAll}
          empty={{
            icon: Users,
            filteredTitle: "Ningún equipo coincide con este filtro o búsqueda.",
            emptyTitle: "Todavía no hay ningún equipo registrado.",
            emptyDescription: canWrite
              ? "Crea el primero con el botón «+» de arriba."
              : "Cuando un administrador registre equipos, aparecerán aquí.",
          }}
          noun="equipos"
          nounSingular="equipo"
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          renderCard={(team) => (
            <SettingsPhoneCard
              key={team.id}
              title={team.name}
              active={team.isActive}
              busy={busyId === team.id}
              onOpen={canWrite ? () => setModal(team) : undefined}
              pills={
                <>
                  <MetaPill tone="none" title="Planta">
                    <Factory aria-hidden className="size-3.5 shrink-0 text-faint" strokeWidth={2.25} />
                    <span className={`truncate font-medium ${team.plantName ? "text-ink" : "text-faint"}`}>
                      {team.plantName ?? "Sin planta"}
                    </span>
                  </MetaPill>
                  <MetaPill tone={team.memberCount === 0 ? "warn" : "none"} title="Integrantes">
                    <Users aria-hidden className="size-3.5 shrink-0 text-faint" strokeWidth={2.25} />
                    <span className="truncate font-semibold tabular-nums text-ink">
                      {team.memberCount === 0
                        ? "Sin integrantes"
                        : `${team.memberCount} ${team.memberCount === 1 ? "integrante" : "integrantes"}`}
                    </span>
                  </MetaPill>
                </>
              }
              actions={
                canWrite
                  ? [
                      { key: "edit", label: `Editar ${team.name}`, icon: Pencil, onClick: () => setModal(team) },
                      {
                        key: "toggle",
                        label: team.isActive ? `Desactivar ${team.name}` : `Reactivar ${team.name}`,
                        icon: Power,
                        onClick: () => askToggle(team),
                      },
                      {
                        key: "delete",
                        label: `Eliminar ${team.name}`,
                        icon: Trash2,
                        onClick: () => askDelete(team),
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
                placeholder="Buscar equipo…"
                className="w-full sm:w-[260px]"
              />
              {search && <ClearFiltersButton onClick={() => setSearch("")} title="Limpiar búsqueda" />}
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
                noun="equipos"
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
                message="Ningún equipo coincide con este filtro o búsqueda."
                onClear={() => {
                  setSearch("");
                  setChip("todos");
                  setOnlyWithoutMembers(false);
                  setPage(1);
                }}
              />
            ) : (
              <ListEmptyState
                icon={Users}
                isFiltered={false}
                filteredTitle=""
                emptyTitle="Todavía no hay ningún equipo registrado."
                action={
                  canWrite && (
                    <Button size="sm" onClick={() => setModal("nuevo")}>
                      <Plus className="h-[15px] w-[15px]" />
                      Nuevo equipo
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
                    <Th>Equipo</Th>
                    <Th>Planta</Th>
                    <Th>Integrantes</Th>
                    <Th>Estado</Th>
                    {canWrite && <Th className="w-32 text-right">Acciones</Th>}
                  </HeadRow>
                </thead>

                <tbody>
                  {rows.map((team) => (
                    <Row key={team.id} busy={busyId === team.id}>
                      <Td className="text-[12.5px] font-medium text-ink">{team.name}</Td>
                      <Td className="text-[12.5px] text-subtle">
                        {team.plantName ?? <span className="text-faint">Sin planta</span>}
                      </Td>
                      <Td className="text-[12.5px] text-subtle">
                        {team.memberCount === 0 ? (
                          <span className="text-faint">Sin integrantes</span>
                        ) : (
                          team.memberCount
                        )}
                      </Td>
                      <Td>
                        <StatusDot active={team.isActive} />
                      </Td>
                      {canWrite && (
                        <Td>
                          <div className="flex items-center justify-end gap-1">
                            <RowAction
                              label={`Editar ${team.name}`}
                              icon={Pencil}
                              onClick={() => setModal(team)}
                              disabled={busyId === team.id}
                            />
                            <RowAction
                              label={team.isActive ? `Desactivar ${team.name}` : `Reactivar ${team.name}`}
                              icon={Power}
                              onClick={() => askToggle(team)}
                              disabled={busyId === team.id}
                            />
                            <RowAction
                              label={`Eliminar ${team.name}`}
                              icon={Trash2}
                              danger
                              onClick={() => askDelete(team)}
                              disabled={busyId === team.id}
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
