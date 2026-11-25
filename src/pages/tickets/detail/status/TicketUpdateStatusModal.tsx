import { Modal } from "../../../../components/ui/Modal";
import type { TicketDetailResponse } from "../../../../types/api";
import { CommentStep } from "./CommentStep";
import { StatusChoiceStep } from "./StatusChoiceStep";
import { TicketStatusUpdateCelebration } from "./TicketStatusUpdateCelebration";
import { TicketUpdateStepNav } from "./TicketUpdateStepNav";
import { UpdateStatusFooter } from "./UpdateStatusFooter";
import { getUpdateStatusCopy } from "./updateStatusFlow";
import { useTicketStatusUpdate } from "./useTicketStatusUpdate";
import { VerdictStep } from "./VerdictStep";

interface TicketUpdateStatusModalProps {
  ticket: Pick<TicketDetailResponse, "id" | "number" | "status" | "subject">;
  openTasksCount: number;
  recipientEmail: string | null;
  onClose: () => void;
  refreshTicket: () => Promise<void>;
}

/** Diálogo «Actualizar ticket»: 3 pasos para completar con veredicto y 2 para el resto de transiciones. */
export function TicketUpdateStatusModal({
  ticket,
  openTasksCount,
  recipientEmail,
  onClose,
  refreshTicket,
}: TicketUpdateStatusModalProps) {
  const flow = useTicketStatusUpdate({ ticket, openTasksCount, onClose, refreshTicket });
  const copy = getUpdateStatusCopy(flow.category, flow.step, flow.success);
  const isVerdict = flow.category === "veredicto";

  return (
    <Modal
      touchFields
      settle={flow.settle}
      eyebrow={copy.eyebrowStep ? `${ticket.number} · ${copy.eyebrowStep}` : undefined}
      title={copy.title}
      description={copy.description}
      maxWidth="max-w-lg"
      isExiting={flow.isExiting}
      onRequestClose={() => {
        if (!flow.transitioning) flow.requestDismiss();
      }}
      onClose={flow.finalize}
      footer={<UpdateStatusFooter flow={flow} />}
    >
      <div className={`relative overflow-hidden ${flow.showCelebration ? "min-h-[min(360px,52vh)]" : ""}`}>
        <div
          className={`transition-[opacity,transform,filter] duration-[380ms] ease-plf-spring motion-reduce:transition-none ${
            flow.showCelebration
              ? "pointer-events-none absolute inset-0 opacity-0 scale-[0.985] blur-[1.5px] motion-reduce:blur-none motion-reduce:scale-100"
              : "relative opacity-100"
          }`}
        >
          <div>
            <TicketUpdateStepNav
              updateCategory={flow.category}
              updateStep={flow.step}
              onStepClick={flow.jumpToStep}
              onContinueFromStep1={flow.continueFromStep1}
              onContinueToStep3={flow.continueToStep3}
            />

            <div
              key={`status-step-${flow.step}`}
              className={flow.direction === "forward" ? "animate-plf-step-forward" : "animate-plf-step-backward"}
            >
              {flow.step === 1 && (
                <StatusChoiceStep
                  options={flow.availableTransitions}
                  selected={flow.targetStatus}
                  onSelect={flow.selectTarget}
                  onSelectAndContinue={flow.selectTargetAndContinue}
                />
              )}
              {flow.step === 2 && isVerdict && (
                <VerdictStep flow={flow} recipientEmail={recipientEmail} ticketSubject={ticket.subject} />
              )}
              {((flow.step === 3 && isVerdict) || (flow.step === 2 && !isVerdict)) && (
                <CommentStep flow={flow} recipientEmail={recipientEmail} ticketSubject={ticket.subject} />
              )}
            </div>
          </div>
        </div>
        {flow.showCelebration ? (
          <TicketStatusUpdateCelebration
            category={flow.category}
            recipientEmail={recipientEmail}
            ticketSubject={ticket.subject}
            notifyClient={flow.notifyClient}
            verdictAttachmentsCount={flow.verdictAttachments.length}
            exiting={flow.celebrationExiting}
          />
        ) : null}
      </div>
    </Modal>
  );
}
