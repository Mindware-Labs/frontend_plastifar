import { useCallback, useEffect, useState } from "react";
import { ApiError } from "../../../../api/client";
import { ticketTopicTaskTemplatesApi } from "../../../../api/ticketTopicTaskTemplates";
import type { TicketTopicTaskTemplateResponse } from "../../../../types/api";
import { draftToSaveInput, type TaskTemplateDraft } from "./taskTemplateModel";

export function useMotivoTaskTemplates(topicId: number | null) {
  const [items, setItems] = useState<TicketTopicTaskTemplateResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (topicId == null) {
      setItems([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const list = await ticketTopicTaskTemplatesApi.list(topicId);
      setItems(list);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudieron cargar las tareas predefinidas");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [topicId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function saveDraft(draft: TaskTemplateDraft, editing: TicketTopicTaskTemplateResponse | null) {
    if (topicId == null) throw new Error("El motivo aún no tiene id.");

    const input = draftToSaveInput(draft, editing?.sortOrder ?? items.length);
    if (editing) {
      await ticketTopicTaskTemplatesApi.update(topicId, editing.id, input);
    } else {
      await ticketTopicTaskTemplatesApi.create(topicId, input);
    }
    await refresh();
  }

  async function remove(templateId: number) {
    if (topicId == null) return;
    // La fila sale ya al terminar su animación; si el servidor falla, la recarga la devuelve.
    setItems((current) => current.filter((item) => item.id !== templateId));
    try {
      await ticketTopicTaskTemplatesApi.remove(topicId, templateId);
    } finally {
      await refresh();
    }
  }

  return { items, loading, error, refresh, saveDraft, remove };
}
