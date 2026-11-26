import { ListTodo, Plus } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ModuleHeader } from "../../components/app/ModuleHeader";
import { StatusTagSummary } from "../../components/app/StatusTagSummary";
import { Button } from "../../components/ui/Button";
import { ListEmptyState } from "../../components/ui/ListEmptyState";
import { ErrorRetry } from "../../components/ui/ErrorRetry";
import { ListPanel } from "../../components/ui/ListPanel";
import { Pagination } from "../../components/ui/Pagination";
import { TableSkeleton } from "../../components/ui/Skeleton";
import { useReceipts } from "../../context/useReceipts";
import { useIsMobile } from "../../hooks/useIsMobile";
import { usePermissions } from "../../hooks/usePermissions";
import { useTablePageSelection } from "../../hooks/useTablePageSelection";
import { BulkTaskModal } from "./BulkTaskModal";
import { TaskCardList } from "./list/TaskCardList";
import { TaskListToolbar } from "./list/TaskListToolbar";
import { TaskPhoneControls } from "./list/TaskPhoneControls";
import { TASK_CHIPS } from "./list/taskListModel";
import { TaskTable } from "./list/TaskTable";
import { useTaskBulkActions } from "./list/useTaskBulkActions";
import { useTaskDirectory } from "./list/useTaskDirectory";
import { TaskFormModal } from "./TaskFormModal";

/** Listado de tareas con filtros, orden, acciones en lote y alta; en teléfono, tarjetas bajo una fila de búsqueda. */
export function TasksPage() {
  const navigate = useNavigate();
  const receipts = useReceipts();
  const { can } = usePermissions();
  const phone = useIsMobile(639);
  const canWrite = can("tasks.create") || can("tasks.edit");
  const canClose = can("tasks.close");
  const [creating, setCreating] = useState(false);

  const directory = useTaskDirectory();
  const { rows, data, error, listLoading, counts } = directory;
  const { selectedIds, pageState, togglePage, toggleSelect, clearSelection } = useTablePageSelection(directory.pageIds);
  const bulk = useTaskBulkActions(canWrite, canClose);

  const tags = counts
    ? TASK_CHIPS.map((c) => {
        const count = counts[c.countKey];
        return {
          key: c.key,
          label: count === 1 ? c.singular : c.plural,
          count,
          tone: c.tone,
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
      loadingLabel="Cargando las tareas…"
      loadingTextClass="text-zinc-400"
      layoutClass="gap-x-2 gap-y-1"
      touch={phone}
    />
  );

  const header = (
    <ModuleHeader
      title="Tareas"
      summary={phone ? undefined : summary}
      action={
        canWrite && !phone ? (
          <Button data-hotkey="create" size="sm" onClick={() => setCreating(true)}>
            <Plus className="h-[15px] w-[15px]" />
            Nueva tarea
          </Button>
        ) : undefined
      }
    />
  );

  const notices = (
    <>
      {directory.referenceError !== null && (
        <ErrorRetry className="mb-3" onRetry={directory.retryDepartments}>
          {directory.referenceError}
        </ErrorRetry>
      )}
      {error && (
        <ErrorRetry className="mb-3" onRetry={directory.refresh}>
          {error}
        </ErrorRetry>
      )}
    </>
  );

  const dialogs = (
    <>
      {bulk.bulkModal && (
        <BulkTaskModal
          mode={bulk.bulkModal}
          taskIds={Array.from(selectedIds)}
          onClose={bulk.closeBulkModal}
          onSuccess={() => {
            bulk.closeBulkModal();
            clearSelection();
            directory.refresh();
          }}
        />
      )}

      {creating && (
        <TaskFormModal
          onClose={() => setCreating(false)}
          onSaved={(saved) => {
            setCreating(false);
            receipts.done({
              action: "crear-tarea",
              title: "Tarea creada",
              detail: `${saved.number} · ${saved.title}`,
            });
            navigate(`/tareas/${saved.id}`);
          }}
        />
      )}
    </>
  );

  if (phone) {
    return (
      <div className="flex h-full flex-col">
        {/* Teléfono: arriba del todo la hamburguesa, la búsqueda y los filtros; el resto se desplaza debajo. */}
        <div className="shrink-0 py-2.5">
          <TaskPhoneControls
            directory={directory}
            selection={{
              count: selectedIds.size,
              pageState,
              busy: Boolean(bulk.bulkModal),
              onTogglePage: togglePage,
              onClear: clearSelection,
              actions: bulk.actions,
            }}
            showCreate={canWrite}
            onCreate={() => setCreating(true)}
          />
        </div>
        <div className="-mx-3 min-h-0 flex-1 overflow-y-auto px-3 pb-8">
          {header}
          <div className="mb-3">{summary}</div>
          {notices}
          <TaskCardList
            rows={rows}
            data={data}
            loading={listLoading}
            hasError={error !== null}
            pageSize={directory.filters.pageSize}
            hasCriteria={!directory.unfiltered}
            onClearCriteria={directory.clearFilters}
            departmentPathById={directory.departmentPathById}
            selectedIds={selectedIds}
            onToggleSelect={toggleSelect}
            onOpen={(id) => navigate(`/tareas/${id}`)}
            onPageChange={directory.setPage}
            onPageSizeChange={directory.setPageSize}
          />
        </div>
        {dialogs}
      </div>
    );
  }

  return (
    <>
      {header}
      {notices}

      <ListPanel
        selection={
          selectedIds.size > 0
            ? {
                count: selectedIds.size,
                pageState,
                busy: Boolean(bulk.bulkModal),
                onTogglePage: togglePage,
                onClear: clearSelection,
                actions: bulk.actions,
              }
            : undefined
        }
        toolbar={<TaskListToolbar directory={directory} />}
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
              noun="tareas"
            />
          )
        }
      >
        {listLoading ? (
          error === null && <TableSkeleton rows={directory.filters.pageSize} columns={9} />
        ) : rows.length === 0 ? (
          <ListEmptyState
            icon={ListTodo}
            isFiltered={!directory.unfiltered}
            filteredTitle="Ninguna tarea coincide con este filtro o búsqueda."
            onClearFilters={directory.clearFilters}
            emptyTitle="Todavía no hay tareas."
            emptyDescription="Créalas con «Nueva tarea» o desde el detalle de un ticket."
          />
        ) : (
          <TaskTable
            rows={rows}
            sortOf={directory.sortOf}
            departmentPathById={directory.departmentPathById}
            pageState={pageState}
            onTogglePage={togglePage}
            selectedIds={selectedIds}
            onToggleSelect={toggleSelect}
            onOpen={(id) => navigate(`/tareas/${id}`)}
          />
        )}
      </ListPanel>

      {dialogs}
    </>
  );
}
