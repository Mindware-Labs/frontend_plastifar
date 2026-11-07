import { TextAreaField } from "../../../../components/ui/Field";
import { NotifyClientField } from "./NotifyClientField";
import type { TicketStatusUpdateFlow } from "./useTicketStatusUpdate";
import { COMMENT_FIELD_ID, reasonFieldCopy } from "./updateStatusFlow";
import { VerdictEvidenceDropzone } from "./VerdictEvidenceDropzone";

export const CONFIRM_FORM_ID = "update-status-form";

interface CommentStepProps {
  flow: TicketStatusUpdateFlow;
  recipientEmail: string | null;
  ticketSubject: string | undefined;
}

/** Último paso: comentario obligatorio y, según la transición, evidencias o aviso al cliente. */
export function CommentStep({ flow, recipientEmail, ticketSubject }: CommentStepProps) {
  const isVerdict = flow.category === "veredicto";
  const copy = isVerdict
    ? { label: "Comentario de cierre", placeholder: "Explica el veredicto y las conclusiones de la reclamación…" }
    : reasonFieldCopy(flow.category);
  const showError = Boolean(flow.error) && !flow.comment.trim();

  return (
    <form id={CONFIRM_FORM_ID} onSubmit={flow.confirm} className={isVerdict ? "space-y-4" : "space-y-3"}>
      <TextAreaField
        id={COMMENT_FIELD_ID}
        label={copy.label}
        required
        autoGrow
        autoFocus
        value={flow.comment}
        onChange={(event) => flow.setComment(event.target.value)}
        onKeyDown={(event) => {
          if (!(event.metaKey || event.ctrlKey) || event.key !== "Enter") return;
          event.preventDefault();
          // El cierre con veredicto deja que confirm valide; el resto solo envía si ya está completo.
          if (isVerdict || (flow.missing.reason.length === 0 && !flow.transitioning)) void flow.confirm();
        }}
        placeholder={copy.placeholder}
        className={`text-[12.5px] py-2 leading-relaxed shadow-2xs ${
          showError ? "border-brand-red ring-3 ring-brand-red/10 focus:border-brand-red" : ""
        }`}
      />

      {isVerdict && <VerdictEvidenceDropzone flow={flow} />}

      {flow.category === "cancelar" && (
        <NotifyClientField
          checked={flow.notifyClient}
          onChange={flow.setNotifyClient}
          recipientEmail={recipientEmail}
          ticketSubject={ticketSubject}
        />
      )}
    </form>
  );
}
