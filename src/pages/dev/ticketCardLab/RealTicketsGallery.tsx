import { useQuery } from "@tanstack/react-query";
import { RotateCcw } from "lucide-react";
import { ticketsApi } from "../../../api/tickets";
import { Button } from "../../../components/ui/Button";
import { TicketCardsSkeleton } from "../../../components/ui/Skeleton";
import { cardDepartmentLabel } from "../../tickets/list/ticketListModel";
import { useTicketDepartments } from "../../tickets/list/useTicketDepartments";
import { CardGallery, type LabCardContext, type LabGrid } from "./labLayout";
import type { CardVariant } from "./labVariants";

const REAL_PAGE_SIZE = 18;

/** Los primeros tickets del listado, por actividad reciente, para diseñar con textos que nadie inventó. */
export function RealTicketsGallery({ variant, grid, ctx }: { variant: CardVariant; grid: LabGrid; ctx: LabCardContext }) {
  const departments = useTicketDepartments();
  const query = useQuery({
    queryKey: ["ticket-card-lab", "real", REAL_PAGE_SIZE],
    queryFn: () => ticketsApi.list({ page: 1, pageSize: REAL_PAGE_SIZE, sort: "actividad", dir: "desc" }),
  });

  if (query.isPending) return <TicketCardsSkeleton count={6} />;

  if (query.isError) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-white px-4 py-3 shadow-card">
        <p className="text-[12.5px] text-subtle">
          No se pudieron cargar los tickets reales: {query.error instanceof Error ? query.error.message : "error desconocido"}.
        </p>
        <Button size="sm" variant="secondary" onClick={() => void query.refetch()}>
          <RotateCcw className="size-3.5" />
          Reintentar
        </Button>
      </div>
    );
  }

  if (query.data.items.length === 0) {
    return <p className="text-[12.5px] text-subtle">No hay tickets que mostrar con tu acceso.</p>;
  }

  return (
    <CardGallery
      measurePrefix="real"
      variant={variant}
      grid={grid}
      ctx={ctx}
      items={query.data.items.map((ticket) => ({
        key: String(ticket.id),
        ticket,
        department: cardDepartmentLabel(ticket, departments.pathById),
      }))}
    />
  );
}
