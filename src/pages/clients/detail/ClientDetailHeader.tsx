import { Pencil, Plus } from "lucide-react";
import { ModuleHeader } from "../../../components/app/ModuleHeader";
import { Badge } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { ErrorRetry } from "../../../components/ui/ErrorRetry";
import type { Client } from "../../../types/clients";
import type { clientDetailSections } from "./clientDetailModel";
import { useCurrentRegion } from "../../../hooks/useCurrentRegion";
import { useNavigate } from "react-router-dom";
import { RegionMoveButton } from "../../../components/app/RegionMoveDialog";

type ClientSections = ReturnType<typeof clientDetailSections>;

const BACK = { backTo: "/clientes", backLabel: "Volver al directorio de clientes" } as const;

interface ClientDetailHeaderProps {
  client: Client;
  sections: ClientSections;
  canWrite: boolean;
  onEditClient: () => void;
  onNewContact: () => void;
}

/** Cabecera idéntica en todas las pestañas: código, estado, tipo, RNC o NIT y acciones de edición. */
export function ClientDetailHeader({ client, sections, canWrite, onEditClient, onNewContact }: ClientDetailHeaderProps) {
  const { taxIdLabel } = useCurrentRegion();
  const navigate = useNavigate();
  return (
    <ModuleHeader
      {...BACK}
      title={
        /* Los nombres largos de empresa empujaban las acciones fuera de la
           cabecera; el nombre completo queda en el tooltip. */
        <span className="block max-w-[18rem] truncate xl:max-w-[24rem]" title={client.name}>
          {client.name}
        </span>
      }
      badge={
        <div className="flex items-center gap-1.5">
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
      sections={sections}
      action={
        <div className="flex items-center gap-2">
          <RegionMoveButton kind="client" id={client.id} subject={`el cliente ${client.code}`} onMoved={() => navigate("/clientes")} />
          {canWrite && (
            <>
              {/* Bajo 2xl las pestañas ocupan el ancho: los botones quedan en icono. */}
              <Button size="sm" variant="secondary" onClick={onEditClient} aria-label="Editar cliente" title="Editar cliente">
                <Pencil className="h-[15px] w-[15px]" />
                <span className="hidden 2xl:inline">Editar cliente</span>
              </Button>
              <Button size="sm" onClick={onNewContact} aria-label="Nuevo contacto" title="Nuevo contacto">
                <Plus className="h-[15px] w-[15px]" />
                <span className="hidden 2xl:inline">Nuevo contacto</span>
              </Button>
            </>
          )}
        </div>
      }
    />
  );
}

/** Sin ficha cargada: cabecera genérica con las pestañas y el error para reintentar. */
export function ClientLoadError({ sections, error, onRetry }: { sections: ClientSections; error: string; onRetry: () => void }) {
  return (
    <div>
      <ModuleHeader {...BACK} title="Cliente" sections={sections} />
      <ErrorRetry onRetry={onRetry}>{error}</ErrorRetry>
    </div>
  );
}
