import { Badge } from "../ui/Badge";
import { SLA_LABEL, slaState, type SlaState } from "../../lib/taskSla";

const LOOK: Record<SlaState, { tone: "neutral" | "amber" | "completed" | "red"; className?: string }> = {
  vencida: { tone: "red" },
  porvencer: { tone: "amber" },
  enplazo: { tone: "neutral", className: "text-zinc-600" },
  cumplida: { tone: "completed" },
  fueradeplazo: { tone: "red" },
  sinplazo: { tone: "neutral", className: "text-zinc-400" },
};

/** Pastilla con el estado del plazo de la tarea. */
export function TaskSlaBadge(props: Parameters<typeof slaState>[0]) {
  const state = slaState(props);
  if (!state) return null;
  const look = LOOK[state];
  return (
    <Badge tone={look.tone} className={`whitespace-nowrap px-2 ${look.className ?? ""}`}>
      {SLA_LABEL[state]}
    </Badge>
  );
}
