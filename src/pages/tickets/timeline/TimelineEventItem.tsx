import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Mail,
  PenLine,
  Plus,
  RotateCcw,
  StickyNote,
  Tag,
  UserCheck,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import type { TicketEventResponse } from "../../../types/api";
import { EventRowList } from "./EventRowList";
import { parseEventDetails, readableValue } from "./eventDetails";
import { eventPresentation, type EventIconKey } from "./timelineModel";
import { TimelineNode, TimelineNodeHeader, ValueTransition } from "./TimelineNode";

const EVENT_ICONS: Record<EventIconKey, LucideIcon> = {
  check: Check,
  alert: AlertTriangle,
  clock: Clock,
  plus: Plus,
  workflow: Workflow,
  "user-check": UserCheck,
  tag: Tag,
  "check-circle": CheckCircle2,
  rotate: RotateCcw,
  form: ClipboardList,
  mail: Mail,
  note: StickyNote,
  edit: PenLine,
};

/** Entrada del historial: quién lo hizo, a qué hora, qué pasó y los valores anterior y nuevo. */
export function TimelineEventItem({ event, stepNumber }: { event: TicketEventResponse; stepNumber: number }) {
  const look = eventPresentation(event);
  const Icon = EVENT_ICONS[look.icon];
  const { title, rows, notes } = parseEventDetails(event.details);
  const isStatus = look.isStatusChange || event.eventType === "Closed" || event.eventType === "Reopened";
  const from = event.oldValue ? readableValue(event.oldValue) : null;
  const to = event.newValue ? readableValue(event.newValue) : null;

  return (
    <TimelineNode
      nodeStyle={look.nodeStyle}
      icon={<Icon className="size-3.5" strokeWidth={look.iconStroke} />}
      cardClass={
        look.isBreach ? "border-red-200 bg-red-50/20" : look.isCreated ? "border-emerald-200/90 bg-emerald-50/20" : "border-zinc-200/90 bg-white"
      }
    >
      <TimelineNodeHeader
        stepNumber={stepNumber}
        name={event.actorStaffName ?? "Sistema"}
        badgeTone={look.badgeTone}
        badgeLabel={look.badgeLabel}
        createdAt={event.createdAt}
      />

      {title && (
        <p className={`mt-2 break-words text-[12.5px] font-medium leading-relaxed ${look.isBreach ? "text-brand-red-dark" : "text-zinc-800"}`}>
          {title}
        </p>
      )}

      {isStatus && (from || to) ? (
        <ValueTransition label="Estado:" from={from} to={to} toClassName="border-blue-200 bg-blue-50 text-blue-700" />
      ) : null}

      {look.isAssign && to ? (
        <ValueTransition label="Responsable:" from={from} to={to} toClassName="border-violet-200 bg-violet-50 text-violet-800" />
      ) : null}

      {look.isPriority && (from || to) ? (
        <ValueTransition label="Prioridad:" from={from} to={to} toClassName="border-amber-200 bg-amber-50 text-amber-800" />
      ) : null}

      {notes.map((note, index) => (
        <p key={index} className="mt-1.5 break-words text-[12px] leading-relaxed text-zinc-600">
          {note}
        </p>
      ))}

      {/* La creación y las listas largas se despliegan a pedido; un cambio puntual queda a la vista. */}
      <EventRowList rows={rows} collapsible={look.isCreated || rows.length > 3} />
    </TimelineNode>
  );
}
