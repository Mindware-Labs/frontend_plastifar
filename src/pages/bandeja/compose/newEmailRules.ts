import { optionalRecipientFieldValidationItems, recipientFieldValidationItems } from "../../../lib/recipientValidation.ts";
import type { ValidationItem } from "../../../lib/validationItems";
import type { ComposerSendCelebrationPayload } from "../useComposerSendCelebration";

interface NewEmailFields {
  to: string;
  cc: string;
  bcc: string;
  subject: string;
  text: string;
}

/** Un correo nuevo necesita destinatario, asunto y cuerpo; las copias solo se validan si se escribieron. */
export function newEmailMissingItems({ to, cc, bcc, subject, text }: NewEmailFields): ValidationItem[] {
  const items: ValidationItem[] = [
    ...recipientFieldValidationItems(to, {
      id: "to",
      emptyLabel: "Falta el destinatario (Para)",
      emptyShort: "el destinatario (Para)",
    }),
    ...optionalRecipientFieldValidationItems(cc, { id: "cc", fieldLabel: "CC" }),
    ...optionalRecipientFieldValidationItems(bcc, { id: "bcc", fieldLabel: "CCO" }),
  ];
  if (!subject.trim()) items.push({ id: "subject", label: "Falta el asunto", short: "el asunto" });
  if (!text.trim()) items.push({ id: "body", label: "Falta el cuerpo del mensaje", short: "el mensaje" });
  return items;
}

/** Lo que muestra la confirmación de envío. */
export function newEmailCelebration(to: string, subject: string, attachmentsCount: number): ComposerSendCelebrationPayload {
  return {
    kind: "compose",
    title: "Correo enviado correctamente",
    detail: to.trim() || "Tu mensaje ya salió hacia el destinatario.",
    subject: subject.trim() || undefined,
    attachmentsCount: attachmentsCount > 0 ? attachmentsCount : undefined,
  };
}
