import { useEffect, useRef, useState } from "react";
import { ApiError } from "../../../api/client";
import { tasksApi } from "../../../api/tasks";
import type { TaskDetail } from "../../../types/tasks";

const LOAD_ERROR = "No se pudo cargar la tarea";

/** Carga la tarea por id; `load` la relee (con `silent` sin vaciar la ficha). */
export function useTaskDetailData(id: number) {
  const [task, setTask] = useState<TaskDetail | null>(null);
  const [loading, setLoading] = useState(Number.isFinite(id));
  const [error, setError] = useState<string | null>(null);

  function load(options?: { silent?: boolean }) {
    setError(null);
    if (!options?.silent) {
      setLoading(true);
      setTask(null);
    }
    return tasksApi
      .get(id)
      .then(setTask)
      .catch((err) => {
        setTask(null);
        setError(err instanceof ApiError ? err.message : LOAD_ERROR);
      })
      .finally(() => {
        if (!options?.silent) setLoading(false);
      });
  }

  // Al volver a la vista viva el efecto corre otra vez: la misma tarea se relee sin vaciar la ficha.
  const loadedTaskIdRef = useRef<number | null>(null);
  useEffect(() => {
    if (!Number.isFinite(id)) return;
    let active = true;
    const reload = loadedTaskIdRef.current === id;
    if (!reload) {
      setLoading(true);
      setTask(null);
    }
    setError(null);
    tasksApi
      .get(id)
      .then((data) => {
        if (!active) return;
        loadedTaskIdRef.current = id;
        setTask(data);
      })
      .catch((err) => {
        if (!active || reload) return;
        setTask(null);
        setError(err instanceof ApiError ? err.message : LOAD_ERROR);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  return { task, setTask, loading, error, load };
}
