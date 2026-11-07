export const MAX_SINGLE_ATTACHMENT = 10 * 1024 * 1024;
export const MAX_TOTAL_ATTACHMENTS = 25 * 1024 * 1024;

type SizedFile = Pick<File, "name" | "size">;

/** Valida un lote nuevo de adjuntos contra el limite individual y el total acumulado. */
export function validateAttachments(chosen: readonly SizedFile[], existing: readonly SizedFile[]): string | null {
  const oversized = chosen.find((f) => f.size > MAX_SINGLE_ATTACHMENT);
  if (oversized) return `El archivo "${oversized.name}" supera el límite individual de 10 MB.`;

  const currentTotal = existing.reduce((acc, f) => acc + f.size, 0);
  const newTotal = chosen.reduce((acc, f) => acc + f.size, 0);
  if (currentTotal + newTotal > MAX_TOTAL_ATTACHMENTS) {
    return "El total de los adjuntos excede los 25 MB permitidos por mensaje.";
  }
  return null;
}
