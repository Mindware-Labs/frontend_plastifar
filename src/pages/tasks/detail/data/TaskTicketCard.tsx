import { ArrowUpRight, Ticket } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { ApiError } from "../../../../api/client";
import { tasksApi } from "../../../../api/tasks";
import { TicketPicker, type PickedTicket } from "../../../../components/app/TicketPicker";
import { TaskSlaBadge } from "../../../../components/app/TaskSlaBadge";
import { Button } from "../../../../components/ui/Button";
import { FormErrorNotice } from "../../../../components/ui/FormErrorNotice";
import type { TaskDetail } from "../../../../types/tasks";
import { TaskCard, TaskInfoRow } from "./taskDataParts";

/** Ticket de la tarea: enlace, vinculación posterior y cambio; con el estado de su plazo. */
export function TaskTicketCard({ task, onLinked }: { task: TaskDetail; onLinked: (task: TaskDetail) => void }) {
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function link(ticketId: number | null) {
    setBusy(true);
    setError(null);
    try {
      onLinked(await tasksApi.linkTicket(task.id, ticketId));
      setPicking(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo cambiar el ticket de la tarea");
    } finally {
      setBusy(false);
    }
  }

  const choose = (ticket: PickedTicket | null) => {
    if (ticket && !busy) void link(ticket.id);
  };

  return (
    <TaskCard icon={Ticket} title="Ticket y SLA">
      <div className="divide-y divide-zinc-100 px-4 py-1 text-[12.5px]">
        <TaskInfoRow label="Ticket">
          {task.hasLinkedTicket && task.ticketId != null ? (
            <Link
              to={`/tickets/${task.ticketId}?tab=tareas`}
              className="inline-flex items-center gap-1 font-medium tabular-nums text-brand-red hover:underline"
            >
              {task.ticketNumber}
              <ArrowUpRight className="size-3.5" />
            </Link>
          ) : (
            <span className="text-zinc-400">Sin ticket</span>
          )}
        </TaskInfoRow>
        {task.slaPolicyName && (
          <TaskInfoRow label="Política SLA">
            <span className="text-right font-medium text-zinc-800">{task.slaPolicyName}</span>
          </TaskInfoRow>
        )}
        {task.status !== "Cancelada" && (
          <TaskInfoRow label="Estado del plazo">
            <TaskSlaBadge {...task} />
          </TaskInfoRow>
        )}
      </div>

      {task.canLinkTicket && (
        <div className="space-y-2 border-t border-zinc-100 px-4 py-3">
          {error && <FormErrorNotice message={error} />}
          {picking ? (
            <>
              <TicketPicker value={null} onChange={choose} />
              <Button type="button" variant="secondary" size="sm" onClick={() => setPicking(false)} disabled={busy}>
                Cancelar
              </Button>
            </>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={() => setPicking(true)} disabled={busy}>
                {task.hasLinkedTicket ? "Cambiar ticket" : "Asignar a un ticket"}
              </Button>
              {task.hasLinkedTicket && (
                <Button type="button" variant="secondary" size="sm" onClick={() => void link(null)} disabled={busy}>
                  Quitar ticket
                </Button>
              )}
            </div>
          )}
        </div>
      )}
    </TaskCard>
  );
}
