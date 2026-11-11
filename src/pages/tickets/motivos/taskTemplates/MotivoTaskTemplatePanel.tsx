import { useState } from "react";
import { TaskEvidenceUpload } from "../../../../components/app/TaskEvidenceUpload";
import { SubmitValidationButton } from "../../../../components/app/SubmitValidationButton";
import { Button } from "../../../../components/ui/Button";
import { FormErrorNotice } from "../../../../components/ui/FormErrorNotice";
import { SelectField, TextAreaField, TextField } from "../../../../components/ui/Field";
import type { SlaTimeUnit } from "../../../../lib/sla";
import { staffSelectOptions } from "../../../../lib/staffOptions";
import { focusFormField } from "../../../../lib/validationItems";
import { DurationField } from "../../../settings/sla/DurationField";
import type { TicketStaffOptionResponse, TicketTopicTaskTemplateResponse } from "../../../../types/api";
import {
  draftFromTemplateResponse,
  emptyTaskTemplateDraft,
  taskTemplateMissingItems,
  type TaskTemplateAssigneeMode,
  type TaskTemplateDraft,
} from "./taskTemplateModel";

const ASSIGNEE_OPTIONS: { value: TaskTemplateAssigneeMode; label: string }[] = [
  { value: "TicketAssignee", label: "Responsable del ticket" },
  { value: "Unassigned", label: "Sin asignar" },
  { value: "SpecificStaff", label: "Persona específica" },
];

interface MotivoTaskTemplatePanelProps {
  templates: TicketTopicTaskTemplateResponse[];
  assignableStaff: TicketStaffOptionResponse[];
  currentStaffId?: number;
  editing: TicketTopicTaskTemplateResponse | null;
  initialDraft?: TaskTemplateDraft;
  onClose: () => void;
  onSaved: () => void;
  onSave: (draft: TaskTemplateDraft, editing: TicketTopicTaskTemplateResponse | null) => Promise<void>;
}

export function MotivoTaskTemplatePanel({
  templates,
  assignableStaff,
  currentStaffId = 0,
  editing,
  initialDraft,
  onClose,
  onSaved,
  onSave,
}: MotivoTaskTemplatePanelProps) {
  const [draft, setDraft] = useState<TaskTemplateDraft>(() => {
    if (initialDraft) return initialDraft;
    if (editing) return draftFromTemplateResponse(editing);
    return emptyTaskTemplateDraft();
  });
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const missing = taskTemplateMissingItems(draft);

  async function handleSave() {
    setBusy(true);
    setFormError(null);
    try {
      await onSave(draft, editing);
      onSaved();
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "No se pudo guardar la plantilla");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col rounded-xl border border-zinc-200/90 bg-zinc-50/40 shadow-inner">
      <div className="border-b border-line px-5 py-4 bg-white/80 rounded-t-xl">
        <p className="font-heading text-[10px] font-bold uppercase tracking-[0.1em] text-faint">
          Tareas predefinidas
        </p>
        <h3 className="font-heading text-[15px] font-bold text-ink">
          {editing ? "Editar plantilla" : "Nueva tarea al crear ticket"}
        </h3>
        <p className="mt-1 text-[12px] text-subtle">
          Se guarda con el motivo. {templates.length} plantilla{templates.length === 1 ? "" : "s"} en este motivo.
        </p>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
        {formError && <FormErrorNotice message={formError} />}

        <TextField
          id="template-title"
          size="sm"
          label="Título de la tarea"
          required
          value={draft.title}
          onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
          placeholder="Ej.: Revisión de calidad del lote"
        />

        <TextAreaField
          id="template-description"
          label="Descripción o instrucciones"
          value={draft.description}
          onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
          autoGrow
          placeholder="Qué debe hacer quien reciba la tarea…"
          className="text-[12.5px] shadow-2xs"
        />

        <SelectField
          id="template-assignee-mode"
          size="sm"
          label="Responsable al crear la tarea"
          value={draft.assigneeMode}
          onChange={(val) =>
            setDraft((d) => ({
              ...d,
              assigneeMode: val as TaskTemplateAssigneeMode,
              assignedStaffId: val === "SpecificStaff" ? d.assignedStaffId : "",
            }))
          }
          options={ASSIGNEE_OPTIONS}
        />

        {draft.assigneeMode === "SpecificStaff" && (
          <SelectField
            id="template-assignee"
            size="sm"
            label="Persona específica"
            required
            value={draft.assignedStaffId}
            onChange={(val) => setDraft((d) => ({ ...d, assignedStaffId: val }))}
            options={staffSelectOptions(assignableStaff, {
              currentStaffId,
              selectedValue: draft.assignedStaffId,
            })}
          />
        )}

        <DurationField
          label="Plazo de cumplimiento (opcional)"
          value={draft.dueQty}
          unit={draft.dueUnit}
          onValueChange={(val) => setDraft((d) => ({ ...d, dueQty: val }))}
          onUnitChange={(unit) => setDraft((d) => ({ ...d, dueUnit: unit as SlaTimeUnit }))}
          error={
            draft.dueQty.trim() && Number(draft.dueQty) < 1
              ? "El plazo debe ser mayor que cero"
              : undefined
          }
        />

        <TaskEvidenceUpload
          files={draft.files}
          onFilesChange={(files) => setDraft((d) => ({ ...d, files }))}
          label="Documentos incluidos en la tarea (opcional)"
          dropzoneTitle="Adjuntos que se copian en cada tarea generada"
          dropzoneHint="Instrucciones, formatos o referencias para el ejecutor."
        />

        {editing && editing.attachments.length > 0 && (
          <ul className="text-[11.5px] text-zinc-600 space-y-1">
            {editing.attachments.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-2">
                <span className="truncate">{a.fileName}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setDraft((d) => ({
                      ...d,
                      removeAttachmentIds: d.removeAttachmentIds.includes(a.id)
                        ? d.removeAttachmentIds
                        : [...d.removeAttachmentIds, a.id],
                    }))
                  }
                >
                  {draft.removeAttachmentIds.includes(a.id) ? "Quitar" : "Eliminar al guardar"}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-line bg-white/80 px-5 py-3 rounded-b-xl">
        <Button type="button" variant="secondary" size="sm" onClick={onClose}>
          Cerrar
        </Button>
        <SubmitValidationButton
          ready={missing.length === 0}
          busy={busy}
          missingItems={missing}
          onFocusField={focusFormField}
          onSubmit={() => void handleSave()}
          hintText="Para guardar la plantilla:"
        >
          Guardar plantilla
        </SubmitValidationButton>
      </div>
    </div>
  );
}
