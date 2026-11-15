import { Eye, History, Lock, RotateCcw, Workflow } from "lucide-react";
import { ModuleHeader, type ModuleHeaderSection } from "../../../components/app/ModuleHeader";
import { Badge } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import type { TicketDetailResponse } from "../../../types/api";
import { PriorityCell, StatusCell } from "../ticketCells";
import type { TicketDetailTab } from "../TicketTimelineSheet";
import type { TicketStatusFlags } from "./ticketDetailModel";
import { useNavigate } from "react-router-dom";
import { RegionMoveButton } from "../../../components/app/RegionMoveDialog";

interface TicketDetailHeaderProps {
  ticket: Pick<TicketDetailResponse, "id" | "number" | "status" | "priority">;
  flags: TicketStatusFlags;
  readOnly: boolean;
  activeTab: TicketDetailTab;
  counts: { conversation: number; tasks: number; notes: number; timeline: number };
  /** null mientras la pestaña Formularios no ha informado si hay registros. */
  forms: { visible: boolean; hasForms: boolean | null };
  onSelectTab: (tab: TicketDetailTab) => void;
  onShowTimeline: () => void;
  /** Sin valor el ticket no admite más transiciones para esta persona y se muestra «Cierre definitivo». */
  onUpdateStatus?: () => void;
}

export function TicketDetailHeader(props: TicketDetailHeaderProps) {
  const { ticket, flags, readOnly, counts } = props;
  const navigate = useNavigate();

  return (
    <ModuleHeader
      backTo="/tickets"
      backLabel="Volver al listado de tickets"
      title={ticket.number}
      badge={
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusCell status={ticket.status} />
          {!flags.isClosed && <PriorityCell priority={ticket.priority} />}
          {readOnly && (
            <Badge
              tone="slate"
              title="Consulta sin edición: el alcance de tu rol o departamento limita los cambios en este ticket."
              className="gap-1 px-2"
            >
              <Eye className="size-3 shrink-0 opacity-80" strokeWidth={2.25} aria-hidden />
              Solo lectura
            </Badge>
          )}
        </div>
      }
      sections={buildSections(props)}
      action={
        <div className="flex items-center gap-2">
          <RegionMoveButton kind="ticket" id={ticket.id} subject={`el ticket ${ticket.number}`} onMoved={() => navigate("/tickets")} />
          <Button type="button" variant="secondary" size="sm" onClick={props.onShowTimeline}>
            <History className="h-[15px] w-[15px]" />
            Historial
            <span className="tabular-nums text-subtle">{counts.timeline}</span>
          </Button>
          {props.onUpdateStatus ? (
            <Button
              type="button"
              size="sm"
              variant={flags.isSolucionado ? "secondary" : "primary"}
              onClick={props.onUpdateStatus}
              className="group font-heading font-semibold tracking-[-0.01em] shadow-xs hover:shadow-sm transition-all active:scale-[0.98]"
            >
              {flags.isSolucionado ? (
                <>
                  <RotateCcw className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-rotate-45" />
                  Reabrir Ticket
                </>
              ) : (
                <>
                  <Workflow className="h-3.5 w-3.5 transition-transform duration-200 group-hover:scale-110" />
                  Actualizar ticket
                </>
              )}
            </Button>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200/80 bg-zinc-50/80 px-2.5 py-1 text-[11.5px] font-semibold text-zinc-600 shadow-2xs">
              <Lock className="size-3 text-zinc-400" strokeWidth={2.25} />
              <span>Cierre definitivo</span>
            </span>
          )}
        </div>
      }
    />
  );
}

function buildSections({ activeTab, counts, forms, onSelectTab }: TicketDetailHeaderProps): ModuleHeaderSection[] {
  const sections: ModuleHeaderSection[] = [
    { label: "Datos", active: activeTab === "datos", onClick: () => onSelectTab("datos") },
    {
      label: `Conversación (${counts.conversation})`,
      active: activeTab === "conversacion",
      onClick: () => onSelectTab("conversacion"),
    },
    { label: `Tareas (${counts.tasks})`, active: activeTab === "tareas", onClick: () => onSelectTab("tareas") },
    { label: `Notas internas (${counts.notes})`, active: activeTab === "notas", onClick: () => onSelectTab("notas") },
  ];
  if (!forms.visible) return sections;
  sections.push({
    label: (
      <span className="inline-flex items-center gap-1.5">
        Formularios
        {forms.hasForms && <span className="size-1.5 rounded-full bg-brand-red" title="Tiene formularios registrados" />}
      </span>
    ),
    active: activeTab === "formularios" || activeTab === "reclamacion",
    onClick: () => onSelectTab("formularios"),
  });
  return sections;
}
