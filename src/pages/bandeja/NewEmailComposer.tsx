import { PenLine, X } from "lucide-react";
import { FormErrorNotice } from "../../components/ui/FormErrorNotice";
import { Button as PfButton } from "../../components/ui/Button";
import { LazyBlockEditor } from "../../components/ui/LazyBlockEditor";
import { useNoticeInset } from "../../context/useReceipts";
import { useSubmitHotkey } from "../../hooks/useSubmitHotkey";
import { CannedPicker } from "./CannedPicker";
import { useNewEmailComposer } from "./compose/useNewEmailComposer";
import { ComposerSendSuccessLayer } from "./ComposerSendSuccessLayer";
import { ComposerAttachButton, ComposerFileList } from "./detail/ComposerAttachments";
import { ComposerRecipientFields } from "./detail/ComposerRecipientFields";
import { SendValidationButton } from "./SendValidationButton";
import { fieldLabelClass } from "./toolbarStyles";

interface NewEmailComposerProps {
  onSent: () => void;
  onCancel: () => void;
  /** Salida del panel en BandejaPage (animación de cierre tras enviar). */
  panelExiting?: boolean;
}

/** Correo nuevo en el panel de lectura; acepta archivos soltados encima y celebra el envío antes de cerrarse. */
export function NewEmailComposer({ onSent, onCancel, panelExiting = false }: NewEmailComposerProps) {
  const { recipients, inputRefs, subjectRef, containerRef, content, attachments, ...composer } = useNewEmailComposer(onSent);
  const success = composer.successPayload;

  useNoticeInset(44);

  // Solo con el foco en el editor, como antes: un Ctrl/⌘ + Enter suelto no envía el correo.
  const editorRef = useSubmitHotkey<HTMLDivElement>(
    () => {
      if (composer.ready) composer.send();
    },
    { scope: "focus" },
  );

  return (
    <div
      ref={containerRef}
      className="relative flex h-full w-full flex-1 min-h-0 flex-col overflow-hidden bg-white"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        attachments.add(Array.from(event.dataTransfer.files));
      }}
    >
      {success ? (
        <ComposerSendSuccessLayer
          kind={success.kind}
          title={success.title}
          detail={success.detail}
          subject={success.subject}
          attachmentsCount={success.attachmentsCount}
          exiting={composer.celebrationExiting || (composer.sendHeld && panelExiting)}
          fillPanel
        />
      ) : (
        <>
          <div className="flex shrink-0 items-center gap-2 border-b border-zinc-100 bg-zinc-50/40 px-4 py-2 max-sm:py-1.5">
            <PenLine className="h-3.5 w-3.5 shrink-0 text-brand-red" />
            <span className="text-[12.5px] font-semibold text-zinc-900">Correo nuevo</span>
            <button
              type="button"
              onClick={onCancel}
              aria-label="Descartar el correo"
              title="Descartar el correo"
              className="ml-auto flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-zinc-400 outline-none transition-colors hover:bg-zinc-100 hover:text-zinc-700 focus-visible:ring-2 focus-visible:ring-zinc-400/20 cursor-pointer max-sm:-mr-2 max-sm:size-11 max-sm:rounded-full"
            >
              <X className="h-3.5 w-3.5 max-sm:size-5" />
            </button>
          </div>

          <ComposerRecipientFields recipients={recipients} inputRefs={inputRefs} editableTo />

          <div className="flex shrink-0 items-center gap-3 border-b border-zinc-100 px-4 py-1.5 transition-colors focus-within:bg-zinc-50/50 max-sm:min-h-12 max-sm:py-1">
            <span className={fieldLabelClass}>Asunto</span>
            <input
              ref={subjectRef}
              value={content.subject}
              onChange={(event) => content.setSubject(event.target.value)}
              placeholder="De qué se trata"
              className="min-w-0 flex-1 bg-transparent text-[12.5px] font-medium text-zinc-900 outline-none placeholder:font-normal placeholder:text-zinc-400"
            />
          </div>

          <div
            ref={editorRef}
            className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden no-scrollbar"
          >
            <LazyBlockEditor
              key={content.editorKey}
              initialContent={content.initialBlocks}
              onChange={content.setBlocks}
              placeholder="Escribe el mensaje…"
            />
          </div>

          <ComposerFileList files={attachments.files} onRemove={attachments.remove} variant="compose" />

          {composer.error && (
            <div className="shrink-0 px-4 py-2">
              <FormErrorNotice message={composer.error} />
            </div>
          )}

          <div className="flex shrink-0 items-center gap-2 border-t border-zinc-100 px-4 py-2.5 bg-zinc-50/30 max-sm:gap-2.5 max-sm:pb-[calc(0.625rem+env(safe-area-inset-bottom))]">
            <ComposerAttachButton
              justAttached={attachments.justAttached}
              exiting={attachments.attachedExiting}
              onFiles={attachments.add}
            />
            <CannedPicker onPick={content.insertCanned} variableContext={content.cannedContext} iconOnlyOnPhone />
            <span className="truncate text-[11px] font-medium text-zinc-400 max-sm:hidden">Sale de la casilla de soporte.</span>

            <div className="ml-auto flex shrink-0 gap-2">
              {/* En teléfono la X de arriba ya descarta el correo. */}
              <PfButton variant="ghost" size="sm" className="h-8 px-3 max-sm:hidden" onClick={onCancel}>
                Descartar
              </PfButton>
              <SendValidationButton
                ready={composer.ready && !composer.isCelebrating}
                sending={composer.sending}
                missingItems={composer.missing}
                onSend={composer.send}
                onFocusField={composer.focusField}
                size="md"
              />
            </div>
          </div>
        </>
      )}
      {composer.sensitiveDialog}
    </div>
  );
}
