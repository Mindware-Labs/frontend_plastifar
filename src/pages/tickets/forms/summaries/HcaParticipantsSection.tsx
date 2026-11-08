import { Check, Users } from "lucide-react";
import { formatDay } from "../../../../lib/dates";
import type { CorrectiveActionSheet } from "../../../../types/quality";
import { SectionTitle, SummarySection } from "./SummaryParts";

type Participants = NonNullable<CorrectiveActionSheet["participants"]>;

/** Participantes de la HCA y quién confirmó haberla leído. */
export function HcaParticipantsSection({ participants }: { participants: Participants }) {
  const acknowledgedCount = participants.filter((p) => p.acknowledgedAt).length;

  return (
    <SummarySection
      heading={
        <div className="flex items-center gap-2">
          <SectionTitle>Participantes ({participants.length})</SectionTitle>
          <Users className="size-3.5 text-zinc-400" />
        </div>
      }
      aside={
        <span className="text-[11px]">
          {acknowledgedCount === participants.length ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 font-semibold text-emerald-700">
              <Check className="size-3" strokeWidth={2.5} />
              Todos confirmaron
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-2.5 py-0.5 font-medium text-zinc-600">
              {acknowledgedCount}/{participants.length} confirmados
            </span>
          )}
        </span>
      }
    >
      <div className="divide-y divide-zinc-100">
        {participants.map((participant) => (
          <div
            key={participant.id}
            className="px-4 py-3 flex items-center justify-between gap-3 text-xs hover:bg-zinc-50/50 transition-colors"
          >
            <p className="font-medium text-zinc-800">{participant.name}</p>
            <div className="shrink-0">
              {participant.acknowledgedAt ? (
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  <Check className="size-3" strokeWidth={2.5} />
                  {formatDay(participant.acknowledgedAt.slice(0, 10))}
                </span>
              ) : (
                <span className="text-[11px] text-zinc-400">Pendiente de confirmación</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </SummarySection>
  );
}
