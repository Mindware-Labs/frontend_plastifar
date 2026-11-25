import { AlertOctagon, AlertTriangle, CheckCircle2, Clock, Flag } from "lucide-react";
import type { TicketFilterOption } from "../TicketFilterDropdown";

/** Opciones del filtro de prioridad, compartidas por la barra de escritorio y el panel de teléfono. */
export const PRIORITY_FILTER_OPTIONS: TicketFilterOption[] = [
  { value: "todas", label: "Todas las prioridades", icon: <Flag className="h-4 w-4 text-zinc-500" /> },
  { value: "Emergencia", label: "Emergencia", icon: <AlertOctagon className="h-4 w-4 text-brand-red" /> },
  { value: "Alta", label: "Alta", icon: <AlertTriangle className="h-4 w-4 text-amber-500" /> },
  { value: "Normal", label: "Normal", icon: <CheckCircle2 className="h-4 w-4 text-zinc-500" /> },
  { value: "Baja", label: "Baja", icon: <Clock className="h-4 w-4 text-zinc-400" /> },
];
