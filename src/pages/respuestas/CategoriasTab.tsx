import {
  MessageSquareText,
  Pencil,
  Plus,
  Tag,
  Trash2,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { cannedCategoriesApi } from "../../api/canned";
import { PhoneCardList } from "../../components/phone-list/PhoneCardList";
import { PhoneListControls } from "../../components/phone-list/PhoneListControls";
import { PhoneListShell } from "../../components/phone-list/PhoneListShell";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog, type ConfirmDialogProps } from "../../components/ui/ConfirmDialog";
import { DataTable, HeadRow, Row, Td, Th } from "../../components/ui/DataTable";
import { ClearFiltersButton } from "../../components/ui/FilterDropdown";
import { ListEmptyState } from "../../components/ui/ListEmptyState";
import { ListPanel } from "../../components/ui/ListPanel";
import { Pagination } from "../../components/ui/Pagination";
import { RowAction } from "../../components/ui/RowAction";
import { SearchInput } from "../../components/ui/SearchInput";
import { SelectBox } from "../../components/ui/SelectBox";
import { TableSkeleton } from "../../components/ui/Skeleton";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useIsMobile } from "../../hooks/useIsMobile";
import { usePagedList } from "../../hooks/usePagedList";
import { usePermissions } from "../../hooks/usePermissions";
import { formatDateTime } from "../../lib/format";
import { useReceipts } from "../../context/useReceipts";
import { useLoadErrorReceipt } from "../../hooks/useNoticeReceipts";
import type { CategoriaResponseItem } from "../../types/api";
import { getCategoryBadgeClasses } from "./cannedHelpers";
import { CategoriaModal } from "./CategoriaModal";
import { CategoryCard } from "./CategoryCard";

interface CategoriasTabProps {
  onCategoriesChanged?: () => void;
  /** Abre el modal de nueva categoría (acción en ModuleHeader). */
  pendingNew?: boolean;
  onPendingNewConsumed?: () => void;
  /** Teléfono: el título y el control de secciones que pinta la página, porque aquí la lista lleva su propia cabecera. */
  phoneHeader?: ReactNode;
  phoneTabs?: ReactNode;
}

export function CategoriasTab({
  onCategoriesChanged,
  pendingNew,
  onPendingNewConsumed,
  phoneHeader,
  phoneTabs,
}: CategoriasTabProps) {
  const phone = useIsMobile(639);
  const { can } = usePermissions();
  const canMailSend = can("mail.send");
  const receipts = useReceipts();

  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState(10);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [confirmation, setConfirmation] = useState<Omit<ConfirmDialogProps, "onClose"> | null>(null);
  const [modal, setModal] = useState<"nueva" | CategoriaResponseItem | null>(null);

  const debouncedSearch = useDebouncedValue(search).trim();

  const { data, isStale, error, setPage, refresh } = usePagedList({
    fetch: cannedCategoriesApi.list,
    criteria: { pageSize, search: debouncedSearch || undefined, sort: "recientes" },
    fallbackError: "No se pudieron cargar las categorías.",
  });

  function reload() {
    refresh();
    onCategoriesChanged?.();
  }

  useEffect(() => {
    if (!pendingNew) return;
    setModal("nueva");
    onPendingNewConsumed?.();
  }, [pendingNew, onPendingNewConsumed]);

  useLoadErrorReceipt(error, "canned-categories-list", refresh);

  const listLoading = data === null || isStale;
  const rows = isStale ? [] : (data?.items ?? []);
  const hasSearch = Boolean(debouncedSearch);

  // Selección múltiple
  const allPageSelected = rows.length > 0 && rows.every((item) => selectedIds.includes(item.id));
  const somePageSelected = rows.some((item) => selectedIds.includes(item.id));
  const pageState: boolean | "mixed" = allPageSelected ? true : somePageSelected ? "mixed" : false;

  function toggleSelection(id: number) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  }

  function toggleAllOnPage() {
    setSelectedIds((prev) => {
      if (allPageSelected) return prev.filter((id) => !rows.some((item) => item.id === id));
      const ids = new Set(prev);
      for (const item of rows) ids.add(item.id);
      return [...ids];
    });
  }

  function askDelete(item: CategoriaResponseItem) {
    setConfirmation({
      tone: "danger",
      icon: Trash2,
      title: "Eliminar categoría",
      description: (
        <>
          Se eliminará la categoría <strong className="font-semibold text-ink">{item.name}</strong>.
          {item.responseCount > 0 && (
            <span className="block mt-1 text-zinc-500">
              Las {item.responseCount} plantillas asociadas no se borrarán; quedarán en categoría "General".
            </span>
          )}
        </>
      ),
      confirmLabel: "Eliminar",
      onConfirm: async () => {
        setBusyId(item.id);
        try {
          await cannedCategoriesApi.remove(item.id);
          receipts.done({ action: "eliminar-categoria-plantilla", title: "Categoría eliminada", detail: item.name });
          setSelectedIds((prev) => prev.filter((i) => i !== item.id));
          reload();
        } catch (err) {
          receipts.failed({
            action: "eliminar-categoria-plantilla",
            title: "No se pudo eliminar la categoría",
            detail: err instanceof Error ? err.message : undefined,
          });
        } finally {
          setBusyId(null);
        }
      },
    });
  }

  function askBulkDelete() {
    const count = selectedIds.length;
    if (count === 0) return;

    setConfirmation({
      tone: "danger",
      icon: Trash2,
      title: `Eliminar ${count} ${count === 1 ? "categoría" : "categorías"}`,
      description: (
        <>
          Se eliminarán <strong className="font-semibold text-ink">{count} categorías</strong> seleccionadas.
          Las respuestas asociadas quedarán en categoría "General".
        </>
      ),
      confirmLabel: "Eliminar seleccionadas",
      onConfirm: async () => {
        try {
          await cannedCategoriesApi.bulkDelete(selectedIds);
          receipts.done({
            action: "eliminar-categorias-lote",
            title: "Categorías eliminadas",
            detail: `${count} ${count === 1 ? "categoría" : "categorías"}`,
          });
        } catch {
          let deleted = 0;
          for (const id of selectedIds) {
            try {
              await cannedCategoriesApi.remove(id);
              deleted++;
            } catch {}
          }
          if (deleted === count) {
            receipts.done({ action: "eliminar-categorias-lote", title: "Categorías eliminadas", detail: `${count} categorías` });
          } else {
            receipts.failed({
              action: "eliminar-categorias-lote",
              title: "No se pudieron eliminar todas las categorías",
              detail: `Se eliminaron ${deleted} de ${count}`,
            });
          }
        }
        setSelectedIds([]);
        reload();
      },
    });
  }

  const overlays = (
    <>
      {confirmation && <ConfirmDialog {...confirmation} onClose={() => setConfirmation(null)} />}

      {modal !== null && (
        <CategoriaModal
          category={modal === "nueva" ? undefined : modal}
          onClose={() => setModal(null)}
          onSaved={reload}
        />
      )}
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
              placeholder="Buscar categorías…"
              selection={{
                count: canMailSend ? selectedIds.length : 0,
                pageState,
                busy: false,
                onTogglePage: toggleAllOnPage,
                onClear: () => setSelectedIds([]),
                actions: [
                  {
                    key: "bulk-delete",
                    label: "Eliminar seleccionadas",
                    icon: <Trash2 aria-hidden className="h-3.5 w-3.5 text-brand-red" />,
                    onClick: askBulkDelete,
                  },
                ],
              }}
              trailing={
                canMailSend ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setModal("nueva")}
                    aria-label="Nueva categoría"
                    title="Nueva categoría"
                    className="!h-10 w-10 shrink-0 !px-0"
                  >
                    <Plus className="size-5" strokeWidth={2.5} />
                  </Button>
                ) : null
              }
            />
          }
          header={phoneHeader}
          summary={phoneTabs}
        >
          <PhoneCardList
            rows={rows}
            data={data}
            loading={listLoading}
            hasError={error !== null}
            pageSize={pageSize}
            skeletonLabel="Cargando categorías"
            hasCriteria={hasSearch}
            onClearCriteria={() => setSearch("")}
            empty={{
              icon: Tag,
              filteredTitle: "Ninguna categoría coincide con la búsqueda.",
              emptyTitle: "Todavía no hay categorías registradas.",
              emptyDescription: "Agrupa las plantillas por área (Logística, Cobros, Calidad…) con «Nueva categoría».",
            }}
            noun="categorías"
            nounSingular="categoría"
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            renderCard={(item) => (
              <CategoryCard
                key={item.id}
                item={item}
                canMailSend={canMailSend}
                checked={selectedIds.includes(item.id)}
                busy={busyId === item.id}
                onToggleSelect={toggleSelection}
                onEdit={setModal}
                onDelete={askDelete}
              />
            )}
          />
        </PhoneListShell>
        {overlays}
      </>
    );
  }

  return (
    <div className="flex flex-col flex-1">
      {/* Panel con barra de selección en lote */}
      <ListPanel
        selection={
          canMailSend && selectedIds.length > 0
            ? {
                count: selectedIds.length,
                pageState,
                onTogglePage: toggleAllOnPage,
                onClear: () => setSelectedIds([]),
                actions: [
                  {
                    key: "bulk-delete",
                    label: "Eliminar seleccionadas",
                    icon: <Trash2 aria-hidden className="h-3.5 w-3.5 text-brand-red" />,
                    onClick: askBulkDelete,
                  },
                ],
              }
            : undefined
        }
        toolbar={
          <div className="flex flex-wrap items-center gap-2">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Buscar categoría o descripción…"
              className="w-[280px]"
            />
            {search && <ClearFiltersButton onClick={() => setSearch("")} title="Limpiar búsqueda" />}
          </div>
        }
        footer={
          data !== null && data.total > 0 ? (
            <Pagination
              loading={listLoading}
              page={data.page}
              pageSize={data.pageSize}
              total={data.total}
              totalPages={data.totalPages}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
              noun="categorías"
            />
          ) : undefined
        }
      >
        {listLoading ? (
          error === null && <TableSkeleton rows={pageSize} columns={canMailSend ? 6 : 5} />
        ) : rows.length === 0 ? (
          <ListEmptyState
            icon={Tag}
            isFiltered={hasSearch}
            filteredTitle="Ninguna categoría coincide con la búsqueda."
            onClearFilters={() => setSearch("")}
            emptyTitle="Todavía no hay categorías registradas."
            emptyDescription="Agrupa las plantillas por área (Logística, Cobros, Calidad…) con «Nueva categoría»."
          />
        ) : (
          <div className="plf-results-in">
            <DataTable>
            <thead>
              <HeadRow>
                {canMailSend && (
                  <Th className="w-10 px-2 text-center">
                    <div className="flex items-center justify-center">
                      <SelectBox
                        checked={pageState}
                        label={
                          pageState === true
                            ? "Quitar la selección de esta página"
                            : "Seleccionar todas las categorías de esta página"
                        }
                        onToggle={toggleAllOnPage}
                      />
                    </div>
                  </Th>
                )}
                <Th className="w-44">Categoría</Th>
                <Th>Descripción</Th>
                <Th className="w-36 text-center">Plantillas</Th>
                <Th className="w-36">Actualizada</Th>
                <Th className="w-24 text-right">Acciones</Th>
              </HeadRow>
            </thead>
            <tbody>
              {rows.map((item) => {
                const checked = selectedIds.includes(item.id);
                const badge = getCategoryBadgeClasses(item.name, item.color);

                return (
                  <Row key={item.id} busy={busyId === item.id} className="hover:bg-zinc-50/70 transition-colors">
                    {/* Checkbox de selección */}
                    {canMailSend && (
                      <Td className="w-10 px-2 text-center" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center">
                          <SelectBox
                            checked={checked}
                            label={`Seleccionar ${item.name}`}
                            onToggle={() => toggleSelection(item.id)}
                          />
                        </div>
                      </Td>
                    )}

                    {/* Nombre y distintivo */}
                    <Td className="whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11.5px] font-semibold ${badge.badge}`}
                      >
                        <span className={`size-1.5 rounded-full ${badge.dot}`} />
                        <span>{item.name}</span>
                      </span>
                    </Td>

                    {/* Descripción */}
                    <Td className="text-[12.5px] text-subtle max-w-[360px] truncate" title={item.description ?? ""}>
                      {item.description || <span className="text-zinc-400 font-mono text-[11px]">—</span>}
                    </Td>

                    {/* Conteo de plantillas asociadas */}
                    <Td className="text-center whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2 py-0.5 font-heading text-[11px] font-semibold text-zinc-700">
                        <MessageSquareText className="h-3 w-3 text-zinc-400" />
                        <span>{item.responseCount} {item.responseCount === 1 ? "plantilla" : "plantillas"}</span>
                      </span>
                    </Td>

                    {/* Fecha de actualización */}
                    <Td className="whitespace-nowrap text-[12px] text-subtle">{formatDateTime(item.updatedAt)}</Td>

                    {/* Acciones */}
                    <Td onClick={(e) => e.stopPropagation()}>
                      {canMailSend && (
                        <div className="flex items-center justify-end gap-1">
                          <RowAction
                            label={`Editar ${item.name}`}
                            icon={Pencil}
                            onClick={() => setModal(item)}
                            disabled={busyId === item.id}
                          />
                          <RowAction
                            label={`Eliminar ${item.name}`}
                            icon={Trash2}
                            onClick={() => askDelete(item)}
                            disabled={busyId === item.id}
                            danger
                          />
                        </div>
                      )}
                    </Td>
                  </Row>
                );
              })}
            </tbody>
            </DataTable>
          </div>
        )}
      </ListPanel>

      {overlays}
    </div>
  );
}
