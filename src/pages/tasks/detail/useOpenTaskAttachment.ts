import { tasksApi } from "../../../api/tasks";
import { useReceipts } from "../../../context/useReceipts";

/** Abre un adjunto de la tarea en otra pestaña con un enlace firmado; si falla, lo avisa. */
export function useOpenTaskAttachment(taskId: number | undefined) {
  const receipts = useReceipts();

  return async (attachmentId: number, download = false) => {
    if (taskId === undefined) return;
    try {
      const link = await tasksApi.attachmentLink(taskId, attachmentId, download);
      window.open(link.url, "_blank", "noopener,noreferrer");
    } catch (err) {
      receipts.failed({
        action: "abrir-adjunto",
        title: "Error al abrir archivo",
        detail: err instanceof Error ? err.message : "No se pudo generar el enlace de descarga.",
      });
    }
  };
}
