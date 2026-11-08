import { AlertTriangle, Check, CheckCircle2, Clock, Plus, RotateCcw, Tag, UserCheck, Workflow, type LucideIcon } from "lucide-react";
import type { TicketEventResponse } from "../../../types/api";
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
};

/** Evento del sistema: quién lo hizo, qué cambió (estado, asignación, prioridad) y su detalle. */
export function TimelineEventItem({ event, stepNumber }: { event: TicketEventResponse; stepNumber: number }) {
  const look = eventPresentation(event);
  const Icon = EVENT_ICONS[look.icon];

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

      {look.isStatusChange && (event.oldValue || event.newValue) ? (
        <ValueTransition
          label="Transición:"
          from={event.oldValue}
          to={event.newValue}
          toClassName="border-blue-200 bg-blue-50 text-blue-700"
        />
      ) : null}

      {look.isAssign && event.newValue ? (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[12px]">
          <span className="text-zinc-500 font-medium">Colaborador asignado:</span>
          <span className="rounded-md border border-violet-200 bg-violet-50 px-2 py-0.5 font-heading font-bold text-violet-800">
            {event.newValue}
          </span>
        </div>
      ) : null}

      {look.isPriority && (event.oldValue || event.newValue) ? (
        <ValueTransition
          label="Prioridad:"
          from={event.oldValue}
          to={event.newValue}
          toClassName="border-amber-200 bg-amber-50 text-amber-800"
        />
      ) : null}

      {event.details && (
        <p className={`mt-2 text-[12px] leading-relaxed ${look.isBreach ? "font-medium text-brand-red-dark" : "text-zinc-600"}`}>
          {event.details}
        </p>
      )}
    </TimelineNode>
  );
}
