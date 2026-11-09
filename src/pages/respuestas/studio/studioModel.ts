import { templateToReadablePlain } from "../../../lib/cannedVariables";
import { formatCannedBody, formatCannedTitle } from "../cannedHelpers";

export const TITLE_MAX_LENGTH = 100;
export const SUBJECT_MAX_LENGTH = 120;
export const BODY_MAX_LENGTH = 20000;

/** Palabras y caracteres sobre el texto legible (sin contar llaves internas). */
export function computeBodyStats(body: string) {
  const readable = templateToReadablePlain(body);
  const trimmed = readable.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const chars = readable.length;
  return { words, chars };
}

export type StudioFormCheck =
  | { ok: true; finalTitle: string; finalBody: string }
  | { ok: false; error: string; focus?: "title" | "body" };

/** Valida el formulario en el orden del guardado y devuelve título y cuerpo finales. */
export function validateStudioForm(
  title: string,
  body: string,
  suggestedSubject: string,
  categoryName: string,
): StudioFormCheck {
  const cleanTitle = title.trim();
  const cleanBody = body.trim();
  const cleanSubject = suggestedSubject.trim();

  if (!cleanTitle) {
    return { ok: false, error: "Ingresa un nombre o título para identificar la respuesta.", focus: "title" };
  }
  if (cleanTitle.length > 100) {
    return { ok: false, error: "El título no puede exceder 100 caracteres." };
  }
  if (!cleanBody) {
    return { ok: false, error: "Escribe el cuerpo del correo de la plantilla.", focus: "body" };
  }
  if (cleanBody.length > 20000) {
    return { ok: false, error: "El texto es demasiado largo." };
  }

  const finalTitle = formatCannedTitle(cleanTitle, categoryName);
  const finalBody = formatCannedBody(cleanBody, cleanSubject);

  if (finalTitle.length > 120) {
    return { ok: false, error: "El nombre combinado con la categoría supera los 120 caracteres." };
  }

  return { ok: true, finalTitle, finalBody };
}

/** Texto del asunto que muestra la vista previa. */
export function previewSubjectText(suggestedSubject: string, title: string) {
  return suggestedSubject.trim() || title.trim() || "Sin asunto especificado";
}

/** Párrafos del cuerpo para la vista previa. */
export function splitBodyParagraphs(body: string) {
  return body.split(/\n{2,}/);
}
