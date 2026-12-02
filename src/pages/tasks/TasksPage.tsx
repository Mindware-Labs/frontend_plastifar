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
import { taskViewTags, type TasksTab } from "./list/taskListModel";
import { TaskTable } from "./list/TaskTable";
import { useTaskBulkActions } from "./list/useTaskBulkActions";
import { useTaskDirectory } from "./list/useTaskDirectory";
import { useTaskTicketReturn } from "./list/useTaskTicketReturn";
import { NewTaskDialog } from "./create/NewTaskDialog";
import { TaskTemplatesPanel } from "./templates/TaskTemplatesPanel";
import { tasksApi } from "../../api/tasks";

/** Listado de tareas con filtros, orden, acciones en lote y alta; en teléfono, tarjetas bajo una fila de búsqueda. */
export function TasksPage() {
  const navigate = useNavigate();
  const receipts = useReceipts();
  const { can } = usePermissions();
  const phone = useIsMobile(639);
  const canWrite = can("tasks.create") || can("tasks.edit");
  const canClose = can("tasks.close");
  const [creating, setCreating] = useState(false);

  const [tab, setTab] = useState<TasksTab>("activas");
  const directory = useTaskDirectory(tab === "plantillas" ? "activas" : tab);
  const { rows, data, error, listLoading } = directory;
  const { selectedIds, pageState, togglePage, toggleSelect, clearSelection } = useTablePageSelection(directory.pageIds);
  const bulk = useTaskBulkActions(canWrite, canClose);

  const changeTab = (next: TasksTab) => {
    setTab(next);
    clearSelection();
    directory.setStatus("todos");
    directory.selectChip("todas");
  };

  // Las vistas lucen como etiquetas de cabecera; en teléfono bajan, altas para el dedo.
  const tabs = (
    <StatusTagSummary
      tags={taskViewTags(directory.counts)}
      active={tab}
      onSelect={changeTab}
      loadingLabel="Cargando las tareas…"
      layoutClass="gap-x-2 gap-y-1"
      touch={phone}
    />
  );

  const phoneTabs = phone && <div className="mb-3">{tabs}</div>;

  const header = (
    <ModuleHeader
      title="Tareas"
      summary={phone ? undefined : tabs}
      action={
        canWrite && !phone && tab !== "plantillas" ? (
          <Button size="sm" onClick={() => setCreating(true)}>
            <Plus className="h-[15px] w-[15px]" />
            Nueva tarea
          </Button>
        ) : undefined
      }
    />
  );

  const goToTask = useTaskTicketReturn(directory, tab, setTab);

  const openTask = (id: number) => {
    const task = rows.find((row) => row.id === id);
    if (task) goToTask(task);
    else navigate(`/tareas/${id}`);
  };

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
        <NewTaskDialog
          onClose={() => setCreating(false)}
          onCreate={async (form) => {
            const saved = await tasksApi.create(form);
            receipts.done({ action: "crear-tarea", title: "Tarea creada", detail: `${saved.number} · ${saved.title}` });
            // El detalle solo trae número de ticket cuando está realmente vinculada.
            goToTask(saved);
          }}
        />
      )}
    </>
  );

  if (tab === "plantillas") {
    return (
      <div className="flex h-full min-h-0 flex-col">
        {header}
        {phoneTabs}
        <div className="min-h-0 flex-1 overflow-y-auto pb-8">
          <TaskTemplatesPanel />
        </div>
      </div>
    );
  }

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
          {phoneTabs}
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
            onOpen={openTask}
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

      <div className="min-h-0 flex-1 overflow-y-auto pb-8">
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
              onOpen={openTask}
            />
          )}
        </ListPanel>
      </div>

      {dialogs}
    </>
  );
}
