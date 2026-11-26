import { MessageSquareText, Plus, Tag, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { cannedApi, cannedCategoriesApi } from "../../api/canned";
import { ModuleHeader } from "../../components/app/ModuleHeader";
import { PhoneCardList } from "../../components/phone-list/PhoneCardList";
import { PhoneListControls } from "../../components/phone-list/PhoneListControls";
import { PhoneListShell } from "../../components/phone-list/PhoneListShell";
import { SEGMENTED_TAB_COUNT_BADGE_CLASS, SegmentedTabs } from "../../components/ui/SegmentedTabs";
import { useLoadErrorReceipt } from "../../hooks/useNoticeReceipts";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { ClearFiltersButton, FilterDropdown } from "../../components/ui/FilterDropdown";
import { ListEmptyState } from "../../components/ui/ListEmptyState";
import { ListPanel } from "../../components/ui/ListPanel";
import { Pagination } from "../../components/ui/Pagination";
import { SearchInput } from "../../components/ui/SearchInput";
import { TableSkeleton } from "../../components/ui/Skeleton";
import { useAuth } from "../../context/useAuth";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useIsMobile } from "../../hooks/useIsMobile";
import { usePagedList } from "../../hooks/usePagedList";
import { usePermissions } from "../../hooks/usePermissions";
import type { CannedResponseResponse, CategoriaResponseItem } from "../../types/api";
import { parseCanned } from "./cannedHelpers";
import { CannedPreviewDrawer } from "./CannedPreviewDrawer";
import { CannedResponseStudio } from "./CannedResponseStudio";
import { CategoriasTab } from "./CategoriasTab";
import { TemplateCard } from "./list/TemplateCard";
import { TemplateFiltersSheet } from "./list/TemplateFiltersSheet";
import { TemplateTable } from "./list/TemplateTable";
import { buildCategoryOptions, parseTemplateRows } from "./list/templateListModel";
import { useTemplateDeletion } from "./list/useTemplateDeletion";
import { useTemplateSelection } from "./list/useTemplateSelection";

/** Plantillas de correo y categorías con selección múltiple y gestión en lote. */
export function RespuestasPage() {
  const phone = useIsMobile(639);
  const { user } = useAuth();
  const { can, isAdmin, supervisorView } = usePermissions();
  const canMailSend = can("mail.send");

  const [activeTab, setActiveTab] = useState<"plantillas" | "categorias">("plantillas");

  const [categories, setCategories] = useState<CategoriaResponseItem[] | null>(null);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [pageSize, setPageSize] = useState(10);

  // Estados de modal / drawers
  const [studioState, setStudioState] = useState<
    | { mode: "nueva" }
    | { mode: "editar"; item: CannedResponseResponse }
    | { mode: "duplicar"; initialData: { title: string; body: string; categoryId?: number | null } }
    | null
  >(null);
  const [previewItem, setPreviewItem] = useState<CannedResponseResponse | null>(null);
  const [pendingNewCategory, setPendingNewCategory] = useState(false);

  const debouncedSearch = useDebouncedValue(search).trim();

  const { data, isStale, error, setPage, refresh } = usePagedList({
    fetch: cannedApi.list,
    criteria: {
      pageSize,
      search: debouncedSearch || undefined,
      categoryId: selectedCategory === "all" ? undefined : Number(selectedCategory),
      sort: "updated",
    },
    fallbackError: "No se pudieron cargar las plantillas de correo.",
  });

  function loadCategories() {
    cannedCategoriesApi
      .listAll()
      .then(setCategories)
      .catch(() => setCategories([]));
  }

  useEffect(loadCategories, []);

  useLoadErrorReceipt(error, "plantillas-list", refresh);

  function reloadAll() {
    refresh();
    loadCategories();
  }

  const listLoading = data === null || isStale;
  const items = isStale ? [] : (data?.items ?? null);

  const parsedItems = useMemo(() => parseTemplateRows(items ?? []), [items]);

  const rows = parsedItems;

  const categoryOptions = useMemo(
    () => buildCategoryOptions(categories, data?.total),
    [categories, data?.total],
  );

  // Selección múltiple para respuestas
  const { selectedIds, setSelectedIds, pageState, toggleSelection, toggleAllOnPage } = useTemplateSelection(rows);

  const { busyId, confirmation, setConfirmation, askDelete, askBulkDelete } = useTemplateDeletion({
    selectedIds,
    setSelectedIds,
    previewItem,
    setPreviewItem,
    reloadAll,
  });

  function canManage(item: CannedResponseResponse) {
    if (!canMailSend) return false;
    return !supervisorView && (isAdmin || item.createdByStaffId === user?.staffId);
  }

  function handleDuplicate(item: CannedResponseResponse) {
    const { cleanTitle } = parseCanned(item.title, item.body, item.categoryName);
    setStudioState({
      mode: "duplicar",
      initialData: {
        title: `${cleanTitle} (Copia)`,
        body: item.body,
        categoryId: item.categoryId,
      },
    });
  }

  const hasActiveFilters = Boolean(search || selectedCategory !== "all");

  const overlays = (
    <>
      {confirmation && <ConfirmDialog {...confirmation} onClose={() => setConfirmation(null)} />}

      {/* Drawer de Previsualización Rápida */}
      {previewItem && (
        <CannedPreviewDrawer
          item={previewItem}
          canManage={canManage(previewItem)}
          onClose={() => setPreviewItem(null)}
          onEdit={() => {
            const it = previewItem;
            setPreviewItem(null);
            setStudioState({ mode: "editar", item: it });
          }}
          onDuplicate={() => {
            const it = previewItem;
            setPreviewItem(null);
            handleDuplicate(it);
          }}
          onDelete={() => {
            const it = previewItem;
            setPreviewItem(null);
            askDelete(it);
          }}
        />
      )}

      {/* Estudio de Creación / Edición / Duplicado */}
      {studioState !== null && (
        <CannedResponseStudio
          item={studioState.mode === "editar" ? studioState.item : undefined}
          initialData={studioState.mode === "duplicar" ? studioState.initialData : undefined}
          onClose={() => setStudioState(null)}
          onSaved={() => {
            reloadAll();
            setStudioState(null);
          }}
        />
      )}
    </>
  );

  // Teléfono: plantillas y categorías se alternan con un control a todo el ancho bajo el título.
  const phoneTabs = (
    <SegmentedTabs
      size="md"
      fullWidth
      ariaLabel="Secciones de plantillas"
      activeKey={activeTab}
      items={[
        {
          key: "plantillas",
          label: (
            <span className="flex items-center gap-1.5">
              <MessageSquareText className="h-3.5 w-3.5" />
              <span>Plantillas</span>
              {data !== null && <span className={SEGMENTED_TAB_COUNT_BADGE_CLASS}>{data.total}</span>}
            </span>
          ),
          onClick: () => setActiveTab("plantillas"),
        },
        {
          key: "categorias",
          label: (
            <span className="flex items-center gap-1.5">
              <Tag className="h-3.5 w-3.5" />
              <span>Categorías</span>
              {categories !== null && <span className={SEGMENTED_TAB_COUNT_BADGE_CLASS}>{categories.length}</span>}
            </span>
          ),
          onClick: () => setActiveTab("categorias"),
        },
      ]}
    />
  );
  const phoneHeader = <ModuleHeader title="Plantillas de correo" />;

  if (phone) {
    return (
      <>
        {activeTab === "categorias" ? (
          <CategoriasTab
            onCategoriesChanged={reloadAll}
            pendingNew={pendingNewCategory}
            onPendingNewConsumed={() => setPendingNewCategory(false)}
            phoneHeader={phoneHeader}
            phoneTabs={phoneTabs}
          />
        ) : (
          <PhoneListShell
            controls={
              <PhoneListControls
                search={search}
                onSearch={setSearch}
                placeholder="Buscar plantillas…"
                activeFilters={selectedCategory !== "all" ? 1 : 0}
                renderFilters={(close) => (
                  <TemplateFiltersSheet
                    categoryOptions={categoryOptions}
                    selectedCategory={selectedCategory}
                    onCategoryChange={setSelectedCategory}
                    pageSize={pageSize}
                    onPageSizeChange={setPageSize}
                    total={data?.total}
                    onClose={close}
                  />
                )}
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
                      data-hotkey="create"
                      type="button"
                      size="sm"
                      onClick={() => setStudioState({ mode: "nueva" })}
                      aria-label="Nueva plantilla"
                      title="Nueva plantilla"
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
              skeletonLabel="Cargando plantillas"
              hasCriteria={hasActiveFilters}
              onClearCriteria={() => {
                setSearch("");
                setSelectedCategory("all");
              }}
              empty={{
                icon: MessageSquareText,
                filteredTitle: "Ninguna plantilla coincide con los filtros aplicados.",
                emptyTitle: "Todavía no hay plantillas de correo.",
                emptyDescription:
                  "Crea la primera con «Nueva plantilla» y úsala al redactar desde la bandeja con «Insertar plantilla».",
              }}
              noun="plantillas"
              nounSingular="plantilla"
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
              renderCard={(item) => (
                <TemplateCard
                  key={item.id}
                  item={item}
                  categories={categories}
                  canMailSend={canMailSend}
                  manageable={canManage(item)}
                  checked={selectedIds.includes(item.id)}
                  busy={busyId === item.id}
                  onToggleSelect={toggleSelection}
                  onPreview={setPreviewItem}
                  onEdit={(it) => setStudioState({ mode: "editar", item: it })}
                  onDelete={askDelete}
                />
              )}
            />
          </PhoneListShell>
        )}
        {overlays}
      </>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <ModuleHeader
        title="Plantillas de correo"
        summary={
          <span key={activeTab} className="animate-plf-header-fade">
            {activeTab === "plantillas"
              ? data
                ? `${data.total} ${data.total === 1 ? "plantilla" : "plantillas"} · se insertan desde la bandeja con «Insertar plantilla»`
                : "Cargando plantillas…"
              : categories
                ? `${categories.length} ${categories.length === 1 ? "categoría registrada" : "categorías registradas"}`
                : "Cargando categorías…"}
          </span>
        }
        sections={[
          {
            label: (
              <span className="flex items-center gap-1.5">
                <MessageSquareText className="h-3.5 w-3.5" />
                <span>Plantillas</span>
                {data !== null && (
                  <span className={SEGMENTED_TAB_COUNT_BADGE_CLASS}>{data.total}</span>
                )}
              </span>
            ),
            active: activeTab === "plantillas",
            onClick: () => setActiveTab("plantillas"),
          },
          {
            label: (
              <span className="flex items-center gap-1.5">
                <Tag className="h-3.5 w-3.5" />
                <span>Categorías</span>
                {categories !== null && (
                  <span className={SEGMENTED_TAB_COUNT_BADGE_CLASS}>{categories.length}</span>
                )}
              </span>
            ),
            active: activeTab === "categorias",
            onClick: () => setActiveTab("categorias"),
          },
        ]}
        action={
          canMailSend ? (
            <div key={activeTab} className="animate-plf-header-fade">
              {activeTab === "plantillas" ? (
                <Button data-hotkey="create" size="sm" onClick={() => setStudioState({ mode: "nueva" })}>
                  <Plus className="h-[15px] w-[15px]" />
                  Nueva plantilla
                </Button>
              ) : (
                <Button size="sm" onClick={() => setPendingNewCategory(true)}>
                  <Plus className="h-[15px] w-[15px]" />
                  Nueva categoría
                </Button>
              )}
            </div>
          ) : undefined
        }
      />

      <div className="min-h-0 flex-1 overflow-y-auto pb-8">
        <div key={activeTab} className="animate-plf-apple-tab">
          {activeTab === "categorias" ? (
            <CategoriasTab
              onCategoriesChanged={reloadAll}
              pendingNew={pendingNewCategory}
              onPendingNewConsumed={() => setPendingNewCategory(false)}
            />
          ) : (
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
              <div className="flex w-full flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <SearchInput
                    value={search}
                    onChange={setSearch}
                    placeholder="Buscar por título, texto o categoría…"
                    className="w-[280px]"
                  />

                  <FilterDropdown
                    value={selectedCategory}
                    onChange={setSelectedCategory}
                    options={categoryOptions}
                    defaultIcon={<Tag className="h-3.5 w-3.5 text-zinc-500" />}
                    aria-label="Filtrar por categoría"
                  />

                  {hasActiveFilters && (
                    <ClearFiltersButton
                      onClick={() => {
                        setSearch("");
                        setSelectedCategory("all");
                      }}
                      title="Limpiar filtros"
                    />
                  )}
                </div>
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
                  noun="plantillas"
                />
              ) : undefined
            }
          >
            {listLoading ? (
              error === null && <TableSkeleton rows={pageSize} columns={canMailSend ? 10 : 9} />
            ) : rows.length === 0 ? (
              <ListEmptyState
                icon={MessageSquareText}
                isFiltered={hasActiveFilters}
                filteredTitle="Ninguna plantilla coincide con los filtros aplicados."
                onClearFilters={() => {
                  setSearch("");
                  setSelectedCategory("all");
                }}
                emptyTitle="Todavía no hay plantillas de correo."
                emptyDescription="Crea la primera con «Nueva plantilla» y úsala al redactar desde la bandeja con «Insertar plantilla»."
              />
            ) : (
              <TemplateTable
                rows={rows}
                categories={categories}
                canMailSend={canMailSend}
                pageState={pageState}
                selectedIds={selectedIds}
                busyId={busyId}
                canManage={canManage}
                onToggleAll={toggleAllOnPage}
                onToggle={toggleSelection}
                onPreview={setPreviewItem}
                onEdit={(item) => setStudioState({ mode: "editar", item })}
                onDelete={askDelete}
              />
            )}
            </ListPanel>
          )}
        </div>
      </div>

      {overlays}
    </div>
  );
}