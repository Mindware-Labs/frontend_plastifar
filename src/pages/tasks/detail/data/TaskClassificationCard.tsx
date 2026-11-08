import { ArrowUpRight, Pencil, Tag } from "lucide-react";
import { Link } from "react-router-dom";
import { CopyButton } from "../../../../components/ui/CopyButton";
import { formatDateTime } from "../../../../lib/format";
import type { TaskDetail } from "../../../../types/tasks";
import { PriorityCell } from "../../../tickets/ticketCells";
import { TaskStatusCell } from "../../taskCells";
import { TaskCard, TaskInfoRow } from "./taskDataParts";

/** Título, código, departamento, prioridad, estado y origen de la tarea. */
export function TaskClassificationCard({ task, onEdit }: { task: TaskDetail; onEdit: () => void }) {
  return (
    <TaskCard
      icon={Tag}
      title="Clasificación y Detalles"
      aside={
        task.canEdit && (
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex h-6 cursor-pointer items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 text-[11px] font-medium text-zinc-600 shadow-2xs outline-none transition-colors hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-900 active:scale-95"
          >
            <Pencil className="size-3 text-zinc-400" />
            <span>Editar tarea</span>
          </button>
        )
      }
    >
      <div className="px-4 py-1 divide-y divide-zinc-100 text-[12.5px]">
        <TaskInfoRow label="Título">
          <div className="flex items-center gap-1.5 max-w-[70%]">
            <span className="font-semibold text-zinc-900 text-right truncate" title={task.title}>
              {task.title}
            </span>
            <CopyButton text={task.title} label="Copiar título" toneClassName="text-zinc-400" className="cursor-pointer" />
          </div>
        </TaskInfoRow>

        <TaskInfoRow label="Código / Número">
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-zinc-800 tabular-nums font-semibold">{task.number}</span>
            <CopyButton text={task.number} label="Copiar código" toneClassName="text-zinc-400" className="cursor-pointer" />
          </div>
        </TaskInfoRow>

        <TaskInfoRow label="Departamento">
          <span className="text-zinc-800 font-medium text-right truncate max-w-[65%]">{task.departmentName}</span>
        </TaskInfoRow>

        <TaskInfoRow label="Prioridad">
          <PriorityCell priority={task.priority} />
        </TaskInfoRow>

        <TaskInfoRow label="Estado">
          <TaskStatusCell status={task.status} />
        </TaskInfoRow>

        <TaskInfoRow label="Canal de origen">
          <span className="capitalize text-zinc-800 font-medium bg-zinc-100 border border-zinc-200/80 px-2 py-0.5 rounded text-[11.5px]">
            {task.origin}
          </span>
        </TaskInfoRow>

        {task.emailId != null && (
          <TaskInfoRow label="Correo de origen">
            <Link
              to={`/bandeja?correo=${task.emailId}`}
              className="inline-flex items-center gap-1 text-brand-red font-medium hover:underline truncate max-w-[65%]"
              title={task.emailSubject ?? "Ver correo original"}
            >
              <span className="truncate">{task.emailSubject ?? "Ver correo original"}</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
            </Link>
          </TaskInfoRow>
        )}

        <TaskInfoRow label="Creado por">
          <span className="text-zinc-800 font-medium">
            {task.createdByName}
            <span className="text-zinc-400 font-normal ml-1.5">({formatDateTime(task.createdAt)})</span>
          </span>
        </TaskInfoRow>
      </div>
    </TaskCard>
  );
}
