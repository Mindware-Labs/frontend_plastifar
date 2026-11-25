import { ListPlus } from "lucide-react";
import { useMemo, useState } from "react";
import { TaskEvidenceUpload } from "../../../../components/app/TaskEvidenceUpload";
import { SubmitValidationButton } from "../../../../components/app/SubmitValidationButton";
import { Button } from "../../../../components/ui/Button";
import { ScrollFadeArea } from "../../../../components/ui/ScrollFadeArea";
import { FormDivider } from "../../../../components/ui/FormDivider";
import { FormErrorNotice } from "../../../../components/ui/FormErrorNotice";
import { SelectField, TextAreaField, TextField } from "../../../../components/ui/Field";
import type { SlaTimeUnit } from "../../../../lib/sla";
import { markStaffOutsideDepartment, staffSelectOptions } from "../../../../lib/staffOptions";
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
  /** Departamento del motivo: solo pueden ser responsables quienes tienen acceso a él. */
  department?: { id: number | null; name?: string | null };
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
  department,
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

  const scopedStaff = useMemo(
    () => (department ? markStaffOutsideDepartment(assignableStaff, department) : assignableStaff),
    [assignableStaff, department],
  );
  const assigneeConflict = useMemo(() => {
    if (draft.assigneeMode !== "SpecificStaff" || !draft.assignedStaffId) return null;
    const person = scopedStaff.find((s) => String(s.id) === draft.assignedStaffId);
    if (!person?.unavailableReason) return null;
    return `${person.fullName} no tiene acceso al departamento ${department?.name ?? "del motivo"}. Elige a otra persona o cambia el departamento.`;
  }, [draft.assigneeMode, draft.assignedStaffId, scopedStaff, department?.name]);

  const missing = taskTemplateMissingItems(draft, assigneeConflict);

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
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-start gap-3 border-b border-line px-6 py-4 max-sm:px-4 max-sm:py-3">
        <span
          aria-hidden
          className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-red/10 text-brand-red"
        >
          <ListPlus className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-heading text-[10px] font-bold uppercase tracking-[0.1em] text-faint">
            Tareas predefinidas
          </p>
          <h3 className="font-heading text-[15px] font-bold leading-snug text-ink">
            {editing ? "Editar plantilla" : "Nueva tarea al crear ticket"}
          </h3>
          <p className="mt-0.5 text-[12px] text-subtle">Se guarda junto con el motivo.</p>
        </div>
        <span className="mt-0.5 shrink-0 rounded-full bg-zinc-100 px-2 py-0.5 font-heading text-[10.5px] font-bold tabular-nums text-zinc-600">
          {templates.length} {templates.length === 1 ? "plantilla" : "plantillas"}
        </span>
      </div>

      <ScrollFadeArea className="flex-1" contentClassName="space-y-3 px-6 py-5 max-sm:px-4 max-sm:py-4">
        {formError && <FormErrorNotice message={formError} />}

        <FormDivider title="Qué hay que hacer" />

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

        <FormDivider title="Quién y cuándo" />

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
            error={assigneeConflict ?? undefined}
            options={staffSelectOptions(scopedStaff, {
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

        <FormDivider title="Material de apoyo" />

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
                        ? d.removeAttachmentIds.filter((id) => id !== a.id)
                        : [...d.removeAttachmentIds, a.id],
                    }))
                  }
                >
                  {draft.removeAttachmentIds.includes(a.id) ? "Conservar" : "Eliminar al guardar"}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </ScrollFadeArea>

      <div className="flex shrink-0 items-center justify-end gap-2 border-t border-line bg-white px-6 py-3.5 max-sm:px-4 max-sm:py-3">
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
