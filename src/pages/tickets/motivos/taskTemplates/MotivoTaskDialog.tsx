import { ListOrdered, Plus, Ticket, UserRound, UserX } from "lucide-react";
import { useState } from "react";
import { SubmitValidationButton } from "../../../../components/app/SubmitValidationButton";
import { Button } from "../../../../components/ui/Button";
import { SelectField } from "../../../../components/ui/Field";
import { FormErrorNotice } from "../../../../components/ui/FormErrorNotice";
import { Modal } from "../../../../components/ui/Modal";
import { SegmentedChoice } from "../../../../components/ui/SegmentedChoice";
import { useModalAnimation } from "../../../../hooks/useModalAnimation";
import { staffSelectOptions } from "../../../../lib/staffOptions";
import { focusFormField } from "../../../../lib/validationItems";
import type { TicketStaffOptionResponse, TicketTopicTaskTemplateResponse } from "../../../../types/api";
import type { TaskTemplate } from "../../../../types/tasks";
import { TaskTemplateModal } from "../../../tasks/templates/TaskTemplateModal";
import { LinkedTemplateCard } from "./LinkedTemplateCard";
import {
  draftFromTemplateResponse,
  emptyTaskTemplateDraft,
  taskTemplateMissingItems,
  type TaskTemplateAssigneeMode,
  type TaskTemplateDraft,
} from "./taskTemplateModel";
import { useCatalogTemplates } from "./useCatalogTemplates";

const MODES: { value: TaskTemplateAssigneeMode; label: string; icon: typeof Ticket; hint: string }[] = [
  { value: "TicketAssignee", label: "Del ticket", icon: Ticket, hint: "La recibe quien tenga asignado el ticket." },
  { value: "AutoQueue", label: "Cola automática", icon: ListOrdered, hint: "La recibe quien menos tareas abiertas tenga en su departamento." },
  { value: "SpecificStaff", label: "Una persona", icon: UserRound, hint: "Siempre la recibe la misma persona." },
  { value: "Unassigned", label: "Sin asignar", icon: UserX, hint: "Nace sin responsable." },
];

interface MotivoTaskDialogProps {
  /** Plantillas que el motivo ya tiene, para no ofrecerlas otra vez. */
  linkedTemplateIds: number[];
  assignableStaff: TicketStaffOptionResponse[];
  currentStaffId?: number;
  editing: TicketTopicTaskTemplateResponse | null;
  initialDraft?: TaskTemplateDraft;
  onClose: () => void;
  /** La plantilla del catálogo cambió: el motivo debe releer sus tareas. */
  onCatalogChanged: () => void;
  onSave: (draft: TaskTemplateDraft, editing: TicketTopicTaskTemplateResponse | null) => Promise<void>;
}

/** Tarea que un motivo genera: qué plantilla y quién la recibe. */
export function MotivoTaskDialog({
  linkedTemplateIds,
  assignableStaff,
  currentStaffId = 0,
  editing,
  initialDraft,
  onClose,
  onCatalogChanged,
  onSave,
}: MotivoTaskDialogProps) {
  const [draft, setDraft] = useState<TaskTemplateDraft>(() => {
    if (initialDraft) return initialDraft;
    if (editing) return draftFromTemplateResponse(editing);
    return emptyTaskTemplateDraft();
  });
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [catalogEditor, setCatalogEditor] = useState<TaskTemplate | "new" | null>(null);
  const catalog = useCatalogTemplates();
  const { isExiting, requestClose } = useModalAnimation();
  const isEdit = editing !== null || initialDraft !== undefined;

  const selected = catalog.templates.find((t) => String(t.id) === draft.taskTemplateId);
  const options = catalog.templates
    .filter((t) => String(t.id) === draft.taskTemplateId || (t.isActive && !linkedTemplateIds.includes(t.id)))
    .map((t) => ({ value: String(t.id), label: t.title }));
  const missing = taskTemplateMissingItems(draft);
  const error = formError ?? catalog.error;
  const specific = draft.assigneeMode === "SpecificStaff";

  async function handleSave() {
    setBusy(true);
    setFormError(null);
    try {
      await onSave(draft, editing);
      requestClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "No se pudo guardar la tarea");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Modal
        touchFields
        maxWidth="max-w-lg"
        eyebrow="Tareas predefinidas"
        title={isEdit ? "Editar tarea del motivo" : "Añadir tarea al motivo"}
        description="Se crea sola con cada ticket de este motivo."
        onClose={onClose}
        isExiting={isExiting}
        onRequestClose={requestClose}
        footer={
          <>
            <Button type="button" variant="secondary" size="sm" onClick={requestClose}>
              Cancelar
            </Button>
            <SubmitValidationButton
              ready={missing.length === 0}
              busy={busy}
              missingItems={missing}
              onFocusField={focusFormField}
              onSubmit={() => void handleSave()}
              hintText="Para guardar:"
            >
              {isEdit ? "Guardar cambios" : "Añadir tarea"}
            </SubmitValidationButton>
          </>
        }
      >
        <div className="flex flex-col gap-3 text-left">
          {error && <FormErrorNotice message={error} />}

          <div className="flex items-end gap-2">
            <div className="min-w-0 flex-1">
              <SelectField
                id="link-template"
                size="sm"
                label="Plantilla de tarea"
                required
                searchable
                placeholder={catalog.loading ? "Cargando plantillas…" : "Elige una plantilla"}
                value={draft.taskTemplateId}
                onChange={(value) => {
                  const found = catalog.templates.find((t) => String(t.id) === value);
                  setDraft((d) => ({ ...d, taskTemplateId: value, title: found?.title ?? "" }));
                }}
                options={options}
              />
            </div>
            <Button type="button" variant="secondary" size="sm" className="shrink-0" onClick={() => setCatalogEditor("new")}>
              <Plus aria-hidden className="size-3.5" />
              Nueva
            </Button>
          </div>

          <LinkedTemplateCard template={selected} onEdit={() => selected && setCatalogEditor(selected)} />

          <div>
            <div id="link-assignee-mode" className="flex flex-col gap-1.5">
              <SegmentedChoice
                label="¿Quién la recibe?"
                size="md"
                gridClassName="grid-cols-2"
                options={MODES}
                value={draft.assigneeMode}
                onChange={(assigneeMode) =>
                  setDraft((d) => ({
                    ...d,
                    assigneeMode,
                    assignedStaffId: assigneeMode === "SpecificStaff" ? d.assignedStaffId : "",
                  }))
                }
              />
              <p key={draft.assigneeMode} className="animate-plf-header-fade text-[11.5px] text-subtle">
                {MODES.find((mode) => mode.value === draft.assigneeMode)?.hint}
              </p>
            </div>

            {/* Siempre montado: así se despliega al elegir «Una persona» y se repliega al cambiar de opción. */}
            <div
              inert={!specific}
              className={`grid transition-[grid-template-rows,opacity,translate] duration-420 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none ${
                specific ? "grid-rows-[1fr] opacity-100" : "pointer-events-none -translate-y-1 grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="-mx-1 min-h-0 overflow-hidden px-1">
                <div className="pb-1 pt-3">
                  <SelectField
                    id="link-assignee"
                    size="sm"
                    label="Persona"
                    required
                    searchable
                    placeholder="Elige la persona"
                    value={draft.assignedStaffId}
                    onChange={(assignedStaffId) => setDraft((d) => ({ ...d, assignedStaffId }))}
                    options={staffSelectOptions(assignableStaff, { currentStaffId, selectedValue: draft.assignedStaffId })}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </Modal>

      {catalogEditor && (
        <TaskTemplateModal
          template={catalogEditor === "new" ? undefined : catalogEditor}
          onClose={() => setCatalogEditor(null)}
          onSaved={(saved) => {
            catalog.upsert(saved);
            setDraft((d) => ({ ...d, taskTemplateId: String(saved.id), title: saved.title }));
            onCatalogChanged();
          }}
        />
      )}
    </>
  );
}
