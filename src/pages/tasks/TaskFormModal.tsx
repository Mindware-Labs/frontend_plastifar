import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { ApiError } from "../../api/client";
import { tasksApi } from "../../api/tasks";
import { SubmitValidationButton } from "../../components/app/SubmitValidationButton";
import { FormErrorNotice } from "../../components/ui/FormErrorNotice";
import { Button } from "../../components/ui/Button";
import type { FieldState } from "../../components/ui/Field";
import { Modal } from "../../components/ui/Modal";
import { ShortcutHint } from "../../components/ui/ShortcutHint";
import { useAuth } from "../../context/useAuth";
import { useModalAnimation } from "../../hooks/useModalAnimation";
import { useActiveSlaPolicies } from "../../lib/useActiveSlaPolicies";
import { focusFormField } from "../../lib/validationItems";
import type { EmailTaskPrefill, TaskDetail } from "../../types/tasks";
import { TaskAssignmentSection } from "./form/TaskAssignmentSection";
import { TaskAttachmentsSection } from "./form/TaskAttachmentsSection";
import { TaskClientSection } from "./form/TaskClientSection";
import { useCreateTicketCatalogs } from "../tickets/create/useCreateTicketCatalogs";
import { assignmentConflict } from "../../lib/staffOptions";
import { focusTaskField } from "./form/taskFormFocus";
import {
  buildTaskCreateForm,
  buildTaskUpdateRequest,
  DUE_DATE_PAST_MESSAGE,
  initialInheritedIds,
  isDueDateApiError,
  localIsoDate,
  taskFormDefaults,
  taskFormMissing,
} from "./form/taskFormModel";
import { TaskGeneralSection } from "./form/TaskGeneralSection";
import { TaskPlanningSection } from "./form/TaskPlanningSection";
import { useTaskContacts } from "./form/useTaskContacts";
import { useTaskDepartments } from "./form/useTaskDepartments";
import { useDueDateGuard, useTaskSlaDefault } from "./form/useTaskFormGuards";
import { isPastDueDate, taskFormSchema, type TaskFormValues } from "./taskSchema";

interface TaskFormModalProps {
  task?: TaskDetail;
  prefill?: EmailTaskPrefill;
  onClose: () => void;
  onSaved: (task: TaskDetail) => void;
}

/** Alta o edición de una tarea; desde un correo llega con asunto, texto y adjuntos precompletados. */
export function TaskFormModal({ task, prefill, onClose, onSaved }: TaskFormModalProps) {
  const isEdit = task !== undefined;
  const { user } = useAuth();
  const currentStaffId = user?.staffId ?? 0;
  const [formError, setFormError] = useState<string | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [inherited, setInherited] = useState<number[]>(() => initialInheritedIds(prefill));
  const { policies: slaPolicies, loading: slaPoliciesLoading } = useActiveSlaPolicies("Tarea");
  const taskPolicies = useMemo(() => slaPolicies ?? [], [slaPolicies]);
  const { isExiting, requestClose } = useModalAnimation();
  const [todayIso] = useState(() => localIsoDate(new Date()));

  const {
    control,
    register,
    handleSubmit,
    setValue,
    getValues,
    setError,
    clearErrors,
    formState: { errors, touchedFields, isSubmitting },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    mode: "onTouched",
    defaultValues: taskFormDefaults(task, prefill),
  });

  const clientId = useWatch({ control, name: "clientId" }) ?? "";
  const titleValue = useWatch({ control, name: "title" }) ?? "";
  const departmentValue = useWatch({ control, name: "departmentId" }) ?? "";
  const assignedStaffValue = useWatch({ control, name: "assignedStaffId" }) ?? "";
  const slaPolicyValue = useWatch({ control, name: "slaPolicyId" }) ?? "";
  const instructions = useWatch({ control, name: "instructions" }) ?? "";
  const dueDateValue = useWatch({ control, name: "dueDate" }) ?? "";
  const dueTimeValue = useWatch({ control, name: "dueTime" }) ?? "";

  const dueDateIsPast = useDueDateGuard({ isEdit, dueDate: dueDateValue, dueTime: dueTimeValue, setError, clearErrors });
  useTaskSlaDefault({ slaPolicies, task, getValues, setValue });
  const { catalogs, loadingCatalogs } = useCreateTicketCatalogs(setFormError);
  const departments = useTaskDepartments({ task, isEdit, setValue, onLoadError: setFormError });

  const departmentsForConflict = useMemo(
    () => departments.options.map((option) => ({ id: Number(option.value), name: option.label })),
    [departments.options],
  );

  const assignmentProblem = useMemo(
    () =>
      assignmentConflict(catalogs?.assignableStaff ?? [], departmentsForConflict, departmentValue, assignedStaffValue),
    [catalogs?.assignableStaff, departmentsForConflict, departmentValue, assignedStaffValue],
  );
  const { contacts, selectClient, markContactTouched } = useTaskContacts({
    task,
    isEdit,
    senderEmail: prefill?.senderEmail,
    clientId,
    getValues,
    setValue,
  });

  const missing = useMemo(
    () =>
      taskFormMissing({
        title: titleValue,
        instructions,
        departmentId: departmentValue,
        slaPolicyId: slaPolicyValue,
        isEdit,
        dueDateIsPast,
        assignmentProblem,
      }),
    [titleValue, instructions, departmentValue, slaPolicyValue, isEdit, dueDateIsPast, assignmentProblem],
  );

  function stateOf(field: keyof TaskFormValues): FieldState {
    if (errors[field]) return "error";
    return touchedFields[field] ? "valid" : "idle";
  }

  function focusFirstMissing() {
    const first = missing[0];
    if (first) focusTaskField(first.id);
  }

  async function onSubmit(values: TaskFormValues) {
    setFormError(null);
    if (!isEdit && values.dueDate && isPastDueDate(values.dueDate, values.dueTime)) {
      setError("dueDate", { type: "manual", message: DUE_DATE_PAST_MESSAGE });
      focusFormField("dueDate");
      return;
    }
    try {
      const saved = isEdit
        ? await tasksApi.update(task.id, buildTaskUpdateRequest(values))
        : await tasksApi.create(buildTaskCreateForm(values, { prefill, inheritedAttachmentIds: inherited, files }));
      onSaved(saved);
      requestClose();
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "No se pudo guardar la tarea";
      if (isDueDateApiError(message)) {
        setError("dueDate", { type: "manual", message });
        focusFormField("dueDate");
        return;
      }
      setFormError(message);
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLFormElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      if (!isEdit && missing.length > 0) {
        focusFirstMissing();
        return;
      }
      void handleSubmit(onSubmit)();
    }
  }

  const sectionProps = { control, errors, stateOf };

  return (
    <Modal
      touchFields
      maxWidth="max-w-2xl"
      eyebrow={isEdit ? `Tarea #${task.id} · ${task.number}` : prefill ? "Desde bandeja de entrada" : "Gestión operativa"}
      title={isEdit ? `Editar ${task.title}` : "Nueva tarea"}
      description={
        isEdit
          ? "Actualiza las instrucciones, prioridad, responsable o estado de la tarea."
          : prefill
            ? "El asunto, texto y adjuntos del correo se han precompletado. Ajusta los detalles antes de asignarla."
            : "Crea una gestión puntual con responsable, departamento y fecha compromiso."
      }
      onClose={onClose}
      isExiting={isExiting}
      onRequestClose={requestClose}
      footer={
        <div className="flex w-full items-center justify-between gap-3">
          <ShortcutHint action="para guardar" />
          <div className="flex items-center gap-2 ml-auto">
            <Button type="button" variant="secondary" size="sm" onClick={requestClose}>
              Cancelar
            </Button>
            <SubmitValidationButton
              formId="task-form"
              ready={missing.length === 0}
              busy={isSubmitting}
              missingItems={missing}
              onInvalidClick={focusFirstMissing}
              onFocusField={focusTaskField}
              hintText="Para guardar la tarea, completa lo siguiente:"
            >
              {isEdit ? "Guardar cambios" : "Crear tarea"}
            </SubmitValidationButton>
          </div>
        </div>
      }
    >
      <form
        id="task-form"
        onSubmit={handleSubmit(onSubmit)}
        onKeyDown={handleKeyDown}
        noValidate
        className="flex flex-col gap-3 text-left"
      >
        {formError && <FormErrorNotice message={formError} />}

        <TaskGeneralSection
          {...sectionProps}
          register={register}
          instructionsLength={instructions.length}
          slaPolicies={taskPolicies}
          slaPoliciesLoading={slaPoliciesLoading}
        />

        <TaskAssignmentSection
          {...sectionProps}
          currentStaffId={currentStaffId}
          departmentOptions={departments.options}
          assignableStaff={catalogs?.assignableStaff ?? []}
          loadingStaff={loadingCatalogs}
          assignmentProblem={assignmentProblem}
          onAssigneeChosen={(staffId) => void departments.suggestDepartment(staffId)}
          onDepartmentChosen={departments.markDepartmentTouched}
        />

        <TaskPlanningSection
          {...sectionProps}
          setValue={setValue}
          isEdit={isEdit}
          todayIso={todayIso}
          dueTimeValue={dueTimeValue}
        />

        <TaskClientSection
          {...sectionProps}
          clientId={clientId}
          contacts={contacts}
          onClientChosen={selectClient}
          onContactChosen={markContactTouched}
        />

        <TaskAttachmentsSection
          prefill={prefill}
          isEdit={isEdit}
          inheritedIds={inherited}
          onToggleInherited={(id) =>
            setInherited((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]))
          }
          files={files}
          onFilesChange={setFiles}
          onReportError={setFormError}
        />
      </form>
    </Modal>
  );
}
