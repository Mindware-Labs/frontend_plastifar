import { History } from "lucide-react";
import { Button } from "../../../../components/ui/Button";
import { TaskCard } from "./taskDataParts";

/** Las instrucciones se recortan para no pasar del borde inferior de esta tarjeta. */
export const TASK_ACTIVITY_CARD_ID = "task-activity-summary-card";

interface TaskActivityCardProps {
  notesCount: number;
  timelineCount: number;
  onShowNotes: () => void;
  onShowTimeline: () => void;
}

/** Conteo de notas y eventos con accesos a la pestaña de notas y al historial. */
export function TaskActivityCard({ notesCount, timelineCount, onShowNotes, onShowTimeline }: TaskActivityCardProps) {
  return (
    <TaskCard id={TASK_ACTIVITY_CARD_ID} icon={History} title="Resumen de Actividad">
      <div className="p-3.5 space-y-2.5">
        <div className="grid grid-cols-2 gap-2 text-center">
          <ActivityCounter label="Notas" value={notesCount} onClick={onShowNotes} />
          <ActivityCounter label="Historial" value={timelineCount} onClick={onShowTimeline} />
        </div>

        <Button type="button" variant="secondary" size="sm" onClick={onShowTimeline} className="w-full justify-center">
          <History className="size-3.5" />
          <span>Ver historial de eventos ({timelineCount})</span>
        </Button>
      </div>
    </TaskCard>
  );
}

function ActivityCounter({ label, value, onClick }: { label: string; value: number; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-lg border border-zinc-200/80 bg-zinc-50/60 p-2 text-left hover:border-zinc-300 hover:bg-zinc-100/70 transition-colors cursor-pointer group"
    >
      <span className="text-[10px] font-heading font-semibold uppercase tracking-wider text-zinc-400 group-hover:text-zinc-600 block">
        {label}
      </span>
      <span className="font-heading text-[16px] font-bold text-zinc-900 tabular-nums">{value}</span>
    </button>
  );
}
