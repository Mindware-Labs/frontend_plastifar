import { UserCheck } from "lucide-react";
import { StatTile } from "../../../../components/ui/StatTile";
import type { Client } from "../../../../types/clients";
import { ClientTypeIcon } from "./clientDataParts";

/** Estado, tipo y vendedor del cliente de un vistazo. */
export function ClientQuickStats({ client, salesRepName }: { client: Client; salesRepName: string | null }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
      <StatTile
        label="Estado"
        indicator={<span className={`h-2 w-2 rounded-pill ${client.isActive ? "bg-emerald-500" : "bg-faint"}`} />}
      >
        <div className="mt-1 flex items-baseline gap-2">
          <span className="font-heading text-[15px] font-bold text-ink">{client.isActive ? "Activo" : "Inactivo"}</span>
          <span className="text-[11px] text-faint truncate">{client.isActive ? "Habilitado" : "Suspendido"}</span>
        </div>
      </StatTile>

      <StatTile label="Tipo" indicator={<ClientTypeIcon type={client.type} className="h-3.5 w-3.5 text-faint" />}>
        <div className="mt-1">
          <span className="font-heading text-[15px] font-bold text-ink truncate block">{client.type}</span>
        </div>
      </StatTile>

      <StatTile label="Vendedor" indicator={<UserCheck className="h-3.5 w-3.5 text-faint" />}>
        <div className="mt-1">
          <span
            className={`font-heading text-[15px] font-bold truncate block ${salesRepName ? "text-ink" : "text-amber-600"}`}
          >
            {salesRepName ?? "Sin asignar"}
          </span>
        </div>
      </StatTile>
    </div>
  );
}
