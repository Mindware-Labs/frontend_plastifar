export type SlaState = "vencida" | "porvencer" | "enplazo" | "cumplida" | "fueradeplazo" | "sinplazo";

export const SLA_LABEL: Record<SlaState, string> = {
  vencida: "Vencida",
  porvencer: "Por vencer",
  enplazo: "En plazo",
  cumplida: "Cumplida",
  fueradeplazo: "Fuera de plazo",
  sinplazo: "Sin plazo",
};

interface SlaInput {
  status: string;
  dueDate: string | null;
  completedAt?: string | null;
  isDueSoon?: boolean;
  dueSoonAt?: string | null;
}

/** Estado del plazo; las canceladas no tienen. */
export function slaState(task: SlaInput, now: number = Date.now()): SlaState | null {
  if (task.status === "Cancelada") return null;
  if (!task.dueDate) return "sinplazo";
  const due = new Date(task.dueDate).getTime();
  if (task.status === "Completada") {
    return task.completedAt && new Date(task.completedAt).getTime() > due ? "fueradeplazo" : "cumplida";
  }
  if (due < now) return "vencida";
  const soon = task.isDueSoon || (task.dueSoonAt != null && new Date(task.dueSoonAt).getTime() <= now);
  return soon ? "porvencer" : "enplazo";
}

