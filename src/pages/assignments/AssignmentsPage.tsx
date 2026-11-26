import { useQuery } from "@tanstack/react-query";
import { ChevronRight, ListTodo, Ticket as TicketIcon, UserCheck } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { assignmentsApi } from "../../api/assignments";
import { ModuleHeader } from "../../components/app/ModuleHeader";
import { Badge } from "../../components/ui/Badge";
import { ErrorRetry } from "../../components/ui/ErrorRetry";
import { ListEmptyState } from "../../components/ui/ListEmptyState";
import { SegmentedFilter } from "../../components/ui/SegmentedFilter";
import { TableSkeleton } from "../../components/ui/Skeleton";
import { formatInstant } from "../../lib/dates";
import type { AssignedTicketItem, AssignedTicketTaskItem } from "../../types/assignments";

type View = "pending" | "done";

/** Pendiente: fecha límite, en rojo si ya pasó. Terminada: cuándo se cerró o completó. */
function DueLabel({ value, done, now }: { value: string | null; done: boolean; now: number }) {
  if (done) return value ? <span className="text-zinc-500">Terminada {formatInstant(value)}</span> : null;
  if (!value) return <span className="text-zinc-400">Sin fecha límite</span>;
  const overdue = new Date(value).getTime() < now;
  return (
    <span className={overdue ? "font-semibold text-brand-red" : "text-zinc-500"}>
      {overdue ? "Venció " : "Vence "}
      {formatInstant(value)}
    </span>
  );
}

function Section({ icon: Icon, title, count, children }: { icon: typeof TicketIcon; title: string; count: number; children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
      <header className="flex items-center gap-2 border-b border-zinc-100 px-4 py-2.5">
        <Icon className="size-4 text-zinc-400" aria-hidden />
        <h2 className="font-heading text-[13px] font-semibold text-zinc-800">{title}</h2>
        <span className="font-heading text-[12px] font-semibold text-zinc-400">{count}</span>
      </header>
      {children}
    </section>
  );
}

function Row({ to, children }: { to: string; children: ReactNode }) {
  return (
    <li>
      <Link
        to={to}
        className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-zinc-50 focus-visible:bg-zinc-50 focus-visible:outline-none"
      >
        <div className="min-w-0 flex-1">{children}</div>
        <ChevronRight className="size-4 shrink-0 text-zinc-300 transition-colors group-hover:text-zinc-500" aria-hidden />
      </Link>
    </li>
  );
}

function TicketRow({ ticket, done, now }: { ticket: AssignedTicketItem; done: boolean; now: number }) {
  return (
    <Row to={`/tickets/${ticket.id}`}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="font-heading text-[12px] font-semibold text-zinc-500">{ticket.number}</span>
        <span className="min-w-0 truncate text-[13.5px] font-medium text-zinc-900">{ticket.subject}</span>
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px]">
        <Badge tone="neutral">{ticket.departmentName}</Badge>
        <Badge tone={ticket.priority === "Emergencia" || ticket.priority === "Alta" ? "red" : "white"}>{ticket.priority}</Badge>
        <span className="text-zinc-500">{ticket.status}</span>
        <span className="text-zinc-500">{ticket.clientName}</span>
        <DueLabel value={done ? ticket.closedAt : ticket.resolutionDueAt} done={done} now={now} />
      </div>
    </Row>
  );
}

function TaskRow({ task, done, now }: { task: AssignedTicketTaskItem; done: boolean; now: number }) {
  return (
    <Row to={`/tickets/${task.ticketId}?tab=tareas`}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="min-w-0 truncate text-[13.5px] font-medium text-zinc-900">{task.title}</span>
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px]">
        <Badge tone="neutral">{task.departmentName}</Badge>
        <span className="min-w-0 truncate text-zinc-500">
          <span className="font-heading font-semibold">{task.ticketNumber}</span> · {task.ticketSubject}
        </span>
        <span className="text-zinc-500">{task.status}</span>
        {task.createdByName && <span className="text-zinc-500">Asignada por {task.createdByName}</span>}
        <DueLabel value={done ? task.completedAt : task.dueDate} done={done} now={now} />
      </div>
    </Row>
  );
}

/**
 * Lo que tengo a mi cargo en tickets de cualquier departamento: tickets donde soy responsable y tareas de ticket.
 * Los tickets siguen organizados por departamento en Tickets; aquí solo se juntan los asignados a mí.
 */
export function AssignmentsPage() {
  const [view, setView] = useState<View>("pending");
  const done = view === "done";
  const query = useQuery({
    queryKey: ["assignments", "mine", view],
    queryFn: () => assignmentsApi.mine(done),
    refetchInterval: 60_000,
  });
  const data = query.data;
  // «Vencido» se mide contra la última carga, que se repite cada minuto.
  const now = query.dataUpdatedAt;

  return (
    <>
      <ModuleHeader
        title="Asignaciones"
        summary={
          <span className="text-[12.5px] text-zinc-500 max-sm:hidden">Tickets y tareas a tu cargo, de cualquier departamento</span>
        }
      />

      <div className="space-y-3.5 pb-6">
        <SegmentedFilter
          aria-label="Ver asignaciones"
          value={view}
          onChange={setView}
          items={[
            { key: "pending", label: "Pendientes", count: done ? undefined : data && data.tickets.length + data.tasks.length },
            { key: "done", label: "Terminadas" },
          ]}
        />

        {query.isError ? (
          <ErrorRetry onRetry={() => void query.refetch()}>
            {query.error instanceof Error ? query.error.message : "No se pudieron cargar tus asignaciones."}
          </ErrorRetry>
        ) : !data ? (
          <TableSkeleton rows={5} columns={3} />
        ) : data.tickets.length === 0 && data.tasks.length === 0 ? (
          <div className="rounded-lg border border-zinc-200 bg-white">
            <ListEmptyState
              icon={UserCheck}
              isFiltered={false}
              filteredTitle=""
              emptyTitle={done ? "Todavía no has terminado ninguna asignación." : "No tienes nada asignado pendiente."}
              emptyDescription={
                done ? undefined : "Cuando alguien te asigne un ticket o una tarea, aparecerá aquí y te llegará una notificación."
              }
            />
          </div>
        ) : (
          <>
            {data.tickets.length > 0 && (
              <Section icon={TicketIcon} title="Tickets" count={data.tickets.length}>
                <ul className="divide-y divide-zinc-100">
                  {data.tickets.map((ticket) => (
                    <TicketRow key={ticket.id} ticket={ticket} done={done} now={now} />
                  ))}
                </ul>
              </Section>
            )}
            {data.tasks.length > 0 && (
              <Section icon={ListTodo} title="Tareas" count={data.tasks.length}>
                <ul className="divide-y divide-zinc-100">
                  {data.tasks.map((task) => (
                    <TaskRow key={task.id} task={task} done={done} now={now} />
                  ))}
                </ul>
              </Section>
            )}
          </>
        )}
      </div>
    </>
  );
}
