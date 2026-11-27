import { CalendarClock, CalendarPlus, Mail, MapPin, Network, PenLine, Ticket } from "lucide-react";
import { TaskSlaBadge } from "../../../components/app/TaskSlaBadge";
import { formatActivityDate, formatDateTime } from "../../../lib/format";
import type { TaskListItem } from "../../../types/tasks";
import { PRIORITY, normalize, splitDepartment } from "../../tickets/list/ticketCardModel";
import { MetaPill, PlaceItem } from "../../tickets/list/TicketCardCompact";
import { PriorityMeter, SelectChip, TicketCardFooter } from "../../tickets/list/ticketCardParts";
import { clientDotColor } from "../../tickets/list/ticketListModel";
import { TaskStatusCell } from "../taskCells";
import { formatCreatedShort, formatDue } from "./taskListModel";

interface TaskCardProps {
  task: TaskListItem;
  checked: boolean;
  /** El camino jerárquico del departamento; sin él, solo su nombre. */
  department: string;
  onToggleSelect: (id: number) => void;
  onOpen: (id: number) => void;
}

/** Tarjeta de tarea para teléfono: código y estado, título, avance de instrucciones, cliente, píldoras y pie. */
export function TaskCard({ task, checked, department, onToggleSelect, onOpen }: TaskCardProps) {
  const priorityKey = normalize(task.priority);
  const priority = PRIORITY[priorityKey] ?? PRIORITY.normal;
  const priorityTone = priorityKey === "emergencia" ? "danger" : priorityKey === "alta" ? "warn" : "none";
  const place = splitDepartment(department);
  const fromEmail = task.origin === "Correo";

  return (
    <article
      tabIndex={0}
      role="button"
      aria-label={`Abrir tarea ${task.number}: ${task.title}`}
      data-checked={checked || undefined}
      onClick={(event) => (event.ctrlKey || event.metaKey ? onToggleSelect(task.id) : onOpen(task.id))}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen(task.id);
        }
      }}
      className={`group relative flex h-full min-w-0 flex-col rounded-card border bg-white p-3.5 outline-none transition-[border-color,box-shadow] duration-200 ${
        checked
          ? "border-brand-red/45 shadow-card ring-2 ring-brand-red/12"
          : "border-line shadow-card hover:border-hairline-hover/70 focus-visible:ring-2 focus-visible:ring-brand-red/25"
      }`}
    >
      <header className="flex items-center justify-between gap-2">
        <SelectChip number={task.number} checked={checked} readOnly={false} onToggle={() => onToggleSelect(task.id)} large />
        <TaskStatusCell status={task.status} />
      </header>

      <h3 title={task.title} className="mt-2.5 line-clamp-2 break-words text-[14.5px] font-bold leading-[1.3] tracking-[-0.01em] text-ink">
        {task.title}
      </h3>

      {task.instructionsPreview && (
        <p className="mt-1 line-clamp-2 break-words text-[12.5px] leading-snug text-subtle">{task.instructionsPreview}</p>
      )}

      {task.clientName && (
        <div className="mt-2 flex min-w-0 items-center gap-2" title={`Cliente: ${task.clientName}`}>
          <span aria-hidden className={`size-1.5 shrink-0 rounded-full ${clientDotColor(task.clientName)}`} />
          <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-ink">{task.clientName}</span>
        </div>
      )}

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        <MetaPill tone={priorityTone} title={`Prioridad ${task.priority.toLowerCase()}`}>
          <PriorityMeter level={priority.level} bar={priority.bar} />
          <span className={priority.text}>{task.priority}</span>
        </MetaPill>

        <MetaPill tone="none" title={task.ticketNumber ? `Ticket ${task.ticketNumber}` : "Sin ticket"}>
          <Ticket aria-hidden className="size-3.5 shrink-0 text-faint" strokeWidth={2.25} />
          <span className="truncate font-medium tabular-nums text-ink">{task.ticketNumber ?? "Sin ticket"}</span>
        </MetaPill>

        {task.dueDate && <TaskSlaBadge {...task} />}

        {task.dueDate && (
          <MetaPill tone={task.isOverdue ? "danger" : "none"} title={`Fecha límite: ${formatDue(task.dueDate)}`}>
            <CalendarClock
              aria-hidden
              className={`size-3.5 shrink-0 ${task.isOverdue ? "text-red-600" : "text-faint"}`}
              strokeWidth={2.25}
            />
            <span className={`truncate tabular-nums ${task.isOverdue ? "font-semibold text-red-700" : "font-medium text-ink"}`}>
              {formatDue(task.dueDate)}
            </span>
          </MetaPill>
        )}
      </div>

      <p className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] leading-4 text-subtle">
        {place?.sede && <PlaceItem icon={MapPin} text={place.sede} title={`Sede: ${place.sede}`} />}
        {place && (
          <PlaceItem
            icon={Network}
            text={place.leaf}
            title={`Departamento: ${place.parent ? `${place.parent} / ` : ""}${place.leaf}`}
          />
        )}
        <PlaceItem
          icon={fromEmail ? Mail : PenLine}
          text={fromEmail ? "Correo" : "Manual"}
          title={fromEmail ? "Creada desde un correo" : "Creada a mano"}
        />
        <PlaceItem
          icon={CalendarPlus}
          text={`Creada ${formatCreatedShort(task.createdAt)}`}
          title={`Creada: ${formatDateTime(task.createdAt)}`}
        />
      </p>

      <TicketCardFooter
        ticket={task}
        activity={formatActivityDate(task.updatedAt)}
        className="mt-3 border-t border-line-soft pt-2.5"
      />
    </article>
  );
}
