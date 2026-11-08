import { useState } from "react";
import { useUploadFeedback } from "../../../hooks/useUploadFeedback";
import { attachmentBatchError } from "./replyComposerRules";

/** Archivos adjuntos al correo (respuesta, reenvío o nuevo), con tope de cantidad y tamaño; `onError` recibe el aviso o null. */
export function useReplyAttachments(onError: (message: string | null) => void) {
  const [files, setFiles] = useState<File[]>([]);
  const feedback = useUploadFeedback({ duration: 2200, exitDuration: 360 });

  const add = (incoming: File[]) => {
    if (incoming.length === 0) return;
    const problem = attachmentBatchError(files, incoming);
    onError(problem);
    if (problem) return;
    setFiles([...files, ...incoming]);
    feedback.trigger();
  };

  return {
    files,
    add,
    remove: (position: number) => setFiles(files.filter((_, at) => at !== position)),
    reset: () => setFiles([]),
    justAttached: feedback.isShowing,
    attachedExiting: feedback.isExiting,
  };
}
