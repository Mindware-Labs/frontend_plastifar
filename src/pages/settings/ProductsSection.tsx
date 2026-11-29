import { Factory, FileUp, Layers, Pencil, Plus, Power, Trash2, Package } from "lucide-react";
import { useState } from "react";
import { settingsApi } from "../../api/settings";
import { catalogs, fetchCatalog } from "../../lib/catalogQueries";
import { ModuleHeader } from "../../components/app/ModuleHeader";
import { SheetField } from "../../components/phone-list/PhoneFilterSheet";
import { StatusTagSummary } from "../../components/app/StatusTagSummary";
import { ListEmptyState } from "../../components/ui/ListEmptyState";
import { EmptyResult } from "../../components/ui/EmptyResult";
import { ErrorRetry } from "../../components/ui/ErrorRetry";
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
import {
  PLANT_COUNTRIES,
  type Plant,
  type PlantCountry,
  type Product,
  type ProductLine,
} from "../../types/settings";
import { MetaPill } from "../tickets/list/TicketCardCompact";
import { freshCopy, useReferenceData } from "./catalogState";
import { SettingsFiltersSheet } from "./phone/SettingsFiltersSheet";
import { SettingsPhoneCard } from "./phone/SettingsPhoneCard";
import { SettingsPhoneList } from "./phone/SettingsPhoneList";
import { ProductImportModal } from "./ProductImportModal";
import { ProductModal } from "./ProductModal";
import { useCatalogRowActions } from "./useCatalogRowActions";

type ChipKey = "todos" | "activos" | "inactivos";

/** Valor de los filtros de planta y de línea sin nada elegido. */
const TODOS = "todos";

const COUNTRY_LABEL: Record<PlantCountry, string> = Object.fromEntries(
  PLANT_COUNTRIES.map(({ value, label }) => [value, label]),
) as Record<PlantCountry, string>;

// El pais acompaña al nombre porque las plantas lo repiten entre paises.
function plantLabel(name: string, country: PlantCountry | null) {
  return country ? `${name} · ${COUNTRY_LABEL[country] ?? country}` : name;
}

export function ProductsSection() {
  const { can } = usePermissions();
  const canWrite = can("settings.write");
  const phone = useIsMobile(639);

  const receipts = useReceipts();

  const [search, setSearch] = useState("");
  const [plantId, setPlantId] = useState(TODOS);
  const [productLineId, setProductLineId] = useState(TODOS);
  const [chip, setChip] = useState<ChipKey>("todos");
  const [pageSize, setPageSize] = useState(10);

  const [modal, setModal] = useState<"nuevo" | Product | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  const debouncedSearch = useDebouncedValue(search).trim();

  /* Plantas y lineas son catalogos acotados y se recorren enteros: alimentan los
     dos filtros y las opciones del dialogo. Un fallo no vacia la pantalla; los
     filtros quedan sin opciones y el dialogo conserva lo que el producto tenia. */
  const plantsRef = useReferenceData<Plant[]>(
    catalogs.plants().queryKey,
    () => fetchCatalog(catalogs.plants()),
    [],
  );
  const linesRef = useReferenceData<ProductLine[]>(
    catalogs.productLines().queryKey,
    () => fetchCatalog(catalogs.productLines()),
    [],
  );
  const referencesFailed = plantsRef.failed || linesRef.failed;

  // Seccion 4.1: la pagina, los filtros, la busqueda y los contadores los
  // resuelve SQL. La vista solo dibuja lo que llega.
  const { data, isStale, error, page, setPage, refresh } = usePagedList({
    queryKey: ["products"],
    fetch: settingsApi.products.list,
    criteria: {
      pageSize,
      search: debouncedSearch || undefined,
      plantId: plantId === TODOS ? undefined : Number(plantId),
      sort: "recientes",
      productLineId: productLineId === TODOS ? undefined : Number(productLineId),
      status: chip === "todos" ? undefined : chip,
    },
    fallbackError: "No se pudieron cargar los productos",
  });

  // El aviso en línea cubre la carga inicial; el toast solo avisa cuando
  // la tabla sigue mostrando datos previos y el aviso no se ve.
  useLoadErrorReceipt(data === null || isStale ? null : error, "settings-products-list", refresh);
  useLoadErrorReceipt(
    referencesFailed
      ? "No se pudieron cargar las plantas o las líneas de producto para los filtros"
      : null,
    "settings-products-references",
    () => {
      plantsRef.reload();
      linesRef.reload();
    },
  );

  const listLoading = data === null || isStale;
  const rows = isStale ? [] : (data?.items ?? []);
  const counts = data?.counts;
  const isFiltering =
    debouncedSearch !== "" || chip !== "todos" || plantId !== TODOS || productLineId !== TODOS;

  const { busyId, confirmation, closeConfirmation, askToggle, askDelete } = useCatalogRowActions<Product>({
    refresh,
    toggle: {
      confirm: (product) => ({
        tone: "warn",
        icon: Power,
        title: product.isActive ? "Desactivar producto" : "Reactivar producto",
        description: product.isActive ? (
          <>
            <strong className="font-semibold text-ink">{product.name}</strong> dejará de ofrecerse en
            formularios nuevos. Los que ya lo nombran conservan su código y su descripción.
          </>
        ) : (
          <>
            <strong className="font-semibold text-ink">{product.name}</strong> vuelve a estar disponible.
          </>
        ),
        confirmLabel: product.isActive ? "Desactivar" : "Reactivar",
      }),
      run: async (product) => {
        const current = await freshCopy(settingsApi.products.get, product);
        await settingsApi.products.update(current.id, {
          code: current.code,
          name: current.name,
          // Sin estos dos el servidor los vaciaría al cambiar el estado.
          codePfi: current.codePfi,
          nameEn: current.nameEn,
          productLineId: current.productLineId,
          plantId: current.plantId,
          isActive: !current.isActive,
        });
        return current;
      },
      done: (current) => ({
        action: current.isActive ? "desactivar-producto" : "reactivar-producto",
        title: current.isActive ? "Producto desactivado" : "Producto reactivado",
        detail: `${current.code} · ${current.name}`,
      }),
      failed: (product) => ({
        action: "toggle-producto",
        title: product.isActive ? "No se pudo desactivar el producto" : "No se pudo reactivar el producto",
      }),
    },
    /* El servidor es quien sabe si algun formulario ya nombra el producto: su 409
       sube al recibo de error con el motivo, y la salida que ofrece es desactivarlo. */
    remove: {
      confirm: (product) => ({
        tone: "danger",
        icon: Trash2,
        title: "Eliminar producto",
        description: (
          <>
            <strong className="font-semibold text-ink">
              {product.code} · {product.name}
            </strong>{" "}
            se borrará del catálogo. Solo es posible si ningún formulario lo nombra; si alguno lo hace,
            desactívalo en su lugar.
          </>
        ),
        confirmLabel: "Eliminar",
      }),
      run: async (product) => {
        await settingsApi.products.remove(product.id);
        return product;
      },
      done: (product) => ({
        action: "eliminar-producto",
        title: "Producto eliminado",
        detail: `${product.code} · ${product.name}`,
      }),
      failed: () => ({ action: "eliminar-producto", title: "No se pudo eliminar el producto" }),
    },
  });

  function clearAll() {
    setSearch("");
    setChip("todos");
    setPlantId(TODOS);
    setProductLineId(TODOS);
    setPage(1);
  }

  // Built once: the desktop toolbar and the phone sheet offer the same plants and lines.
  const plantDropdown = (block: boolean) => (
    <FilterDropdown
      block={block}
      title="Seleccionar planta"
      aria-label="Filtrar por planta"
      value={plantId}
      onChange={setPlantId}
      defaultIcon={<Factory className={block ? "h-4 w-4 text-zinc-500" : "h-3.5 w-3.5 text-faint"} />}
      options={[
        { value: TODOS, label: "Todas las plantas" },
        ...plantsRef.data.map((plant) => ({
          value: String(plant.id),
          label: plantLabel(plant.name, plant.country),
        })),
      ]}
    />
  );
  const lineDropdown = (block: boolean) => (
    <FilterDropdown
      block={block}
      title="Seleccionar línea de producto"
      aria-label="Filtrar por línea de producto"
      value={productLineId}
      onChange={setProductLineId}
      defaultIcon={<Layers className={block ? "h-4 w-4 text-zinc-500" : "h-3.5 w-3.5 text-faint"} />}
      options={[
        { value: TODOS, label: "Todas las líneas" },
        ...linesRef.data.map((line) => ({ value: String(line.id), label: line.name })),
      ]}
    />
  );

  // On phones the tags leave the header and drop, finger-sized, above the cards.
  const summary = (
    <StatusTagSummary
      touch={phone}
      tags={
        counts
          ? [
              {
                key: "todos",
                label: counts.all === 1 ? "producto" : "productos",
                count: counts.all,
                tone: "neutral",
                title: "Mostrar todos los productos",
              },
              {
                key: "activos",
                label: counts.active === 1 ? "activo" : "activos",
                count: counts.active,
                tone: "emerald",
                dot: true,
                title: "Filtrar por productos activos",
              },
              {
                key: "inactivos",
                label: counts.inactive === 1 ? "inactivo" : "inactivos",
                count: counts.inactive,
                tone: "red",
                dot: true,
                title: "Filtrar por productos inactivos",
              },
            ]
          : null
      }
      active={chip}
      onSelect={(key) => {
        setChip(key);
        setPage(1);
      }}
      loadingLabel="Cargando el catálogo de productos…"
    />
  );
  const importButton = (
    <Button size="sm" variant="secondary" onClick={() => setIsImporting(true)} disabled={busyId !== null}>
      <FileUp className="h-[15px] w-[15px]" />
      Cargar archivo
    </Button>
  );
  const header = (
    <ModuleHeader
      title="Productos"
      summary={phone ? undefined : summary}
      action={
        canWrite &&
        (phone ? (
          // On phones "+" lives in the controls row; the file upload stays on the title row.
          importButton
        ) : (
          <div className="flex items-center gap-2">
            {importButton}
            <Button size="sm" onClick={() => setModal("nuevo")} disabled={busyId !== null}>
              <Plus className="h-[15px] w-[15px]" />
              Nuevo producto
            </Button>
          </div>
        ))
      }
    />
  );
  const dialogs = (
    <>
      {modal !== null && (
        <ProductModal
          product={modal === "nuevo" ? undefined : modal}
          productLines={linesRef.data}
          plants={plantsRef.data}
          referencesFailed={referencesFailed}
          onClose={() => setModal(null)}
          onSaved={(saved) => {
            const isEdit = modal !== "nuevo";
            receipts.done({
              action: isEdit ? "editar-producto" : "crear-producto",
              title: isEdit ? "Producto actualizado" : "Producto creado exitosamente",
              detail: `${saved.code} · ${saved.name}`,
            });
            refresh();
          }}
        />
      )}

      {isImporting && <ProductImportModal onClose={() => setIsImporting(false)} onImported={refresh} />}

      {confirmation && <ConfirmDialog {...confirmation} onClose={closeConfirmation} />}
    </>
  );

  if (phone) {
    const sheetActiveCount = (plantId !== TODOS ? 1 : 0) + (productLineId !== TODOS ? 1 : 0);

    return (
      <>
        <SettingsPhoneList
          header={header}
          summary={summary}
          search={search}
          onSearch={setSearch}
          placeholder="Buscar productos…"
          filters={{
            activeCount: sheetActiveCount,
            render: (close) => (
              <SettingsFiltersSheet
                eyebrow="Productos"
                total={data?.total}
                noun="productos"
                nounSingular="producto"
                activeCount={sheetActiveCount}
                onClear={() => {
                  setPlantId(TODOS);
                  setProductLineId(TODOS);
                }}
                pageSize={pageSize}
                onPageSizeChange={setPageSize}
                onClose={close}
              >
                <SheetField label="Planta">{plantDropdown(true)}</SheetField>
                <SheetField label="Línea de producto">{lineDropdown(true)}</SheetField>
              </SettingsFiltersSheet>
            ),
          }}
          create={
            canWrite ? { label: "Nuevo producto", onClick: () => setModal("nuevo"), disabled: busyId !== null } : undefined
          }
          error={error}
          onRetry={refresh}
          rows={rows}
          data={data}
          loading={listLoading}
          pageSize={pageSize}
          skeletonLabel="Cargando los productos"
          hasCriteria={isFiltering}
          onClearCriteria={clearAll}
          empty={{
            icon: Package,
            filteredTitle: "Ningún producto coincide con este filtro o búsqueda.",
            emptyTitle: "Todavía no hay ningún producto registrado.",
            emptyDescription: canWrite
              ? "Crea uno con el botón «+» de arriba o carga el catálogo desde un archivo."
              : "Cuando un administrador registre productos, aparecerán aquí.",
          }}
          noun="productos"
          nounSingular="producto"
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          renderCard={(product) => (
            <SettingsPhoneCard
              key={product.id}
              title={product.name}
              active={product.isActive}
              busy={busyId === product.id}
              onOpen={canWrite ? () => setModal(product) : undefined}
              subtitle={product.nameEn ? <span lang="en">{product.nameEn}</span> : undefined}
              pills={
                <>
                  <MetaPill tone="none" title="Código">
                    <span className="truncate font-mono text-[12px] text-brand-gray">{product.code}</span>
                  </MetaPill>
                  {product.codePfi && (
                    <MetaPill tone="none" title="Código PFI · mercado internacional">
                      <span className="truncate font-mono text-[12px] text-brand-gray">PFI {product.codePfi}</span>
                    </MetaPill>
                  )}
                  <MetaPill tone="none" title="Línea de producto">
                    <Layers aria-hidden className="size-3.5 shrink-0 text-faint" strokeWidth={2.25} />
                    <span className={`truncate font-medium ${product.productLineName ? "text-ink" : "text-faint"}`}>
                      {product.productLineName ?? "Sin línea"}
                    </span>
                  </MetaPill>
                  <MetaPill tone="none" title="Planta">
                    <Factory aria-hidden className="size-3.5 shrink-0 text-faint" strokeWidth={2.25} />
                    <span className={`truncate font-medium ${product.plantName !== null ? "text-ink" : "text-faint"}`}>
                      {product.plantName !== null ? plantLabel(product.plantName, product.plantCountry) : "Sin planta"}
                    </span>
                  </MetaPill>
                </>
              }
              actions={
                canWrite
                  ? [
                      { key: "edit", label: `Editar ${product.name}`, icon: Pencil, onClick: () => setModal(product) },
                      {
                        key: "toggle",
                        label: product.isActive ? `Desactivar ${product.name}` : `Reactivar ${product.name}`,
                        icon: Power,
                        onClick: () => askToggle(product),
                      },
                      {
                        key: "delete",
                        label: `Eliminar ${product.name}`,
                        icon: Trash2,
                        onClick: () => askDelete(product),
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
                placeholder="Buscar por código, PFI o descripción…"
                className="w-full sm:w-[260px]"
              />

              {plantDropdown(false)}

              {lineDropdown(false)}

              {(search || plantId !== TODOS || productLineId !== TODOS) && (
                <ClearFiltersButton
                  onClick={() => {
                    setSearch("");
                    setPlantId(TODOS);
                    setProductLineId(TODOS);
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
                noun="productos"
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
                message="Ningún producto coincide con este filtro o búsqueda."
                onClear={() => {
                  setSearch("");
                  setChip("todos");
                  setPlantId(TODOS);
                  setProductLineId(TODOS);
                  setPage(1);
                }}
              />
            ) : (
              <ListEmptyState
                icon={Package}
                isFiltered={false}
                filteredTitle=""
                emptyTitle="Todavía no hay ningún producto registrado."
                emptyDescription="Crea uno o carga el catálogo desde un archivo."
                action={
                  canWrite && (
                    <Button size="sm" onClick={() => setModal("nuevo")}>
                      <Plus className="h-[15px] w-[15px]" />
                      Nuevo producto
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
                    <Th>Descripción</Th>
                    <Th>Línea de producto</Th>
                    <Th>Planta</Th>
                    <Th>Estado</Th>
                    {canWrite && <Th className="w-32 text-right">Acciones</Th>}
                  </HeadRow>
                </thead>

                <tbody>
                  {rows.map((product) => (
                    <Row key={product.id} busy={busyId === product.id}>
                      <Td className="leading-tight">
                        <span className="font-mono text-[12px] text-brand-gray">{product.code}</span>
                        {product.codePfi && (
                          <span
                            className="mt-0.5 block font-mono text-[11px] text-faint"
                            title="Código PFI · mercado internacional"
                          >
                            PFI {product.codePfi}
                          </span>
                        )}
                      </Td>
                      <Td className="text-[12.5px] font-medium leading-tight text-ink">
                        {product.name}
                        {product.nameEn && (
                          <span className="mt-0.5 block text-[11.5px] font-normal text-faint" lang="en">
                            {product.nameEn}
                          </span>
                        )}
                      </Td>
                      <Td className="text-[12.5px] text-subtle">
                        {product.productLineName ?? <span className="text-faint">Sin línea</span>}
                      </Td>
                      <Td className="text-[12.5px] text-subtle">
                        {product.plantName !== null ? (
                          plantLabel(product.plantName, product.plantCountry)
                        ) : (
                          <span className="text-faint">Sin planta</span>
                        )}
                      </Td>
                      <Td>
                        <StatusDot active={product.isActive} />
                      </Td>
                      {canWrite && (
                        <Td>
                          <div className="flex items-center justify-end gap-1">
                            <RowAction
                              label={`Editar ${product.name}`}
                              icon={Pencil}
                              onClick={() => setModal(product)}
                              disabled={busyId === product.id}
                            />
                            <RowAction
                              label={
                                product.isActive
                                  ? `Desactivar ${product.name}`
                                  : `Reactivar ${product.name}`
                              }
                              icon={Power}
                              onClick={() => askToggle(product)}
                              disabled={busyId === product.id}
                            />
                            <RowAction
                              label={`Eliminar ${product.name}`}
                              icon={Trash2}
                              danger
                              onClick={() => askDelete(product)}
                              disabled={busyId === product.id}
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
