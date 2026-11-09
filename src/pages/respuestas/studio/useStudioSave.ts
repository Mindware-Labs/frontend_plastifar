import { useCallback, useState, type RefObject } from "react";
import { cannedApi } from "../../../api/canned";
import { ApiError } from "../../../api/client";
import { useReceipts } from "../../../context/useReceipts";
import type { CannedResponseResponse } from "../../../types/api";
import type { CannedTemplateBodyEditorHandle } from "../CannedTemplateBodyEditor";
import { validateStudioForm } from "./studioModel";

interface UseStudioSaveParams {
  item?: CannedResponseResponse;
  title: string;
  body: string;
  suggestedSubject: string;
  categoryName: string;
  selectedCategoryId: number | null;
  titleRef: RefObject<HTMLInputElement | null>;
  bodyEditorRef: RefObject<CannedTemplateBodyEditorHandle | null>;
  onSaved: () => void;
  requestClose: () => void;
}

/** Validación y guardado (crear o editar) de la plantilla, con su error y estado de envío. */
export function useStudioSave({
  item,
  title,
  body,
  suggestedSubject,
  categoryName,
  selectedCategoryId,
  titleRef,
  bodyEditorRef,
  onSaved,
  requestClose,
}: UseStudioSaveParams) {
  const isEdit = item !== undefined;
  const receipts = useReceipts();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSave = useCallback(async () => {
    const check = validateStudioForm(title, body, suggestedSubject, categoryName);
    if (!check.ok) {
      setFormError(check.error);
      if (check.focus === "title") titleRef.current?.focus();
      else if (check.focus === "body") bodyEditorRef.current?.focus();
      return;
    }
    const { finalTitle, finalBody } = check;

    setFormError(null);
    setIsSubmitting(true);
    try {
      if (isEdit) {
        await cannedApi.update(item.id, finalTitle, finalBody, selectedCategoryId);
      } else {
        await cannedApi.create(finalTitle, finalBody, selectedCategoryId);
      }
      receipts.done({
        action: isEdit ? "editar-plantilla" : "crear-plantilla",
        title: isEdit ? "Plantilla actualizada" : "Plantilla creada exitosamente",
        detail: finalTitle,
      });
      onSaved();
      requestClose();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "No se pudo guardar la respuesta");
    } finally {
      setIsSubmitting(false);
    }
  }, [title, body, suggestedSubject, categoryName, selectedCategoryId, isEdit, item, onSaved, requestClose, receipts, titleRef, bodyEditorRef]);

  return { isSubmitting, formError, handleSave };
}
