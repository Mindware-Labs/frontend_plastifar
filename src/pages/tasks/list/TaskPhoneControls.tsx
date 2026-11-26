import { Plus } from "lucide-react";
import { PhoneListControls } from "../../../components/phone-list/PhoneListControls";
import { Button } from "../../../components/ui/Button";
import type { TableSelectionAction } from "../../../components/ui/TableSelectionBar";
import { TaskFiltersSheet } from "./TaskFiltersSheet";
import type { TaskDirectory } from "./useTaskDirectory";

interface TaskPhoneControlsProps {
  directory: TaskDirectory;
  selection: {
    count: number;
    pageState: boolean | "mixed";
    busy: boolean;
    onTogglePage: () => void;
    onClear: () => void;
    actions: TableSelectionAction[];
  };
  /** El alta de tarea va en esta fila, porque la cabecera se desplaza con la lista. */
  showCreate: boolean;
  onCreate: () => void;
}

/** Fila superior en teléfono: hamburguesa, búsqueda, filtros y alta; con tareas marcadas la sustituye la barra de acciones. */
export function TaskPhoneControls({ directory, selection, showCreate, onCreate }: TaskPhoneControlsProps) {
  return (
    <PhoneListControls
      search={directory.filters.search}
      onSearch={directory.setSearch}
      placeholder="Buscar tareas…"
      activeFilters={directory.sheetActiveCount}
      renderFilters={(close) => <TaskFiltersSheet directory={directory} onClose={close} />}
      selection={selection}
      trailing={
        showCreate ? (
          <Button
            data-hotkey="create"
            type="button"
            size="sm"
            onClick={onCreate}
            aria-label="Nueva tarea"
            title="Nueva tarea"
            className="!h-10 w-10 shrink-0 !px-0"
          >
            <Plus className="size-5" strokeWidth={2.5} />
          </Button>
        ) : null
      }
    />
  );
}
