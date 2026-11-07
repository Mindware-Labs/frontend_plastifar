import { SelectField } from "../../../../components/ui/Field";
import { NotifyClientField } from "./NotifyClientField";
import type { TicketStatusUpdateFlow } from "./useTicketStatusUpdate";
import { VERDICT_FIELD_ID } from "./updateStatusFlow";

export const VERDICT_STEP_FORM_ID = "update-status-step2-form";

interface VerdictStepProps {
  flow: TicketStatusUpdateFlow;
  recipientEmail: string | null;
  ticketSubject: string | undefined;
}

/** Paso 2 al completar: veredicto del catálogo y si se avisa al cliente. */
export function VerdictStep({ flow, recipientEmail, ticketSubject }: VerdictStepProps) {
  const showError = Boolean(flow.error) && !flow.verdictId;

  return (
    <form id={VERDICT_STEP_FORM_ID} onSubmit={flow.continueToStep3} className="space-y-4">
      <SelectField
        id={VERDICT_FIELD_ID}
        label="Veredicto"
        size="sm"
        required
        searchable
        placeholder={flow.loadingVerdicts ? "Cargando…" : "Buscar o seleccionar un veredicto"}
        value={flow.verdictId}
        onChange={flow.setVerdictId}
        state={showError ? "error" : "idle"}
        error={showError ? (flow.error ?? undefined) : undefined}
        options={flow.verdictOptions.map((v) => ({ value: String(v.id), label: v.name }))}
        hint={
          !flow.loadingVerdicts && flow.verdictOptions.length === 0
            ? "No hay veredictos activos en el catálogo. Créalos en Tickets · Veredictos."
            : undefined
        }
      />

      <NotifyClientField
        checked={flow.notifyClient}
        onChange={flow.setNotifyClient}
        recipientEmail={recipientEmail}
        ticketSubject={ticketSubject}
      />
    </form>
  );
}
