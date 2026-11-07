import { History } from "lucide-react";
import { Button } from "../../../../components/ui/Button";
import { DetailCard } from "../../../../components/ui/DetailCard";

interface TicketActivityCardProps {
  id: string;
  messagesCount: number;
  tasksCount: number;
  notesCount: number;
  timelineCount: number;
  onShowMessages: () => void;
  onShowTasks: () => void;
  onShowNotes: () => void;
  onShowTimeline: () => void;
}

/** Contadores que llevan a cada pestaña y acceso al historial completo de eventos. */
export function TicketActivityCard(props: TicketActivityCardProps) {
  return (
    <DetailCard id={props.id} icon={History} title="Resumen de Actividad">
      <div className="p-3.5 space-y-2.5">
        <div className="grid grid-cols-3 gap-2 text-center">
          <CounterButton label="Mensajes" value={props.messagesCount} onClick={props.onShowMessages} />
          <CounterButton label="Tareas" value={props.tasksCount} onClick={props.onShowTasks} />
          <CounterButton label="Notas" value={props.notesCount} onClick={props.onShowNotes} />
        </div>

        <Button type="button" variant="secondary" size="sm" onClick={props.onShowTimeline} className="w-full justify-center">
          <History className="size-3.5" />
          <span>Ver historial de eventos ({props.timelineCount})</span>
        </Button>
      </div>
    </DetailCard>
  );
}

function CounterButton({ label, value, onClick }: { label: string; value: number; onClick: () => void }) {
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
