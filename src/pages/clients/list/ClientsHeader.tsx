import { Plus, ScanSearch } from "lucide-react";
import { HeaderCounts } from "../../../components/app/HeaderCounts";
import { ModuleHeader } from "../../../components/app/ModuleHeader";
import { Button } from "../../../components/ui/Button";
import { HeaderTag } from "../../../components/ui/HeaderTag";
import type { ClientListResponse } from "../../../types/clients";
import type { ClientChipKey } from "./clientListModel";

interface ClientsHeaderProps {
  counts: ClientListResponse["counts"] | undefined;
  chip: ClientChipKey;
  onSelectChip: (chip: ClientChipKey) => void;
  canWrite: boolean;
  onNewClient: () => void;
  onOpenDuplicates: () => void;
}

/** Totales del directorio por estado (cada uno filtra), duplicados y alta de cliente. */
export function ClientsHeader({ counts, chip, onSelectChip, canWrite, onNewClient, onOpenDuplicates }: ClientsHeaderProps) {
  return (
    <ModuleHeader
      title="Clientes"
      summary={
        <HeaderCounts counts={counts} loadingLabel="Cargando el directorio de clientes…">
          {(counts) => (
            <>
              <HeaderTag
                label={counts.all === 1 ? "cliente" : "clientes"}
                count={counts.all}
                active={chip === "todos"}
                onClick={() => onSelectChip("todos")}
                tone="neutral"
                title="Mostrar todos los clientes"
              />
              <HeaderTag
                label={counts.active === 1 ? "activo" : "activos"}
                count={counts.active}
                active={chip === "activos"}
                onClick={() => onSelectChip("activos")}
                tone="emerald"
                dot
                title="Filtrar por clientes activos"
              />
              <HeaderTag
                label={counts.inactive === 1 ? "inactivo" : "inactivos"}
                count={counts.inactive}
                active={chip === "inactivos"}
                onClick={() => onSelectChip("inactivos")}
                tone="red"
                dot
                title="Filtrar por clientes inactivos"
              />
              <HeaderTag
                label="sin vendedor"
                count={counts.withoutSalesRep}
                active={chip === "sinVendedor"}
                onClick={() => onSelectChip("sinVendedor")}
                tone="amber"
                dot
                title="Filtrar por clientes sin vendedor asignado"
              />
            </>
          )}
        </HeaderCounts>
      }
      action={
        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={onOpenDuplicates}>
            <ScanSearch className="h-[15px] w-[15px]" />
            Posibles duplicados
          </Button>
          {canWrite && (
            <Button data-hotkey="create" size="sm" onClick={onNewClient}>
              <Plus className="h-[15px] w-[15px]" />
              Nuevo cliente
            </Button>
          )}
        </div>
      }
    />
  );
}
