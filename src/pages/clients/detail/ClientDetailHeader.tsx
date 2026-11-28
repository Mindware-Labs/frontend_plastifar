import { Activity, History, LayoutGrid, Pencil, Plus, Users } from "lucide-react";
import { ModuleHeader, type ModuleHeaderSection } from "../../../components/app/ModuleHeader";
import { Badge } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { ErrorRetry } from "../../../components/ui/ErrorRetry";
import { useIsMobile } from "../../../hooks/useIsMobile";
import type { Client } from "../../../types/clients";
import { PhoneTabLabel } from "../../tickets/detail/TicketDetailHeader";
import type { clientDetailSections } from "./clientDetailModel";
import { useCurrentRegion } from "../../../hooks/useCurrentRegion";

type ClientSections = ReturnType<typeof clientDetailSections>;

const BACK = { backTo: "/clientes", backLabel: "Volver al directorio de clientes" } as const;

/** Phone tab labels, in the same order as `clientDetailSections`. */
const PHONE_TABS = [
  { icon: LayoutGrid, label: "Datos" },
  { icon: Activity, label: "Actividad" },
  { icon: Users, label: "Contactos" },
  { icon: History, label: "Historial" },
] as const;

/** 40 px icon button on phones; desktop keeps the compact size. */
const PHONE_ICON_BUTTON = "max-sm:!h-10 max-sm:w-10 max-sm:!px-0";

interface ClientDetailHeaderProps {
  client: Client;
  sections: ClientSections;
  /** Totals shown as counters on the phone tabs. */
  counts: { contacts: number; tickets: number | null };
  canWrite: boolean;
  onEditClient: () => void;
  onNewContact: () => void;
}

/** Same sections with icon and short label so the four fit side by side on a phone. */
function phoneSections(sections: ClientSections, counts: ClientDetailHeaderProps["counts"]): ModuleHeaderSection[] {
  return sections.map((section, index) => {
    const tab = PHONE_TABS[index];
    if (!tab) return section;
    const count = tab.label === "Contactos" ? counts.contacts : tab.label === "Historial" ? (counts.tickets ?? undefined) : undefined;
    return { ...section, label: <PhoneTabLabel icon={tab.icon} label={tab.label} count={count} /> };
  });
}

/** Code, status and type of the client; on phones they move below the header because they don't fit next to the name. */
export function ClientPhoneIdentity({ client, className = "" }: { client: Client; className?: string }) {
  const { taxIdLabel } = useCurrentRegion();
  return (
    <div className={`flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[12px] text-subtle ${className}`}>
      <span className="font-mono text-[11.5px] font-medium text-subtle bg-fill border border-line px-2 py-0.5 rounded-edge tabular-nums">
        {client.code}
      </span>
      {client.isActive ? <Badge tone="green">Activo</Badge> : <Badge tone="neutral">Inactivo</Badge>}
      <span className="font-medium text-ink">{client.type}</span>
      {client.taxId && (
        <span className="tabular-nums">
          {taxIdLabel}: {client.taxId}
        </span>
      )}
    </div>
  );
}

/** Cabecera idéntica en todas las pestañas: código, estado, tipo, RNC o NIT y acciones de edición. */
export function ClientDetailHeader({ client, sections, counts, canWrite, onEditClient, onNewContact }: ClientDetailHeaderProps) {
  const { taxIdLabel } = useCurrentRegion();
  const phone = useIsMobile(639);
  return (
    <ModuleHeader
      {...BACK}
      title={
        /* Los nombres largos de empresa empujaban las acciones fuera de la
           cabecera; el nombre completo queda en el tooltip. En teléfono el
           ancho se reparte con la hamburguesa, volver y las dos acciones. */
        <span
          className={`block max-w-[18rem] truncate xl:max-w-[24rem] max-sm:text-[18px] ${
            canWrite ? "max-sm:max-w-[calc(100vw-13.5rem)]" : "max-sm:max-w-[calc(100vw-8.5rem)]"
          }`}
          title={client.name}
        >
          {client.name}
        </span>
      }
      badge={
        <div className="flex items-center gap-1.5 max-sm:hidden">
          <span className="font-mono text-[11px] font-medium text-subtle bg-fill border border-line px-2 py-0.5 rounded-edge tabular-nums">
            {client.code}
          </span>
          {client.isActive ? <Badge tone="green">Activo</Badge> : <Badge tone="neutral">Inactivo</Badge>}
        </div>
      }
      summary={
        <div className="hidden items-center gap-1.5 whitespace-nowrap text-[12px] text-subtle 2xl:flex">
          <span className="font-medium text-ink">{client.type}</span>

          {client.taxId && (
            <>
              <span aria-hidden className="text-line-strong">
                ·
              </span>
              <span>{taxIdLabel}: {client.taxId}</span>
            </>
          )}
        </div>
      }
      sections={phone ? phoneSections(sections, counts) : sections}
      stackBelowLg
      navToggle
      fillTabsBelowLg={phone}
      tabsClassName={phone ? "!h-[46px]" : undefined}
      action={
        canWrite ? (
          <div className="flex items-center gap-2">
            {/* Bajo 2xl las pestañas ocupan el ancho: los botones quedan en icono. */}
            <Button
              size="sm"
              variant="secondary"
              onClick={onEditClient}
              aria-label="Editar cliente"
              title="Editar cliente"
              className={PHONE_ICON_BUTTON}
            >
              <Pencil className="h-[15px] w-[15px] max-sm:size-[17px]" />
              <span className="hidden 2xl:inline">Editar cliente</span>
            </Button>
            <Button
              size="sm"
              onClick={onNewContact}
              aria-label="Nuevo contacto"
              title="Nuevo contacto"
              className={PHONE_ICON_BUTTON}
            >
              <Plus className="h-[15px] w-[15px] max-sm:size-[18px]" />
              <span className="hidden 2xl:inline">Nuevo contacto</span>
            </Button>
          </div>
        ) : undefined
      }
    />
  );
}

/** Sin ficha cargada: cabecera genérica con las pestañas y el error para reintentar. */
export function ClientLoadError({ sections, error, onRetry }: { sections: ClientSections; error: string; onRetry: () => void }) {
  return (
    <div>
      <ModuleHeader {...BACK} title="Cliente" sections={sections} stackBelowLg navToggle />
      <ErrorRetry onRetry={onRetry}>{error}</ErrorRetry>
    </div>
  );
}
