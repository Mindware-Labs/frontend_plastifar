import { CheckSquare, Plus } from "lucide-react";
import { Button } from "../../../components/ui/Button";

/** Ticket sin tareas: explica para qué sirven y, si se puede, ofrece crear la primera. */
export function TicketTasksEmpty({ canCreate, onCreate }: { canCreate: boolean; onCreate: () => void }) {
  return (
    <div className="rounded-lg border border-dashed border-zinc-200 bg-zinc-50/50 px-6 py-8 text-center">
      <div className="mx-auto flex size-9 items-center justify-center rounded-lg bg-brand-red/10 text-brand-red">
        <CheckSquare className="size-4" strokeWidth={2.25} />
      </div>
      <p className="mt-2.5 font-heading text-[14px] font-semibold text-zinc-800">No hay tareas en este ticket</p>
      <p className="mx-auto mt-1 max-w-sm text-[12px] leading-relaxed text-zinc-500">
        Asigna acciones a colaboradores o a ti mismo para investigar el caso, contactar a fábrica o verificar inventario
        con evidencia documentada.
      </p>
      {canCreate && (
        <Button type="button" size="sm" onClick={onCreate} className="mt-4">
          <Plus className="h-[14px] w-[14px]" />
          Crear primera tarea
        </Button>
      )}
    </div>
  );
}
