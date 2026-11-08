import { EnterpriseFormCloseTicketModal } from "../../../components/app/EnterpriseFormCloseTicketModal";
import { EnterpriseFormCompleteTaskModal } from "../../../components/app/EnterpriseFormCompleteTaskModal";
import type { CorrectiveActionSheet } from "../../../types/quality";
import { hcaSheetCode } from "./hcaFormValues";

interface HcaClosePromptProps {
  saved: CorrectiveActionSheet;
  formHostKind: "ticket" | "task";
  hostTaskId: number | undefined;
  ticketId: number;
  fixedTicketLabel: string | undefined;
  onDone: () => void;
  onTicketStatusChanged: (() => void) | undefined;
}

/** Tras guardar: ofrece completar la tarea anfitriona o cerrar el ticket con su veredicto. */
export function HcaClosePrompt({
  saved,
  formHostKind,
  hostTaskId,
  ticketId,
  fixedTicketLabel,
  onDone,
  onTicketStatusChanged,
}: HcaClosePromptProps) {
  const sheetCode = hcaSheetCode(saved.number);

  if (formHostKind === "task" && hostTaskId) {
    return (
      <EnterpriseFormCompleteTaskModal
        open
        taskId={hostTaskId}
        taskNumber={fixedTicketLabel?.split(" · ")[0]?.trim() ?? fixedTicketLabel?.split(" ")[0] ?? "Tarea"}
        formCode="PF-FOR-109"
        recordNumber={sheetCode}
        defaultComment={`Completada tras registrar ${sheetCode}`}
        onClose={onDone}
        onSuccess={() => onTicketStatusChanged?.()}
      />
    );
  }

  return (
    <EnterpriseFormCloseTicketModal
      open
      ticketId={ticketId}
      formCode="PF-FOR-109"
      recordNumber={sheetCode}
      descriptionText="La HCA ha sido registrada exitosamente. Puedes dar por concluido y cerrar este ticket indicando el veredicto oficial y el comentario de resolución."
      defaultReason={`Cerrado tras completar ${sheetCode}`}
      receiptDetail={`El ticket ha sido marcado como solucionado en base a ${sheetCode}.`}
      onClose={onDone}
      onSuccess={() => onTicketStatusChanged?.()}
      onTicketStatusChanged={onTicketStatusChanged}
    />
  );
}
