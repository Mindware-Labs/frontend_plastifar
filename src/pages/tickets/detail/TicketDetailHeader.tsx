import { Eye, FileText, History, LayoutGrid, ListChecks, Lock, MessageSquare, RotateCcw, Workflow, type LucideIcon } from "lucide-react";
import { useLocation } from "react-router-dom";
import { ModuleHeader, type ModuleHeaderSection } from "../../../components/app/ModuleHeader";
import { Badge } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { useIsMobile } from "../../../hooks/useIsMobile";
import type { TicketDetailResponse } from "../../../types/api";
import { PriorityCell, StatusCell } from "../ticketCells";
import { ticketBackTarget } from "../ticketLegacy";
import type { TicketDetailTab } from "../TicketTimelineSheet";
import type { TicketStatusFlags } from "./ticketDetailModel";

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
  /** Sin valor no se ofrece actualizar: por permisos o porque el estado ya no admite transiciones. */
  onUpdateStatus?: () => void;
  /** El estado ya no admite transiciones: en lugar del botón se muestra «Cierre definitivo». */
  terminal: boolean;
}

interface TicketHeaderBadgesProps {
  ticket: Pick<TicketDetailResponse, "status" | "priority">;
  flags: TicketStatusFlags;
  readOnly: boolean;
  className?: string;
  /** Canal de origen como una insignia más; en teléfono sustituye a su lugar en la línea del asunto. */
  channel?: string;
}

/** Estado, prioridad y solo lectura; en teléfonos bajan junto al asunto porque no caben en la cabecera. */
export function TicketHeaderBadges({ ticket, flags, readOnly, className = "", channel }: TicketHeaderBadgesProps) {
  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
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
      {channel && (
        <span className="inline-flex h-5 items-center rounded-md border border-zinc-200/80 bg-zinc-50 px-1.5 font-heading text-[9.5px] font-bold uppercase tracking-[0.08em] text-zinc-500">
          {channel}
        </span>
      )}
    </div>
  );
}

/** Pestaña de teléfono: icono con su contador y la etiqueta debajo, para que las cinco quepan a la vista. */
export function PhoneTabLabel({ icon: Icon, label, count, dot }: { icon: LucideIcon; label: string; count?: number; dot?: boolean }) {
  return (
    <span className="-mx-1.5 flex flex-col items-center gap-[3px] leading-none">
      <span className="relative flex">
        <Icon aria-hidden className="size-[17px]" strokeWidth={2} />
        {count != null && count > 0 && (
          <span className="absolute -right-3.5 -top-2 flex h-[15px] min-w-[15px] items-center justify-center rounded-full bg-zinc-200/90 px-1 font-heading text-[9px] font-bold tabular-nums leading-none text-zinc-700">
            {count > 99 ? "99+" : count}
          </span>
        )}
        {dot && <span aria-hidden className="absolute -right-2 -top-1 size-2 rounded-full bg-brand-red ring-1 ring-white" />}
      </span>
      <span className="text-[10.5px]">{label}</span>
    </span>
  );
}

export function TicketDetailHeader(props: TicketDetailHeaderProps) {
  const { ticket, flags, readOnly, counts } = props;
  const phone = useIsMobile(639);
  const updateLabel = flags.isSolucionado ? "Reabrir ticket" : "Actualizar ticket";
  const back = ticketBackTarget(useLocation().state);

  return (
    <ModuleHeader
      backTo={back.to}
      backLabel={back.label}
      title={ticket.number}
      badge={<TicketHeaderBadges ticket={ticket} flags={flags} readOnly={readOnly} className="max-sm:hidden" />}
      sections={phone ? buildPhoneSections(props) : buildSections(props)}
      stackBelowLg
      navToggle
      fillTabsBelowLg={phone}
      tabsClassName={phone ? "!h-11" : undefined}
      action={
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={props.onShowTimeline}
            aria-label={`Historial (${counts.timeline})`}
            title="Historial de eventos"
          >
            <History className="h-[15px] w-[15px]" />
            <span className="max-lg:hidden">Historial</span>
            <span className="tabular-nums text-subtle">{counts.timeline}</span>
          </Button>
          {props.onUpdateStatus ? (
            <Button
              type="button"
              size="sm"
              variant={flags.isSolucionado ? "secondary" : "primary"}
              onClick={props.onUpdateStatus}
              aria-label={updateLabel}
              title={updateLabel}
              className="group font-heading font-semibold tracking-[-0.01em] shadow-xs hover:shadow-sm transition-all active:scale-[0.98]"
            >
              {flags.isSolucionado ? (
                <>
                  <RotateCcw className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-rotate-45" />
                  <span className="max-sm:hidden">Reabrir Ticket</span>
                </>
              ) : (
                <>
                  <Workflow className="h-3.5 w-3.5 transition-transform duration-200 group-hover:scale-110" />
                  <span className="max-sm:hidden">Actualizar ticket</span>
                </>
              )}
            </Button>
          ) : props.terminal ? (
            <span
              title="Cierre definitivo"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200/80 bg-zinc-50/80 px-2.5 py-1 text-[11.5px] font-semibold text-zinc-600 shadow-2xs sm:h-auto"
            >
              <Lock className="size-3 text-zinc-400" strokeWidth={2.25} />
              <span className="max-sm:hidden">Cierre definitivo</span>
            </span>
          ) : null}
        </div>
      }
    />
  );
}

/** Las mismas pestañas con etiquetas cortas para teléfono; el contador de ceros se omite. */
function buildPhoneSections({ activeTab, counts, forms, onSelectTab }: TicketDetailHeaderProps): ModuleHeaderSection[] {
  const sections: ModuleHeaderSection[] = [
    { label: <PhoneTabLabel icon={LayoutGrid} label="Datos" />, active: activeTab === "datos", onClick: () => onSelectTab("datos") },
    {
      label: <PhoneTabLabel icon={MessageSquare} label="Mensajes" count={counts.conversation} />,
      active: activeTab === "conversacion",
      onClick: () => onSelectTab("conversacion"),
    },
    {
      label: <PhoneTabLabel icon={ListChecks} label="Tareas" count={counts.tasks} />,
      active: activeTab === "tareas",
      onClick: () => onSelectTab("tareas"),
    },
    {
      label: <PhoneTabLabel icon={Lock} label="Notas" count={counts.notes} />,
      active: activeTab === "notas",
      onClick: () => onSelectTab("notas"),
    },
  ];
  if (!forms.visible) return sections;
  sections.push({
    label: <PhoneTabLabel icon={FileText} label="Formularios" dot={Boolean(forms.hasForms)} />,
    active: activeTab === "formularios" || activeTab === "reclamacion",
    onClick: () => onSelectTab("formularios"),
  });
  return sections;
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
