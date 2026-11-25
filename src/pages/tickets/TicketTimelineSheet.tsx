import { CornerUpLeft, History } from "lucide-react";
import { useMemo, useState } from "react";
import { TimelineDrawer } from "../../components/app/TimelineDrawer";
import { Button } from "../../components/ui/Button";
import { SegmentedFilter } from "../../components/ui/SegmentedFilter";
import type { TicketAttachmentResponse, TicketDetailResponse } from "../../types/api";
import { originLabel } from "./ticketOrigin";
import { TimelineEventItem } from "./timeline/TimelineEventItem";
import { TimelineHeader, TimelineSortBar } from "./timeline/TimelineHeader";
import { TimelineMessageItem } from "./timeline/TimelineMessageItem";
import { ScrollFadeArea } from "../../components/ui/ScrollFadeArea";
import {
  filterTimeline,
  groupByDay,
  numberChronologically,
  timelineCounts,
  type TicketDetailTab,
  type TimelineFilter,
  type TimelineItem,
  type TimelineSortOrder,
} from "./timeline/timelineModel";

export type { TicketDetailTab, TimelineItem };

export interface TicketTimelineSheetProps {
  ticket: TicketDetailResponse;
  timeline: TimelineItem[];
  /** Abre el visor; desde ahí se decide si además se descarga. */
  onOpenAttachment: (attachments: TicketAttachmentResponse[], attachmentId: number) => void;
  onClose: () => void;
  onSelectTab?: (tab: TicketDetailTab) => void;
}

/** Cronología completa del ticket por días, con pasos numerados, filtro por tipo y orden invertible. */
export function TicketTimelineSheet({ ticket, timeline, onOpenAttachment, onClose, onSelectTab }: TicketTimelineSheetProps) {
  const [filter, setFilter] = useState<TimelineFilter>("all");
  const [sortOrder, setSortOrder] = useState<TimelineSortOrder>("asc");
  const origin = originLabel(ticket.channel);

  const counts = useMemo(() => timelineCounts(timeline), [timeline]);
  const numbered = useMemo(() => numberChronologically(timeline), [timeline]);
  const filtered = useMemo(() => filterTimeline(numbered, filter), [numbered, filter]);
  const groupedByDay = useMemo(
    () => groupByDay(sortOrder === "asc" ? filtered : [...filtered].reverse()),
    [filtered, sortOrder],
  );

  return (
    <TimelineDrawer
      widthClass="sm:w-[620px]"
      onClose={onClose}
      closeButtonClassName="cursor-pointer"
      renderHeader={(titleId) => (
        <TimelineHeader titleId={titleId} ticket={ticket} total={timeline.length} internalNotes={counts.internalNotes} />
      )}
      renderFooterActions={(requestClose) =>
        onSelectTab && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              requestClose();
              onSelectTab("conversacion");
            }}
          >
            <CornerUpLeft className="size-3.5 mr-1" />
            Ir a la conversación
          </Button>
        )
      }
    >
      <div className="shrink-0 border-b border-line bg-zinc-50/50 px-4 py-2.5 sm:px-6">
        <SegmentedFilter
          fullWidth
          aria-label="Filtro del historial"
          value={filter}
          onChange={setFilter}
          items={[
            { key: "all", label: "Todos", count: timeline.length },
            { key: "messages", label: "Mensajes", count: counts.messages },
            { key: "events", label: "Eventos", count: counts.events },
          ]}
        />
      </div>

      <TimelineSortBar
        sortOrder={sortOrder}
        onToggle={() => setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))}
      />

      <ScrollFadeArea className="flex-1" contentClassName="px-4 py-5 sm:px-6">
        <div key={`${filter}-${sortOrder}`} className="animate-plf-apple-tab">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <span aria-hidden className="flex size-9 items-center justify-center rounded-lg bg-brand-red/10 text-brand-red">
                <History className="size-4" strokeWidth={2.25} />
              </span>
              <p className="text-[13px] font-medium text-zinc-700">No hay registros de este tipo.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {groupedByDay.map((group) => (
                <div key={group.dayKey} className="space-y-3">
                  <div className="flex items-center gap-3 py-1">
                    <span className="h-px flex-1 bg-zinc-200" />
                    <span className="rounded-full border border-zinc-200/90 bg-zinc-100/90 px-3 py-0.5 font-heading text-[11px] font-semibold text-zinc-600 shadow-3xs">
                      {group.dayLabel} ({group.items.length})
                    </span>
                    <span className="h-px flex-1 bg-zinc-200" />
                  </div>

                  <ol className="relative">
                    {group.items.map((item) =>
                      item.kind === "event" ? (
                        <TimelineEventItem key={`evt-${item.data.id}-${item.stepNumber}`} event={item.data} stepNumber={item.stepNumber} />
                      ) : (
                        <TimelineMessageItem
                          key={`msg-${item.data.id}`}
                          message={item.data}
                          stepNumber={item.stepNumber}
                          ticket={ticket}
                          originLabel={origin.label}
                          onOpenAttachment={onOpenAttachment}
                        />
                      ),
                    )}
                  </ol>
                </div>
              ))}
            </div>
          )}
        </div>
      </ScrollFadeArea>
    </TimelineDrawer>
  );
}
