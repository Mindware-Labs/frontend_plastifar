import { useNavigate } from "react-router-dom";
import { useEnterpriseListReturnRestore } from "../../../hooks/useEnterpriseListReturnRestore";
import { captureListScrollY, navigateToTicketFullView } from "../../../lib/enterpriseListReturn";
import { taskHref } from "../../../lib/taskLinks";
import type { TaskFilters, TasksTab } from "./taskListModel";
import type { TaskDirectory } from "./useTaskDirectory";

interface TaskTarget {
  id: number;
  number: string;
  title: string;
  ticketId: number | null;
  ticketNumber: string | null;
}

/** Abre una tarea; si va a su ticket, deja el aviso «Volver a Tareas» y al volver recupera el listado. */
export function useTaskTicketReturn(directory: TaskDirectory, tab: TasksTab, setTab: (tab: TasksTab) => void) {
  const navigate = useNavigate();

  useEnterpriseListReturnRestore({
    applyListState: (state) => {
      const saved = state as unknown as TaskFilters & { tab: TasksTab };
      setTab(saved.tab);
      directory.setSearch(saved.search);
      directory.setDepartmentId(saved.departmentId);
      directory.setPriority(saved.priority);
      directory.setStatus(saved.status);
      directory.selectChip(saved.chip);
      directory.setPageSize(saved.pageSize);
      directory.changeSort(`${saved.sort.key}:${saved.sort.dir}`);
    },
    setPage: directory.setPage,
    openSummary: () => {},
    listReady: !directory.listLoading,
  });

  return (task: TaskTarget) => {
    const href = taskHref(task);
    // Sin ticket real se abre su ficha, que ya tiene su propio botón de volver.
    if (task.ticketId === null || !task.ticketNumber) {
      navigate(href);
      return;
    }
    navigateToTicketFullView(navigate, href, task.ticketId, {
      listPath: "/tareas",
      listState: { ...directory.filters, tab, page: directory.data?.page ?? 1 },
      scrollY: captureListScrollY(),
      bannerTitle: "Tareas",
      bannerDetail: `${task.number} · ${task.title}`,
    });
  };
}
