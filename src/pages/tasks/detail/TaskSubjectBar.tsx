import { MODULE_HEADER_TITLE_GUTTER_CLASS } from "../../../components/app/ModuleHeader";
import { formatDateTime } from "../../../lib/format";
import type { TaskDetail } from "../../../types/tasks";

/** Asunto de la tarea alineado con el código TAR-… de la cabecera, y quién la creó y cuándo. */
export function TaskSubjectBar({ task }: { task: TaskDetail }) {
  return (
    <div className="pt-2 pr-3 lg:pr-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className={`min-w-0 max-w-full lg:max-w-2xl ${MODULE_HEADER_TITLE_GUTTER_CLASS}`}>
          <h1
            className="font-heading text-[18px] sm:text-[20px] font-bold leading-snug tracking-[-0.02em] text-ink truncate"
            title={task.title}
          >
            {task.title}
          </h1>
        </div>

        <p className="flex shrink-0 flex-wrap items-center gap-x-1.5 text-[12px] text-zinc-500">
          <span>Creada el {formatDateTime(task.createdAt)} por</span>
          <span className="font-medium text-zinc-800">{task.createdByName}</span>
          <span aria-hidden className="text-zinc-300">
            ·
          </span>
          <span className="font-heading text-[9.5px] font-bold uppercase tracking-[0.08em] text-zinc-400">
            {task.origin === "Correo" ? "Correo" : "Manual"}
          </span>
        </p>
      </div>
    </div>
  );
}
