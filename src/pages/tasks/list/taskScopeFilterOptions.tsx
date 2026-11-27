import { AlarmClock, AlertTriangle, ListFilter, Unlink, UserRound, type LucideIcon } from "lucide-react";
import type { FilterOption } from "../../../components/ui/FilterDropdown";
import type { TaskCounts } from "../../../types/tasks";
import { taskScopeOptions, type TaskChipKey, type TaskView } from "./taskListModel";

const ICONS: Record<TaskChipKey, { icon: LucideIcon; tone: string }> = {
  todas: { icon: ListFilter, tone: "text-zinc-500" },
  mias: { icon: UserRound, tone: "text-blue-600" },
  porvencer: { icon: AlarmClock, tone: "text-amber-500" },
  vencidas: { icon: AlertTriangle, tone: "text-brand-red" },
  sinticket: { icon: Unlink, tone: "text-zinc-500" },
};

/** Las opciones del selector «Mostrar», cada una con su icono. */
export function taskScopeFilterOptions(view: TaskView, counts: TaskCounts | undefined, iconClass = "h-3.5 w-3.5"): FilterOption[] {
  return taskScopeOptions(view, counts).map((option) => {
    const { icon: Icon, tone } = ICONS[option.value];
    return { ...option, icon: <Icon className={`${iconClass} ${tone}`} /> };
  });
}
