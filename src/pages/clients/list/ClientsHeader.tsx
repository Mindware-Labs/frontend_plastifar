import { Plus, ScanSearch } from "lucide-react";
import type { ReactNode } from "react";
import { ModuleHeader } from "../../../components/app/ModuleHeader";
import { StatusTagSummary, type StatusTag } from "../../../components/app/StatusTagSummary";
import { Button } from "../../../components/ui/Button";
import type { ClientListResponse } from "../../../types/clients";
import type { ClientChipKey } from "./clientListModel";

interface ClientsSummaryProps {
  counts: ClientListResponse["counts"] | undefined;
  chip: ClientChipKey;
  onSelectChip: (chip: ClientChipKey) => void;
  /** Tall, finger-sized tags for the phone list. */
  touch?: boolean;
}

/** Directory totals by status; each tag filters by its status. */
export function ClientsSummary({ counts, chip, onSelectChip, touch = false }: ClientsSummaryProps) {
  const tags: StatusTag<ClientChipKey>[] | null = counts
    ? [
        {
          key: "todos",
          label: counts.all === 1 ? "cliente" : "clientes",
          count: counts.all,
          tone: "neutral",
          title: "Mostrar todos los clientes",
        },
        {
          key: "activos",
          label: counts.active === 1 ? "activo" : "activos",
          count: counts.active,
          tone: "emerald",
          dot: true,
          title: "Filtrar por clientes activos",
        },
        {
          key: "inactivos",
          label: counts.inactive === 1 ? "inactivo" : "inactivos",
          count: counts.inactive,
          tone: "red",
          dot: true,
          title: "Filtrar por clientes inactivos",
        },
        {
          key: "sinVendedor",
          label: "sin vendedor",
          count: counts.withoutSalesRep,
          tone: "amber",
          dot: true,
          title: "Filtrar por clientes sin vendedor asignado",
        },
      ]
    : null;

  return (
    <StatusTagSummary
      tags={tags}
      active={chip}
      onSelect={onSelectChip}
      loadingLabel="Cargando el directorio de clientes…"
      touch={touch}
    />
  );
}

interface ClientsHeaderProps {
  /** Omitted on phones: the summary moves below the header, into the list shell. */
  summary?: ReactNode;
  canWrite: boolean;
  /** On phones creation lives in the controls row and duplicates shrink to an icon. */
  phone?: boolean;
  onNewClient: () => void;
  onOpenDuplicates: () => void;
}

/** Title, directory totals, duplicates and new client. */
export function ClientsHeader({ summary, canWrite, phone = false, onNewClient, onOpenDuplicates }: ClientsHeaderProps) {
  return (
    <ModuleHeader
      title="Clientes"
      summary={summary}
      action={
        phone ? (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={onOpenDuplicates}
            aria-label="Posibles duplicados"
            title="Posibles duplicados"
            className="!h-10 w-10 shrink-0 !px-0"
          >
            <ScanSearch className="size-[18px]" />
          </Button>
        ) : (
          <div className="flex items-center gap-2">
            <Button size="sm" variant="secondary" onClick={onOpenDuplicates}>
              <ScanSearch className="h-[15px] w-[15px]" />
              Posibles duplicados
            </Button>
            {canWrite && (
              <Button size="sm" onClick={onNewClient}>
                <Plus className="h-[15px] w-[15px]" />
                Nuevo cliente
              </Button>
            )}
          </div>
        )
      }
    />
  );
}
