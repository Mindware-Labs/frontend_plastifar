import { Ban, CheckCircle2, Pencil, Plus, Layers } from "lucide-react";
import { useState } from "react";
import { settingsApi } from "../../api/settings";
import { ModuleHeader } from "../../components/app/ModuleHeader";
import { StatusTagSummary } from "../../components/app/StatusTagSummary";
import { ListEmptyState } from "../../components/ui/ListEmptyState";
import { EmptyResult } from "../../components/ui/EmptyResult";
import { ErrorRetry } from "../../components/ui/ErrorRetry";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { DataTable, HeadRow, Row, Td, Th } from "../../components/ui/DataTable";
import { ClearFiltersButton } from "../../components/ui/FilterDropdown";
import { ListPanel } from "../../components/ui/ListPanel";
import { RowAction } from "../../components/ui/RowAction";
import { SearchInput } from "../../components/ui/SearchInput";
import { Pagination } from "../../components/ui/Pagination";
import { TableSkeleton } from "../../components/ui/Skeleton";
import { StatusDot } from "../../components/ui/StatusDot";
import { useReceipts } from "../../context/useReceipts";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useLoadErrorReceipt } from "../../hooks/useNoticeReceipts";
import { usePagedList } from "../../hooks/usePagedList";
import { useIsMobile } from "../../hooks/useIsMobile";
import { usePermissions } from "../../hooks/usePermissions";
import type { ProductLine } from "../../types/settings";
import { MetaPill } from "../tickets/list/TicketCardCompact";
import { freshCopy } from "./catalogState";
import { SettingsPhoneCard } from "./phone/SettingsPhoneCard";
import { SettingsPhoneList } from "./phone/SettingsPhoneList";
import { ProductLineModal } from "./ProductLineModal";
import { useCatalogRowActions } from "./useCatalogRowActions";

type ChipKey = "todas" | "activas" | "inactivas";

export function ProductLinesSection() {
  const { can } = usePermissions();
  const canWrite = can("settings.write");
  const phone = useIsMobile(639);
  const receipts = useReceipts();

  const [search, setSearch] = useState("");
  const [chip, setChip] = useState<ChipKey>("todas");
  const [pageSize, setPageSize] = useState(10);

  const [modal, setModal] = useState<"nueva" | ProductLine | null>(null);

  const debouncedSearch = useDebouncedValue(search).trim();

  // Seccion 4.1: la pagina, el filtro, la busqueda y los contadores los resuelve
  // SQL. La vista solo dibuja lo que llega.
  const { data, isStale, error, page, setPage, refresh } = usePagedList({
    queryKey: ["product-lines"],
    fetch: settingsApi.productLines.list,
    criteria: {
      pageSize,
      search: debouncedSearch || undefined,
      status: chip === "todas" ? undefined : chip,
      sort: "recientes",
    },
    fallbackError: "No se pudieron cargar las líneas de producto",
  });

  // El aviso en línea cubre la carga inicial; el toast solo avisa cuando
  // la tabla sigue mostrando datos previos y el aviso no se ve.
  useLoadErrorReceipt(data === null || isStale ? null : error, "settings-product-lines-list", refresh);

  const listLoading = data === null || isStale;
  const rows = isStale ? [] : (data?.items ?? []);
  const counts = data?.counts;
  // Sin criterio activo, una pagina vacia significa catalogo vacio; con
  // criterio, que nada coincide. Los contadores no distinguen ese caso: se
  // calculan sobre el filtro base, no sobre la tabla entera.
  const isFiltering = debouncedSearch !== "" || chip !== "todas";

  /**
   * RF-K5: no se desactiva la ultima linea en uso. La regla la aplica el
   * servidor, que es el unico que sabe cuantos motivos la exigen: su 409 sube al
   * recibo de error. Adelantarla aqui exigia contar sobre lo cargado, y lo cargado es
   * una pagina.
   */
  const { busyId, confirmation, closeConfirmation, askToggle } = useCatalogRowActions<ProductLine>({
    refresh,
    toggle: {
      confirm: (line) => {
        const willDeactivate = line.isActive;
        return {
          tone: "warn",
          icon: willDeactivate ? Ban : CheckCircle2,
          title: willDeactivate ? "Desactivar línea" : "Reactivar línea",
          description: willDeactivate ? (
            <>
              <strong className="font-semibold text-ink">{line.name}</strong> dejará de ofrecerse al
              abrir un ticket o una HCA. El historial que ya la referencia se conserva.
            </>
          ) : (
            <>
              <strong className="font-semibold text-ink">{line.name}</strong> vuelve a estar disponible
              en tickets y hojas de corrección.
            </>
          ),
          confirmLabel: willDeactivate ? "Desactivar" : "Reactivar",
        };
      },
      run: async (line) => {
        const current = await freshCopy(settingsApi.productLines.get, line);
        await settingsApi.productLines.update(current.id, {
          code: current.code,
          name: current.name,
          isActive: !current.isActive,
        });
        return current;
      },
      done: (current) => {
        const nextActive = !current.isActive;
        return {
          action: nextActive ? "reactivar-linea" : "desactivar-linea",
          title: nextActive ? "Línea reactivada" : "Línea desactivada",
          detail: `${current.name} (${current.code})`,
        };
      },
      failed: (line) => ({
        action: "toggle-linea",
        title: line.isActive ? "No se pudo desactivar la línea" : "No se pudo reactivar la línea",
      }),
    },
  });

  function clearAll() {
    setSearch("");
    setChip("todas");
    setPage(1);
  }

  // On phones the tags leave the header and drop, finger-sized, above the cards.
  const summary = (
    <StatusTagSummary
      touch={phone}
      tags={
        counts
          ? [
              {
                key: "todas",
                label: counts.all === 1 ? "línea" : "líneas",
                count: counts.all,
                tone: "neutral",
                title: "Mostrar todas las líneas de producto",
              },
              {
                key: "activas",
                label: counts.active === 1 ? "activa" : "activas",
                count: counts.active,
                tone: "emerald",
                dot: true,
                title: "Filtrar por líneas activas",
              },
              {
                key: "inactivas",
                label: counts.inactive === 1 ? "inactiva" : "inactivas",
                count: counts.inactive,
                tone: "red",
                dot: true,
                title: "Filtrar por líneas inactivas",
              },
            ]
          : null
      }
      active={chip}
      onSelect={(key) => {
        setChip(key);
        setPage(1);
      }}
      loadingLabel="Cargando las líneas de producto…"
    />
  );
  const header = (
    <ModuleHeader
      title="Líneas de productos"
      summary={phone ? undefined : summary}
      action={
        !phone &&
        canWrite && (
          <Button size="sm" onClick={() => setModal("nueva")} disabled={busyId !== null}>
            <Plus className="h-[15px] w-[15px]" />
            Nueva línea
          </Button>
        )
      }
    />
  );
  const dialogs = (
    <>
      {modal !== null && (
        <ProductLineModal
          line={modal === "nueva" ? undefined : modal}
          onClose={() => setModal(null)}
          onSaved={(saved) => {
            const isEdit = modal !== "nueva";
            receipts.done({
              action: isEdit ? "editar-linea" : "crear-linea",
              title: isEdit ? "Línea actualizada" : "Línea creada exitosamente",
              detail: `${saved.name} (${saved.code})`,
            });
            refresh();
          }}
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
          placeholder="Buscar líneas…"
          create={
            canWrite ? { label: "Nueva línea", onClick: () => setModal("nueva"), disabled: busyId !== null } : undefined
          }
          error={error}
          onRetry={refresh}
          rows={rows}
          data={data}
          loading={listLoading}
          pageSize={pageSize}
          skeletonLabel="Cargando las líneas de producto"
          hasCriteria={isFiltering}
          onClearCriteria={clearAll}
          empty={{
            icon: Layers,
            filteredTitle: "Ninguna línea coincide con este filtro o búsqueda.",
            emptyTitle: "Todavía no hay ninguna línea de producto configurada.",
            emptyDescription: canWrite
              ? "Crea la primera con el botón «+» de arriba."
              : "Cuando un administrador configure líneas de producto, aparecerán aquí.",
          }}
          noun="líneas"
          nounSingular="línea"
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          renderCard={(line) => (
            <SettingsPhoneCard
              key={line.id}
              title={line.name}
              active={line.isActive}
              busy={busyId === line.id}
              onOpen={canWrite ? () => setModal(line) : undefined}
              pills={
                <MetaPill tone="none" title="Código">
                  <span className="truncate font-mono text-[12px] text-brand-gray">{line.code}</span>
                </MetaPill>
              }
              actions={
                canWrite
                  ? [
                      { key: "edit", label: `Editar ${line.name}`, icon: Pencil, onClick: () => setModal(line) },
                      {
                        key: "toggle",
                        label: line.isActive ? `Desactivar ${line.name}` : `Reactivar ${line.name}`,
                        icon: line.isActive ? Ban : CheckCircle2,
                        onClick: () => askToggle(line),
                        danger: line.isActive,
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
                placeholder="Buscar por nombre o código…"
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
                noun="líneas"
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
                message="Ninguna línea coincide con este filtro o búsqueda."
                onClear={() => {
                  setSearch("");
                  setChip("todas");
                  setPage(1);
                }}
              />
            ) : (
              <ListEmptyState
                icon={Layers}
                isFiltered={false}
                filteredTitle=""
                emptyTitle="Todavía no hay ninguna línea de producto configurada."
                action={
                  canWrite && (
                    <Button size="sm" onClick={() => setModal("nueva")}>
                      <Plus className="h-[15px] w-[15px]" />
                      Nueva línea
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
                    <Th>Código</Th>
                    <Th>Línea</Th>
                    <Th>Estado</Th>
                    {canWrite && <Th className="w-24 text-right">Acciones</Th>}
                  </HeadRow>
                </thead>

                <tbody>
                  {rows.map((line) => (
                    <Row key={line.id} busy={busyId === line.id}>
                      <Td>
                        <span className="font-mono text-[12px] text-brand-gray">{line.code}</span>
                      </Td>
                      <Td className="text-[12.5px] font-medium text-ink">{line.name}</Td>
                      <Td>
                        <StatusDot active={line.isActive} />
                      </Td>
                      {canWrite && (
                        <Td>
                          <div className="flex items-center justify-end gap-1">
                            <RowAction
                              label={`Editar ${line.name}`}
                              icon={Pencil}
                              onClick={() => setModal(line)}
                              disabled={busyId === line.id}
                            />
                            <RowAction
                              label={line.isActive ? `Desactivar ${line.name}` : `Reactivar ${line.name}`}
                              icon={line.isActive ? Ban : CheckCircle2}
                              onClick={() => askToggle(line)}
                              disabled={busyId === line.id}
                              danger={line.isActive}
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
