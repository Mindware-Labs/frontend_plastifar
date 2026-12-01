import { Eye, EyeOff, Layers, ListTodo, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { taskTemplatesApi, type TaskTemplateQuery } from "../../../api/tasks";
import { PhoneCardList } from "../../../components/phone-list/PhoneCardList";
import { Button } from "../../../components/ui/Button";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog";
import { ErrorRetry } from "../../../components/ui/ErrorRetry";
import { ClearFiltersButton, FilterDropdown } from "../../../components/ui/FilterDropdown";
import { ListEmptyState } from "../../../components/ui/ListEmptyState";
import { ListPanel } from "../../../components/ui/ListPanel";
import { Pagination } from "../../../components/ui/Pagination";
import { SearchInput } from "../../../components/ui/SearchInput";
import { TableSkeleton } from "../../../components/ui/Skeleton";
import { useDebouncedValue } from "../../../hooks/useDebouncedValue";
import { useIsMobile } from "../../../hooks/useIsMobile";
import { usePagedList } from "../../../hooks/usePagedList";
import { usePermissions } from "../../../hooks/usePermissions";
import type { TaskTemplate, TaskTemplatePage } from "../../../types/tasks";
import { TaskTemplateDrawer } from "./TaskTemplateDrawer";
import { TaskTemplateModal } from "./TaskTemplateModal";
import { TaskTemplateTable } from "./TaskTemplateTable";
import { TEMPLATE_NO_SLA, TemplateStatusBadge } from "./templateCells";

const STATUS_OPTIONS = [
  { value: "todas", label: "Todos los estados", icon: <Layers className="h-3.5 w-3.5 text-zinc-500" /> },
  { value: "activas", label: "Disponibles", icon: <Eye className="h-3.5 w-3.5 text-emerald-600" /> },
  { value: "inactivas", label: "Ocultas", icon: <EyeOff className="h-3.5 w-3.5 text-zinc-400" /> },
];

/** Catálogo paginado de plantillas de tareas; solo con permiso se crean, editan o borran. */
export function TaskTemplatesPanel() {
  const { can, isAdmin } = usePermissions();
  const canManage = isAdmin || can("tasks.templates");
  const phone = useIsMobile(639);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("todas");
  const [pageSize, setPageSize] = useState(10);
  const debouncedSearch = useDebouncedValue(search).trim();
  const [viewing, setViewing] = useState<TaskTemplate | null>(null);
  const [editing, setEditing] = useState<TaskTemplate | "new" | null>(null);
  const [deleting, setDeleting] = useState<TaskTemplate | null>(null);

  const { data, isStale, error, setPage, refresh } = usePagedList<TaskTemplateQuery, TaskTemplatePage>({
    queryKey: ["task-templates"],
    fetch: taskTemplatesApi.listPaged,
    criteria: { pageSize, search: debouncedSearch || undefined, status: status === "todas" ? undefined : status },
    fallbackError: "No se pudieron cargar las plantillas",
  });

  const loading = data === null || isStale;
  const rows = isStale ? [] : (data?.items ?? []);
  const filtered = debouncedSearch !== "" || status !== "todas";
  const clearFilters = () => {
    setSearch("");
    setStatus("todas");
  };
  const empty = {
    icon: ListTodo,
    filteredTitle: "Ninguna plantilla coincide con este filtro o búsqueda.",
    emptyTitle: "Todavía no hay plantillas.",
    emptyDescription: canManage
      ? "Créalas con «Nueva plantilla» y reutilízalas al crear tareas."
      : "Cuando alguien las cree, podrás usarlas al crear tareas.",
  };

  const criteria = (
    <>
      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Título, instrucciones o departamento…"
        className="w-full sm:w-[300px]"
      />
      {canManage && (
        <FilterDropdown
          triggerLabel={status === "todas" ? "Estado" : undefined}
          title="Seleccionar estado"
          aria-label="Filtrar por estado"
          value={status}
          onChange={setStatus}
          options={STATUS_OPTIONS}
        />
      )}
      {filtered && <ClearFiltersButton onClick={clearFilters} />}
    </>
  );

  const create = canManage && (
    <Button size="sm" onClick={() => setEditing("new")}>
      <Plus className="h-[15px] w-[15px]" />
      Nueva plantilla
    </Button>
  );

  return (
    <>
      {error && (
        <ErrorRetry className="mb-3" onRetry={refresh}>
          {error}
        </ErrorRetry>
      )}

      {phone ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {criteria}
            {create}
          </div>
          <PhoneCardList
            rows={rows}
            data={data}
            loading={loading}
            hasError={error !== null}
            pageSize={pageSize}
            skeletonLabel="Cargando plantillas"
            hasCriteria={filtered}
            onClearCriteria={clearFilters}
            empty={empty}
            noun="plantillas"
            nounSingular="plantilla"
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            renderCard={(template) => (
              <button
                key={template.id}
                type="button"
                onClick={() => setViewing(template)}
                className="w-full cursor-pointer rounded-card border border-line bg-white p-3.5 text-left shadow-card"
              >
                <span className="flex items-start justify-between gap-2">
                  <span className="break-words text-[14px] font-bold text-ink">{template.title}</span>
                  <TemplateStatusBadge active={template.isActive} />
                </span>
                <span className="mt-1 block break-words text-[12.5px] text-subtle">
                  {template.slaPolicyName ?? TEMPLATE_NO_SLA}
                </span>
              </button>
            )}
          />
        </div>
      ) : (
        <ListPanel
          toolbar={criteria}
          action={create || undefined}
          footer={
            data !== null && (
              <Pagination
                loading={loading}
                page={data.page}
                pageSize={data.pageSize}
                total={data.total}
                totalPages={data.totalPages}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                noun="plantillas"
                nounSingular="plantilla"
              />
            )
          }
        >
          {loading ? (
            error === null && <TableSkeleton rows={pageSize} columns={canManage ? 7 : 6} />
          ) : rows.length === 0 ? (
            <ListEmptyState {...empty} isFiltered={filtered} onClearFilters={clearFilters} />
          ) : (
            <TaskTemplateTable
              rows={rows}
              canManage={canManage}
              onOpen={setViewing}
              onEdit={setEditing}
              onDelete={setDeleting}
            />
          )}
        </ListPanel>
      )}

      {viewing && (
        <TaskTemplateDrawer
          template={viewing}
          canManage={canManage}
          onClose={() => setViewing(null)}
          onEdit={() => setEditing(viewing)}
          onDelete={() => setDeleting(viewing)}
        />
      )}

      {editing && (
        <TaskTemplateModal
          template={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={refresh}
        />
      )}

      {deleting && (
        <ConfirmDialog
          tone="danger"
          icon={Trash2}
          title="Eliminar plantilla"
          description={
            <>
              Se eliminará la plantilla <strong className="font-semibold text-ink">{deleting.title}</strong>. Las tareas ya
              creadas con ella no cambian.
            </>
          }
          confirmLabel="Eliminar"
          cancelLabel="Cancelar"
          onConfirm={async () => {
            await taskTemplatesApi.remove(deleting.id);
            refresh();
          }}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
