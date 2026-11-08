import { Pencil, Plus } from "lucide-react";
import { ModuleHeader } from "../../../components/app/ModuleHeader";
import { Badge } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { ErrorRetry } from "../../../components/ui/ErrorRetry";
import type { Client } from "../../../types/clients";
import type { clientDetailSections } from "./clientDetailModel";

type ClientSections = ReturnType<typeof clientDetailSections>;

const BACK = { backTo: "/clientes", backLabel: "Volver al directorio de clientes" } as const;

interface ClientDetailHeaderProps {
  client: Client;
  sections: ClientSections;
  canWrite: boolean;
  onEditClient: () => void;
  onNewContact: () => void;
}

/** Cabecera idéntica en todas las pestañas: código, estado, tipo, RNC y acciones de edición. */
export function ClientDetailHeader({ client, sections, canWrite, onEditClient, onNewContact }: ClientDetailHeaderProps) {
  return (
    <ModuleHeader
      {...BACK}
      title={client.name}
      badge={
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-[11px] font-medium text-subtle bg-fill border border-line px-2 py-0.5 rounded-edge tabular-nums">
            {client.code}
          </span>
          {client.isActive ? <Badge tone="green">Activo</Badge> : <Badge tone="neutral">Inactivo</Badge>}
        </div>
      }
      summary={
        <div className="flex items-center gap-1.5 text-[12px] text-subtle">
          <span className="font-medium text-ink">{client.type}</span>

          {client.taxId && (
            <>
              <span aria-hidden className="text-line-strong">
                ·
              </span>
              <span>RNC: {client.taxId}</span>
            </>
          )}
        </div>
      }
      sections={sections}
      action={
        canWrite && (
          <div className="flex items-center gap-2">
            <Button size="sm" variant="secondary" onClick={onEditClient}>
              <Pencil className="h-[15px] w-[15px]" />
              Editar cliente
            </Button>
            <Button size="sm" onClick={onNewContact}>
              <Plus className="h-[15px] w-[15px]" />
              Nuevo contacto
            </Button>
          </div>
        )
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
