import { Building2 } from "lucide-react";
import { CopyButton } from "../../../../components/ui/CopyButton";
import { DetailCard } from "../../../../components/ui/DetailCard";
import type { Client } from "../../../../types/clients";
import { COPY_BUTTON_TOUCH, ClientInfoRow, ClientTypeIcon } from "./clientDataParts";
import { useCurrentRegion } from "../../../../hooks/useCurrentRegion";

/** Razón social, RNC o NIT, tipo y vendedor asignado. */
export function ClientIdentificationCard({ client, salesRepName }: { client: Client; salesRepName: string | null }) {
  const { taxIdLabel, taxIdFieldLabel } = useCurrentRegion();
  return (
    <DetailCard
      icon={Building2}
      title="Identificación Comercial"
      aside={
        <span className="font-mono text-[11px] font-medium text-subtle bg-white border border-line px-2 py-0.5 rounded-edge shadow-2xs tabular-nums">
          {client.code}
        </span>
      }
    >
      <div className="px-4 py-1 divide-y divide-line-soft">
        <ClientInfoRow label="Nombre o Razón Social">
          <span className="font-semibold text-ink text-right">{client.name}</span>
        </ClientInfoRow>

        <ClientInfoRow label={taxIdFieldLabel}>
          <div className="flex items-center gap-1.5 max-sm:-my-2 max-sm:gap-0.5">
            <span className="font-mono text-ink tabular-nums">{client.taxId ?? "—"}</span>
            {client.taxId && <CopyButton text={client.taxId} label={`Copiar ${taxIdLabel}`} className={COPY_BUTTON_TOUCH} />}
          </div>
        </ClientInfoRow>

        <ClientInfoRow label="Tipo de cliente">
          <span className="inline-flex items-center gap-1.5 text-ink font-medium">
            <ClientTypeIcon type={client.type} className="h-3.5 w-3.5 text-faint" />
            {client.type}
          </span>
        </ClientInfoRow>

        <ClientInfoRow label="Vendedor asignado">
          <span className={salesRepName ? "text-ink font-medium" : "text-amber-600 font-medium"}>
            {salesRepName ?? "Sin vendedor asignado"}
          </span>
        </ClientInfoRow>
      </div>
    </DetailCard>
  );
}
