import { EnterpriseFormCloseTicketModal } from "../../../components/app/EnterpriseFormCloseTicketModal";
import { EnterpriseFormCompleteTaskModal } from "../../../components/app/EnterpriseFormCompleteTaskModal";
import { Button } from "../../../components/ui/Button";
import { Modal } from "../../../components/ui/Modal";
import { WITHDRAWAL_FORM_CONTROL } from "../../../lib/withdrawals";
import type { WithdrawalDetail } from "../../../types/withdrawals";

interface WithdrawalExitConfirmProps {
  onDiscard: () => void;
  onKeepEditing: () => void;
  onSaveDraft: () => void;
}

/** Al salir con cambios sin guardar: descartar, seguir o guardar borrador. */
export function WithdrawalExitConfirm({ onDiscard, onKeepEditing, onSaveDraft }: WithdrawalExitConfirmProps) {
  return (
    <Modal
      title="¿Salir del formulario?"
      onClose={onKeepEditing}
      size="sm"
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <Button type="button" variant="secondary" onClick={onDiscard}>
            Descartar
          </Button>
          <div className="flex items-center gap-2">
            <Button type="button" variant="secondary" onClick={onKeepEditing}>
              Seguir editando
            </Button>
            <Button type="button" onClick={onSaveDraft}>
              Guardar borrador
            </Button>
          </div>
        </div>
      }
    >
      <p className="text-[13px] text-zinc-600">
        Tienes datos en progreso en esta solicitud PF-FOR-068. Puedes guardar un borrador para continuar más tarde o
        descartar los cambios.
      </p>
    </Modal>
  );
}

interface WithdrawalHostClosePromptProps {
  completed: WithdrawalDetail;
  formHostKind: "ticket" | "task";
  hostTaskId?: number;
  taskNumber: string;
  ticketId: number;
  /** Se cierre o no el caso, el formulario termina con la solicitud guardada. */
  onDone: () => void;
  onTicketStatusChanged?: () => void;
}

/** Tras emitir: ofrece completar la tarea o cerrar el ticket anfitrión. */
export function WithdrawalHostClosePrompt({
  completed,
  formHostKind,
  hostTaskId,
  taskNumber,
  ticketId,
  onDone,
  onTicketStatusChanged,
}: WithdrawalHostClosePromptProps) {
  const code = WITHDRAWAL_FORM_CONTROL.code;
  const number = completed.withdrawal.number;

  if (formHostKind === "task" && hostTaskId) {
    return (
      <EnterpriseFormCompleteTaskModal
        open
        taskId={hostTaskId}
        taskNumber={taskNumber}
        formCode={code}
        recordNumber={number}
        defaultComment={`Completada tras registrar solicitud de retiro ${code} · ${number}`}
        onClose={onDone}
        onSuccess={() => onTicketStatusChanged?.()}
      />
    );
  }

  return (
    <EnterpriseFormCloseTicketModal
      open
      ticketId={ticketId}
      formCode={code}
      recordNumber={number}
      descriptionText="La solicitud de retiro ha sido registrada exitosamente. Puedes dar por concluido y cerrar este ticket indicando el veredicto oficial y el comentario de resolución."
      defaultReason={`Cerrado tras registrar solicitud de retiro ${code} · ${number}`}
      receiptDetail={`El ticket quedó solucionado tras el retiro ${number}.`}
      onClose={onDone}
      onSuccess={() => onTicketStatusChanged?.()}
      onTicketStatusChanged={onTicketStatusChanged}
    />
  );
}
