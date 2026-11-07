import { useCallback, useRef, useState } from "react";
import type { TicketTaskCommentResponse, TicketTaskResponse } from "../../../types/api";
import type { TaskCommentsAsideHandle } from "../TaskCommentsAside";

export interface LatestTaskComment {
  taskId: number;
  comment: TicketTaskCommentResponse;
}

/** Panel lateral de comentarios de una tarea: cuál está abierta y el último comentario añadido. */
export function useTaskCommentsPanel() {
  const [activeTask, setActiveTask] = useState<TicketTaskResponse | null>(null);
  const [latestAddedComment, setLatestAddedComment] = useState<LatestTaskComment | null>(null);
  const asideRef = useRef<TaskCommentsAsideHandle>(null);

  // Pulsar la misma tarea pide al panel que se cierre con su animación en lugar de desmontarlo de golpe.
  const toggle = useCallback((task: TicketTaskResponse) => {
    setActiveTask((prev) => {
      if (prev?.id === task.id) {
        if (asideRef.current) {
          asideRef.current.requestClose();
          return prev;
        }
        return null;
      }
      return task;
    });
  }, []);

  const close = useCallback(() => setActiveTask(null), []);

  const addComment = useCallback((taskId: number, comment: TicketTaskCommentResponse) => {
    setActiveTask((prev) => (prev && prev.id === taskId ? { ...prev, comments: [...prev.comments, comment] } : prev));
    setLatestAddedComment({ taskId, comment });
  }, []);

  return { activeTask, latestAddedComment, asideRef, toggle, close, addComment };
}
