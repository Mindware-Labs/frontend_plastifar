import { useEffect, useState } from "react";
import { taskTemplatesApi } from "../../../../api/tasks";
import type { TaskTemplate } from "../../../../types/tasks";

/** Catálogo completo, con las ocultas, para elegir y editar sin salir del motivo. */
export function useCatalogTemplates() {
  const [templates, setTemplates] = useState<TaskTemplate[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    taskTemplatesApi
      .list(true)
      .then((rows) => active && setTemplates(rows))
      .catch(() => {
        if (!active) return;
        setTemplates([]);
        setError("No se pudieron cargar las plantillas.");
      });
    return () => {
      active = false;
    };
  }, []);

  return {
    templates: templates ?? [],
    loading: templates === null,
    error,
    upsert: (saved: TaskTemplate) =>
      setTemplates((rows) =>
        [...(rows ?? []).filter((row) => row.id !== saved.id), saved].sort((a, b) => a.title.localeCompare(b.title)),
      ),
  };
}
