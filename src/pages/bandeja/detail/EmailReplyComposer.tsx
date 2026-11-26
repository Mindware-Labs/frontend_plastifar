import { CornerUpLeft, Forward, X } from "lucide-react";
import type { ComponentProps } from "react";
import { Alert } from "../../../components/ui/Alert";
import { Button as PfButton } from "../../../components/ui/Button";
import { LazyBlockEditor } from "../../../components/ui/LazyBlockEditor";
import { useNoticeInset } from "../../../context/useReceipts";
import { useSubmitHotkey } from "../../../hooks/useSubmitHotkey";
import type { EmailDetailResponse } from "../../../types/api";
import { CannedPicker } from "../CannedPicker";
import { SendValidationButton } from "../SendValidationButton";
import { ComposerAttachButton, ComposerFileList } from "./ComposerAttachments";
import { ComposerRecipientFields } from "./ComposerRecipientFields";
import { composerSubject, MAX_FILES } from "./replyComposerRules";
import type { EmailReplyComposer as Composer } from "./useEmailReplyComposer";

interface EmailReplyComposerProps {
  composer: Omit<Composer, "recipients" | "inputRefs" | "setPanelNode">;
  recipients: ComponentProps<typeof ComposerRecipientFields>["recipients"];
  inputRefs: ComponentProps<typeof ComposerRecipientFields>["inputRefs"];
  /** Nodo del panel: lo usan la animación de entrada/salida y el foco del editor. */
  panelRef: Composer["setPanelNode"];
  email: EmailDetailResponse;
  replyAll: string[];
}

/** Su único trabajo es existir: mientras el editor está abierto, el recibo se corre hacia arriba. */
function ComposerInset() {
  useNoticeInset(44);
  return null;
}

/** Panel que tapa el cuerpo del correo para responder o reenviar; acepta archivos soltados encima. */
export function EmailReplyComposer({ composer, recipients, inputRefs, panelRef, email, replyAll }: EmailReplyComposerProps) {
  const isForward = composer.mode === "forward";
  const { content, attachments } = composer;

  // Solo con el foco en el editor, como antes: un Ctrl/⌘ + Enter suelto no envía el correo.
  const editorRef = useSubmitHotkey<HTMLDivElement>(
    () => {
      if (composer.ready) composer.send();
    },
    { scope: "focus" },
  );

  return (
    <div
      ref={panelRef}
      aria-hidden={composer.panelExiting}
      className={`absolute inset-0 z-20 flex flex-col bg-white ${composer.panelExiting ? "pointer-events-none" : ""}`}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        attachments.add(Array.from(event.dataTransfer.files));
      }}
    >
      <div className="flex shrink-0 items-center gap-2 border-b border-zinc-100 bg-zinc-50/40 px-4 py-2 max-sm:py-1.5">
        {isForward ? (
          <Forward className="h-3.5 w-3.5 shrink-0 text-brand-red" />
        ) : (
          <CornerUpLeft className="h-3.5 w-3.5 shrink-0 text-brand-red" />
        )}
        <span className="shrink-0 text-[12.5px] font-semibold text-zinc-900">{isForward ? "Reenviar" : "Responder"}</span>
        <span className="truncate text-[11.5px] text-zinc-500">{composerSubject(email.subject, composer.mode) ?? "(sin asunto)"}</span>
        <button
          type="button"
          onClick={composer.close}
          aria-label="Cerrar el editor"
          title="Cerrar el editor"
          className="ml-auto flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-zinc-400 outline-none transition-colors hover:bg-zinc-100 hover:text-zinc-700 focus-visible:ring-2 focus-visible:ring-zinc-400/20 cursor-pointer max-sm:-mr-2 max-sm:size-11 max-sm:rounded-full"
        >
          <X className="h-3.5 w-3.5 max-sm:size-5" />
        </button>
      </div>

      <ComposerRecipientFields
        recipients={recipients}
        inputRefs={inputRefs}
        editableTo={isForward}
        replyTo={email.fromEmail}
        replyAll={replyAll}
      />

      {isForward && email.attachments.length > 0 && (
        <label className="flex shrink-0 cursor-pointer items-center gap-2 border-b border-zinc-100 bg-zinc-50/40 px-4 py-1.5 text-[12px] font-medium text-zinc-700 max-sm:min-h-12 max-sm:gap-3 max-sm:text-[13.5px]">
          <input
            type="checkbox"
            checked={composer.includeAttachments}
            onChange={(event) => composer.setIncludeAttachments(event.target.checked)}
            className="h-3.5 w-3.5 accent-brand-red rounded max-sm:size-5"
          />
          Incluir {email.attachments.length === 1 ? "el adjunto original" : `los ${email.attachments.length} adjuntos originales`}
        </label>
      )}

      <div
        ref={editorRef}
        className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden no-scrollbar"
      >
        <LazyBlockEditor
          key={content.editorKey}
          initialContent={content.initialBlocks}
          onChange={content.setBlocks}
          placeholder={isForward ? "Comentario opcional…" : "Escribe la respuesta…"}
        />
      </div>

      <ComposerFileList files={attachments.files} onRemove={attachments.remove} />

      {composer.error && (
        <div className="shrink-0 px-4 pb-2 pt-2">
          <Alert variant="error">{composer.error}</Alert>
        </div>
      )}

      <ComposerInset />
      <div className="flex shrink-0 items-center gap-2 border-t border-zinc-100 px-4 py-2.5 bg-zinc-50/30 max-sm:gap-2.5 max-sm:pb-[calc(0.625rem+env(safe-area-inset-bottom))]">
        <ComposerAttachButton justAttached={attachments.justAttached} exiting={attachments.attachedExiting} onFiles={attachments.add} />
        <CannedPicker onPick={content.insertCanned} variableContext={content.cannedContext} iconOnlyOnPhone />
        <span className="truncate text-[11px] font-medium text-zinc-400 max-sm:hidden">
          Hasta {MAX_FILES} archivos, 10 MB · también puedes soltarlos aquí
        </span>

        <div className="ml-auto flex shrink-0 gap-2">
          {/* En teléfono la X de arriba ya cierra el editor: una sola fila basta y sobra sitio para escribir. */}
          <PfButton variant="ghost" size="sm" className="h-8 px-3 max-sm:hidden" onClick={composer.close}>
            Cancelar
          </PfButton>
          <SendValidationButton
            ready={composer.ready && !composer.isCelebrating}
            sending={composer.sending}
            missingItems={composer.missing}
            onSend={composer.send}
            onFocusField={composer.focusField}
          />
        </div>
      </div>
    </div>
  );
}
