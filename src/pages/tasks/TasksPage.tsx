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
import { usePermissions } from "../../hooks/usePermissions";
import { useTablePageSelection } from "../../hooks/useTablePageSelection";
import { BulkTaskModal } from "./BulkTaskModal";
import { TaskListToolbar } from "./list/TaskListToolbar";
import { TASK_CHIPS } from "./list/taskListModel";
import { TaskTable } from "./list/TaskTable";
import { useTaskBulkActions } from "./list/useTaskBulkActions";
import { useTaskDirectory } from "./list/useTaskDirectory";
import { TaskFormModal } from "./TaskFormModal";

/** Listado de tareas con filtros, orden, acciones en lote y alta. */
export function TasksPage() {
  const navigate = useNavigate();
  const receipts = useReceipts();
  const { can } = usePermissions();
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

  return (
    <>
      <ModuleHeader
        title="Tareas"
        summary={
          <StatusTagSummary
            tags={tags}
            active={directory.filters.chip}
            onSelect={directory.selectChip}
            loadingLabel="Cargando las tareas…"
            loadingTextClass="text-zinc-400"
            layoutClass="gap-x-2 gap-y-1"
          />
        }
        action={
          canWrite ? (
            <Button size="sm" onClick={() => setCreating(true)}>
              <Plus className="h-[15px] w-[15px]" />
              Nueva tarea
            </Button>
          ) : undefined
        }
      />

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
}
