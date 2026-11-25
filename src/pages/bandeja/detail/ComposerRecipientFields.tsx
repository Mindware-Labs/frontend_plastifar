import { X } from "lucide-react";
import type { RefObject } from "react";
import { hasInvalidRecipients } from "../../../lib/recipientValidation";
import { ComposerFieldMotionRow } from "../ComposerFieldMotionRow";
import { RecipientInput } from "../RecipientInput";
import { fieldCloseClass, fieldLabelClass, fieldToggleClass } from "../toolbarStyles";
import type { EmailReplyComposer } from "./useEmailReplyComposer";

type Recipients = Omit<EmailReplyComposer["recipients"], "inputRefs">;

interface ComposerRecipientFieldsProps {
  recipients: Recipients;
  inputRefs: Record<"to" | "cc" | "bcc", RefObject<HTMLInputElement | null>>;
  /** «Para» se escribe (reenvío o correo nuevo); si no, va fijo al remitente. */
  editableTo: boolean;
  /** Remitente al que va la respuesta. */
  replyTo?: string;
  /** Quienes ya estaban en el hilo, para «Todos». */
  replyAll?: string[];
}

const RECIPIENTS_PLACEHOLDER = "correo@dominio.com, otro@dominio.com";

/** «Para» (fijo al responder, editable al reenviar o en un correo nuevo) y las copias CC y CCO, que se abren a demanda. */
export function ComposerRecipientFields({
  recipients,
  inputRefs,
  editableTo,
  replyTo,
  replyAll = [],
}: ComposerRecipientFieldsProps) {
  return (
    <>
      <div className="flex shrink-0 items-center gap-3 border-b border-zinc-100 px-4 py-1.5 transition-colors focus-within:bg-zinc-50/50 max-sm:min-h-12 max-sm:flex-wrap max-sm:py-1">
        <span className={fieldLabelClass}>Para</span>
        {editableTo ? (
          <RecipientInput
            inputRef={inputRefs.to}
            value={recipients.forwardTo}
            onChange={recipients.setForwardTo}
            invalid={hasInvalidRecipients(recipients.forwardTo)}
            placeholder={RECIPIENTS_PLACEHOLDER}
            autoFocus
          />
        ) : (
          <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-zinc-900 max-sm:text-[14px]">{replyTo}</span>
        )}
        {/* En teléfono las copias bajan a su propia línea: el destinatario se ve entero, no cortado. */}
        <div className="contents max-sm:flex max-sm:basis-full max-sm:items-center max-sm:gap-2 max-sm:pb-1.5 max-sm:pl-[3.75rem] max-sm:empty:hidden">
          {!editableTo && !recipients.ccOpen && replyAll.length > 0 && (
            <button
              type="button"
              onClick={() => recipients.copyEveryone(replyAll)}
              title="Copiar a todos los de la conversación"
              className={fieldToggleClass}
            >
              Todos
            </button>
          )}
          {!recipients.ccOpen && (
            <button type="button" onClick={recipients.openCc} title="Agregar copia" className={fieldToggleClass}>
              CC
            </button>
          )}
          {!recipients.bccOpen && (
            <button type="button" onClick={recipients.openBcc} title="Agregar copia oculta" className={fieldToggleClass}>
              CCO
            </button>
          )}
        </div>
      </div>

      <ComposerFieldMotionRow open={recipients.ccOpen} phase={recipients.ccPhase}>
        <span className={fieldLabelClass}>CC</span>
        <RecipientInput
          inputRef={inputRefs.cc}
          value={recipients.cc}
          onChange={recipients.setCc}
          invalid={hasInvalidRecipients(recipients.cc)}
          placeholder={RECIPIENTS_PLACEHOLDER}
        />
        <button
          type="button"
          onClick={recipients.removeCc}
          aria-label="Quitar la copia"
          title="Quitar la copia"
          className={fieldCloseClass}
        >
          <X className="h-3 w-3 max-sm:size-4" />
        </button>
      </ComposerFieldMotionRow>

      <ComposerFieldMotionRow open={recipients.bccOpen} phase={recipients.bccPhase}>
        <span className={fieldLabelClass}>CCO</span>
        <RecipientInput
          inputRef={inputRefs.bcc}
          value={recipients.bcc}
          onChange={recipients.setBcc}
          invalid={hasInvalidRecipients(recipients.bcc)}
          placeholder="Nadie más ve a quién va esta copia"
        />
        <button
          type="button"
          onClick={recipients.removeBcc}
          aria-label="Quitar la copia oculta"
          title="Quitar la copia oculta"
          className={fieldCloseClass}
        >
          <X className="h-3 w-3 max-sm:size-4" />
        </button>
      </ComposerFieldMotionRow>
    </>
  );
}
