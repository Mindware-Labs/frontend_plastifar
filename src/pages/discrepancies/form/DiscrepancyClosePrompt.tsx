import { AlertTriangle } from "lucide-react";
import { EnterpriseFormCloseTicketModal } from "../../../components/app/EnterpriseFormCloseTicketModal";
import { EnterpriseFormCompleteTaskModal } from "../../../components/app/EnterpriseFormCompleteTaskModal";
import type { DiscrepancyDetail } from "../../../types/discrepancies";

interface DiscrepancyClosePromptProps {
  saved: DiscrepancyDetail;
  formHostKind: "ticket" | "task";
  hostTaskId: number | undefined;
  ticketId: number;
  taskNumberLabel: string;
  onDone: () => void;
  onTicketStatusChanged: (() => void) | undefined;
}

/** Tras guardar: ofrece completar la tarea anfitriona o cerrar el ticket con su veredicto. */
export function DiscrepancyClosePrompt({
  saved,
  formHostKind,
  hostTaskId,
  ticketId,
  taskNumberLabel,
  onDone,
  onTicketStatusChanged,
}: DiscrepancyClosePromptProps) {
  const recordNumber = saved.discrepancy.number;

  if (formHostKind === "task" && hostTaskId) {
    return (
      <EnterpriseFormCompleteTaskModal
        open
        taskId={hostTaskId}
        taskNumber={taskNumberLabel}
        formCode="PF-FOR-291"
        recordNumber={recordNumber}
        defaultComment={`Completada tras investigación de discrepancia ${recordNumber}`}
        onClose={onDone}
        onSuccess={() => onTicketStatusChanged?.()}
      />
    );
  }

  return (
    <EnterpriseFormCloseTicketModal
      open
      ticketId={ticketId}
      formCode="PF-FOR-291"
      recordNumber={recordNumber}
      descriptionText="La investigación de discrepancia ha sido registrada exitosamente. Puedes dar por concluido y cerrar este ticket indicando el veredicto oficial y el comentario de resolución."
      defaultReason={`Cerrado tras completar investigación de discrepancia ${recordNumber}`}
      receiptDetail={`El ticket ha sido marcado como solucionado en base a ${recordNumber}.`}
      extraAlert={
        saved.discrepancy.hasSecurityFinding ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900 flex items-start gap-2">
            <AlertTriangle className="size-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              <strong>Atención:</strong> Esta discrepancia contiene un hallazgo de seguridad positivo reportado al área de Seguridad y Logística.
            </span>
          </div>
        ) : undefined
      }
      onClose={onDone}
      onSuccess={() => onTicketStatusChanged?.()}
      onTicketStatusChanged={onTicketStatusChanged}
    />
  );
}
