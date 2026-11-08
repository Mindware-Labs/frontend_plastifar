import { ArrowRight, Building2 } from "lucide-react";
import { Link } from "react-router-dom";
import type { TaskDetail } from "../../../../types/tasks";
import { TaskCard, TaskInfoRow } from "./taskDataParts";

/** Cliente vinculado (con acceso a su ficha) y contacto de la tarea. */
export function TaskClientCard({ task }: { task: TaskDetail }) {
  return (
    <TaskCard icon={Building2} title="Cliente y Contacto">
      <div className="p-4 space-y-3">
        {task.clientName ? (
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 font-heading text-[11px] font-bold tracking-[0.04em] text-zinc-700">
                {task.clientName.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <span
                  className="block truncate text-[13.5px] font-bold text-zinc-900 leading-tight"
                  title={task.clientName}
                >
                  {task.clientName}
                </span>
                {task.clientId && (
                  <Link
                    to={`/clientes/${task.clientId}`}
                    className="inline-flex items-center gap-1 text-[11.5px] text-brand-red font-medium hover:underline mt-0.5"
                  >
                    <span>Ver ficha de cliente</span>
                    <ArrowRight className="size-3" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="py-2 text-[12.5px] text-zinc-400 italic">Sin cliente vinculado</div>
        )}

        <div className="pt-2 border-t border-zinc-100 divide-y divide-zinc-100 text-[12.5px]">
          <TaskInfoRow label="Contacto">
            <span
              className="font-semibold text-zinc-800 text-right truncate max-w-[65%]"
              title={task.contactName ?? undefined}
            >
              {task.contactName ?? <span className="text-zinc-400 font-normal">Sin contacto</span>}
            </span>
          </TaskInfoRow>
        </div>
      </div>
    </TaskCard>
  );
}
