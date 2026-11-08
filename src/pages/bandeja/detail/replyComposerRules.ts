import { optionalRecipientFieldValidationItems, recipientFieldValidationItems } from "../../../lib/recipientValidation.ts";
import type { ValidationItem } from "../../../lib/validationItems";

export type ComposerMode = "reply" | "forward";

export const MAX_FILES = 5;
export const MAX_TOTAL_BYTES = 10 * 1024 * 1024;

/** Motivo por el que no se pueden sumar más adjuntos, o null si caben. */
export function attachmentBatchError(current: readonly { size: number }[], incoming: readonly { size: number }[]): string | null {
  const merged = [...current, ...incoming];
  if (merged.length > MAX_FILES) return `No se pueden adjuntar más de ${MAX_FILES} archivos.`;
  if (merged.reduce((sum, file) => sum + file.size, 0) > MAX_TOTAL_BYTES) return "Los adjuntos superan los 10 MB en total.";
  return null;
}

interface MissingInput {
  mode: ComposerMode;
  forwardTo: string;
  cc: string;
  bcc: string;
  text: string;
}

/** Al reenviar el comentario es opcional: lo que no puede faltar es a quién va; al responder, el mensaje. */
export function replyMissingItems({ mode, forwardTo, cc, bcc, text }: MissingInput): ValidationItem[] {
  const items: ValidationItem[] = [];
  if (mode === "forward") {
    items.push(
      ...recipientFieldValidationItems(forwardTo, {
        id: "to",
        emptyLabel: "Falta el destinatario (Para)",
        emptyShort: "el destinatario (Para)",
      }),
    );
  }
  items.push(...optionalRecipientFieldValidationItems(cc, { id: "cc", fieldLabel: "CC" }));
  items.push(...optionalRecipientFieldValidationItems(bcc, { id: "bcc", fieldLabel: "CCO" }));
  if (mode === "reply" && text.trim() === "") {
    items.push({ id: "body", label: "Falta escribir el mensaje de respuesta", short: "el mensaje de respuesta" });
  }
  return items;
}

/** «Re: asunto» o «Fwd: asunto»; undefined sin asunto. */
export function composerSubject(subject: string | null | undefined, mode: ComposerMode): string | undefined {
  return subject ? `${mode === "forward" ? "Fwd" : "Re"}: ${subject}` : undefined;
}

/** En cola el proveedor no respondió y saldrá solo: conviene decirlo en vez de «enviado». */
export function sendReceiptCopy(queued: boolean, mode: ComposerMode, recipient: string): { title: string; detail: string } {
  if (queued) return { title: "Guardado en la cola de salida", detail: "El proveedor no respondió; se reintentará solo" };
  return mode === "forward"
    ? { title: "Correo reenviado correctamente", detail: recipient }
    : { title: "Respuesta enviada correctamente", detail: recipient };
}
