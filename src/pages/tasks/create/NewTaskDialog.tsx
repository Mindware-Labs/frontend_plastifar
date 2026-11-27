import { useState } from "react";
import { ApiError } from "../../../api/client";
import { AssigneeStaffSelect } from "../../../components/app/AssigneeStaffSelect";
import { SlaPolicyField } from "../../../components/app/SlaPolicyField";
import { SubmitValidationButton } from "../../../components/app/SubmitValidationButton";
import { TicketPicker, type PickedTicket } from "../../../components/app/TicketPicker";
import { Button } from "../../../components/ui/Button";
import { SelectField, TextAreaField, TextField } from "../../../components/ui/Field";
import { FormErrorNotice } from "../../../components/ui/FormErrorNotice";
import { Modal } from "../../../components/ui/Modal";
import { SegmentedTabs } from "../../../components/ui/SegmentedTabs";
import { useAuth } from "../../../context/useAuth";
import { useModalAnimation } from "../../../hooks/useModalAnimation";
import { pickDefaultSlaPolicyId } from "../../../lib/slaPolicyUi";
import { useActiveSlaPolicies } from "../../../lib/useActiveSlaPolicies";
import { TaskEvidenceUpload } from "../../../components/app/TaskEvidenceUpload";
import { useCreateTicketCatalogs } from "../../tickets/create/useCreateTicketCatalogs";
import { AUTO_ASSIGN, buildNewTaskForm, newTaskMissing } from "./newTaskModel";
import { TemplateChooser } from "./TemplateChooser";
import { useModeTransition } from "./useModeTransition";
import { useNewTaskForm } from "./useNewTaskForm";

interface NewTaskDialogProps {
  /** Dentro de un ticket la tarea queda ligada a él; sin esto el ticket es opcional. */
  inTicket?: boolean;
  onClose: () => void;
  onCreate: (form: FormData) => Promise<void>;
}

/** Alta de una tarea desde una plantilla o desde cero. */
export function NewTaskDialog({ inTicket = false, onClose, onCreate }: NewTaskDialogProps) {
  const { user } = useAuth();
  const { mode, setMode, values: draft, patch, pickTemplate, templates, departments, error, setError } = useNewTaskForm(inTicket);
  const { catalogs, loadingCatalogs } = useCreateTicketCatalogs(setError);
  const { isExiting, requestClose } = useModalAnimation();
  const [ticket, setTicket] = useState<PickedTicket | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const { policies, loading: loadingPolicies } = useActiveSlaPolicies("Tarea");

  // Desde cero se propone la política predeterminada; la plantilla manda la suya.
  const slaPolicyId = draft.slaPolicyId || (mode === "cero" ? pickDefaultSlaPolicyId(policies ?? []) : "");
  const values = { ...draft, slaPolicyId };

  const { target, goTo, wrapRef, panelRef } = useModeTransition(mode, setMode);

  const missing = newTaskMissing(values, mode, inTicket);
  const showFields = mode === "cero" || values.templateId !== null;

  const focus = (id: string) => document.getElementById(id)?.scrollIntoView({ block: "center", behavior: "smooth" });

  async function submit() {
    if (saving) return;
    if (missing.length > 0) {
      focus(missing[0].id);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onCreate(buildNewTaskForm(values, { inTicket, ticketId: ticket?.id ?? null, files }));
      requestClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo crear la tarea");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      touchFields
      maxWidth="max-w-xl"
      eyebrow={inTicket ? "Tarea del ticket" : "Tareas"}
      title="Nueva tarea"
      description="Elige una plantilla o escríbela desde cero."
      onClose={onClose}
      isExiting={isExiting}
      onRequestClose={requestClose}
      footer={
        <div className="ml-auto flex items-center gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={requestClose} disabled={saving}>
            Cancelar
          </Button>
          <SubmitValidationButton
            formId="new-task-form"
            ready={missing.length === 0}
            busy={saving}
            missingItems={missing}
            onInvalidClick={() => focus(missing[0].id)}
            onFocusField={focus}
            hintText="Para crear la tarea, completa lo siguiente:"
          >
            Crear tarea
          </SubmitValidationButton>
        </div>
      }
    >
      <form
        id="new-task-form"
        noValidate
        className="flex flex-col gap-3 text-left"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
        onKeyDown={(event) => {
          if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
            event.preventDefault();
            void submit();
          }
        }}
      >
        {error && <FormErrorNotice message={error} />}

        <SegmentedTabs
          ariaLabel="Cómo crear la tarea"
          fullWidth
          size="md"
          className="shrink-0"
          activeKey={target}
          items={[
            { key: "plantilla", label: "Desde plantilla", onClick: () => goTo("plantilla") },
            { key: "cero", label: "Desde cero", onClick: () => goTo("cero") },
          ]}
        />

        {/* El margen negativo deja sitio a los anillos de foco mientras se recorta la animación. */}
        <div ref={wrapRef} className="-m-1 p-1">
          <div ref={panelRef} className="flex flex-col gap-3">
            {mode === "plantilla" && <TemplateChooser templates={templates} selectedId={values.templateId} inTicket={inTicket} onSelect={pickTemplate} />}

            {showFields && (
              <>
                <TextField
                  size="sm"
                  id="new-task-title"
                  label="Título de la tarea"
                  required
                  maxLength={200}
                  placeholder="Qué hay que hacer"
                  value={values.title}
                  onChange={(event) => patch({ title: event.target.value })}
                />
                <TextAreaField
                  id="new-task-instructions"
                  label="Descripción e instrucciones"
                  required
                  autoGrow
                  minHeightPx={60}
                  maxLength={8000}
                  placeholder="Detalla qué debe ejecutarse…"
                  value={values.instructions}
                  onChange={(event) => patch({ instructions: event.target.value })}
                />
                <div id="new-task-sla">
                  <SlaPolicyField
                    embeddedSection
                    sectionBorder
                    required
                    policies={policies}
                    loading={loadingPolicies}
                    value={values.slaPolicyId}
                    onChange={(chosen) => patch({ slaPolicyId: chosen })}
                  />
                </div>
                {!inTicket && (
                  <div id="new-task-department">
                    <SelectField
                      size="sm"
                      label="Departamento"
                      required
                      searchable
                      wrapValue
                      placeholder="Elige el departamento"
                      value={values.departmentId}
                      onChange={(departmentId) => patch({ departmentId })}
                      options={departments}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <AssigneeStaffSelect
          id="new-task-assignee"
          label="Responsable"
          assignableStaff={catalogs?.assignableStaff ?? []}
          departmentId=""
          assignmentProblem={null}
          value={values.assignee}
          onChange={(assignee) => patch({ assignee })}
          currentStaffId={user?.staffId ?? 0}
          loading={loadingCatalogs}
          leadingOptions={[{ value: AUTO_ASSIGN, label: "Automático (por cola del departamento)" }]}
        />

        {!inTicket && (
          <div className="space-y-1.5">
            <p className="font-heading text-[11.5px] font-semibold text-faint">Ticket (opcional)</p>
            <TicketPicker value={ticket} onChange={setTicket} />
          </div>
        )}

        <TaskEvidenceUpload files={files} onFilesChange={setFiles} onReportError={setError} />
      </form>
    </Modal>
  );
}
