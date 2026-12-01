import type { PlanItemAttachment } from "../types/quality";

const MB = 1024 * 1024;
/** Espejo de AttachmentPolicy en el servidor. */
export const MAX_EVIDENCE_FILE_BYTES = 10 * MB;
export const MAX_EVIDENCE_VIDEO_BYTES = 100 * MB;

export const EVIDENCE_ACCEPT =
  ".png,.jpg,.jpeg,.gif,.webp,.mp4,.mov,.webm,.pdf,.txt,.csv,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.rar,.7z";

type NamedFile = Pick<PlanItemAttachment, "fileName" | "contentType">;

export const isEvidenceVideo = (file: NamedFile) =>
  file.contentType.startsWith("video/") || /\.(mp4|mov|webm)$/i.test(file.fileName);

/** Fotos que se pueden dibujar en el PDF y el Excel. */
export const isEvidencePhoto = (file: NamedFile) => /^image\/(png|jpe?g|gif|webp)$/i.test(file.contentType);

/** Por qué el servidor rechazaría alguno de los archivos elegidos; null si todos sirven. */
export function evidenceFileProblem(files: readonly Pick<File, "name" | "size">[]): string | null {
  const allowed = EVIDENCE_ACCEPT.split(",");
  for (const file of files) {
    const extension = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
    if (!allowed.includes(extension)) return `«${file.name}»: ese tipo de archivo no se admite.`;
    if (file.size === 0) return `«${file.name}» está vacío.`;
    const max = /^\.(mp4|mov|webm)$/.test(extension) ? MAX_EVIDENCE_VIDEO_BYTES : MAX_EVIDENCE_FILE_BYTES;
    if (file.size > max) return `«${file.name}» supera el máximo de ${max / MB} MB.`;
  }
  return null;
}
