import { useState } from "react";
import { ApiError } from "../../../api/client";
import { taskTemplatesApi } from "../../../api/tasks";
import { InstructionsField } from "../../../components/app/InstructionsField";
import { SlaPolicyField } from "../../../components/app/SlaPolicyField";
import { SubmitValidationButton } from "../../../components/app/SubmitValidationButton";
import { TaskEvidenceUpload } from "../../../components/app/TaskEvidenceUpload";
import { TextField } from "../../../components/ui/Field";
import { FormDivider } from "../../../components/ui/FormDivider";
import { FormErrorNotice } from "../../../components/ui/FormErrorNotice";
import { FormModalFooter } from "../../../components/ui/FormModalFooter";
import { Modal } from "../../../components/ui/Modal";
import { useModalAnimation } from "../../../hooks/useModalAnimation";
import { useActiveSlaPolicies } from "../../../lib/useActiveSlaPolicies";
import { buildValidationItems, focusFormField } from "../../../lib/validationItems";
import type { TaskTemplate } from "../../../types/tasks";
import { useNewTaskForm } from "../create/useNewTaskForm";
import { TemplateAttachmentList } from "./TemplateAttachmentList";
import { TemplateAvailability } from "./TemplateAvailability";
import { TemplateDepartmentSection, type DepartmentSource } from "./TemplateDepartmentSection";

interface TaskTemplateModalProps {
  template?: TaskTemplate;
  onClose: () => void;
  onSaved: (saved: TaskTemplate) => void;
}

/** Alta o edición de una plantilla de tarea. */
export function TaskTemplateModal({ template, onClose, onSaved }: TaskTemplateModalProps) {
  const isEdit = template !== undefined;
  // Si fallan los adjuntos de una plantilla nueva, reintentar la actualiza en vez de duplicarla.
  const [savedId, setSavedId] = useState(template?.id);
  const [files, setFiles] = useState<File[]>([]);
  const [removed, setRemoved] = useState<number[]>([]);
  const { departments, error, setError } = useNewTaskForm(true);
  const { policies, loading: loadingPolicies } = useActiveSlaPolicies("Tarea");
  const { isExiting, requestClose } = useModalAnimation();
  const [saving, setSaving] = useState(false);
  const [source, setSource] = useState<DepartmentSource>(template?.departmentId ? "fijo" : "ticket");
  const [values, setValues] = useState(() => ({
    title: template?.title ?? "",
    instructions: template?.instructions ?? "",
    departmentId: template?.departmentId ? String(template.departmentId) : "",
    slaPolicyId: template?.slaPolicyId ? String(template.slaPolicyId) : "",
    isActive: template?.isActive ?? true,
  }));
  const patch = (change: Partial<typeof values>) => setValues((current) => ({ ...current, ...change }));

  const missing = buildValidationItems([
    { id: "template-title", label: "Falta el título de la plantilla", short: "el título", valid: values.title.trim() !== "" },
    {
      id: "template-instructions",
      label: "Faltan las instrucciones",
      short: "las instrucciones",
      valid: values.instructions.trim() !== "",
    },
    { id: "template-sla", label: "Falta elegir la política SLA", short: "la política SLA", valid: values.slaPolicyId !== "" },
    {
      id: "template-department",
      label: "Falta elegir el departamento fijo",
      short: "el departamento",
      valid: source === "ticket" || values.departmentId !== "",
    },
  ]);

  async function save() {
    if (saving) return;
    if (missing.length > 0) {
      focusFormField(missing[0].id);
      return;
    }
    setSaving(true);
    setError(null);
    const data = {
      ...values,
      departmentId: source === "fijo" ? Number(values.departmentId) : null,
      slaPolicyId: Number(values.slaPolicyId),
    };
    try {
      let saved = savedId ? await taskTemplatesApi.update(savedId, data) : await taskTemplatesApi.create(data);
      setSavedId(saved.id);
      for (const attachmentId of removed) {
        saved = await taskTemplatesApi.removeAttachment(saved.id, attachmentId);
        setRemoved((current) => current.filter((id) => id !== attachmentId));
      }
      if (files.length > 0) saved = await taskTemplatesApi.addAttachments(saved.id, files);
      onSaved(saved);
      requestClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo guardar la plantilla");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      touchFields
      maxWidth="max-w-xl"
      eyebrow={isEdit ? `Plantilla #${template.id}` : "Plantillas de tareas"}
      title={isEdit ? `Editar ${template.title}` : "Nueva plantilla"}
      description={
        isEdit
          ? "Los cambios valen para las próximas tareas; las ya creadas se quedan como están."
          : "Una plantilla es una tarea ya preparada: al elegirla, el título, las instrucciones y el SLA se llenan solos."
      }
      onClose={onClose}
      isExiting={isExiting}
      onRequestClose={requestClose}
      footer={
        <FormModalFooter
          formId="task-template-form"
          isEdit={isEdit}
          createLabel="Crear plantilla"
          isSubmitting={saving}
          onCancel={requestClose}
          size="sm"
          submit={
            <SubmitValidationButton
              formId="task-template-form"
              ready={missing.length === 0}
              busy={saving}
              missingItems={missing}
              onFocusField={focusFormField}
              hintText="Para guardar la plantilla, completa lo siguiente:"
            >
              {isEdit ? "Guardar cambios" : "Crear plantilla"}
            </SubmitValidationButton>
          }
        />
      }
    >
      <form
        id="task-template-form"
        noValidate
        className="flex flex-col gap-3 text-left"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
        onKeyDown={(event) => {
          if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
            event.preventDefault();
            void save();
          }
        }}
      >
        {error && <FormErrorNotice message={error} />}

        <FormDivider title="Qué hay que hacer" />
        <TextField
          size="sm"
          id="template-title"
          label="Título de la tarea"
          required
          maxLength={200}
          placeholder="Ej.: Revisión de calidad del lote"
          value={values.title}
          onChange={(event) => patch({ title: event.target.value })}
        />
        <InstructionsField
          id="template-instructions"
          value={values.instructions}
          onChange={(instructions) => patch({ instructions })}
        />

        <div id="template-sla">
          <SlaPolicyField
            embeddedSection
            sectionBorder
            required
            policies={policies}
            loading={loadingPolicies}
            value={values.slaPolicyId}
            onChange={(slaPolicyId) => patch({ slaPolicyId })}
          />
        </div>

        <FormDivider title="Material de apoyo" />
        <TaskEvidenceUpload
          files={files}
          onFilesChange={setFiles}
          onReportError={setError}
          label="Documentos que se copian en cada tarea (opcional)"
          dropzoneTitle="Adjuntar archivos"
          dropzoneHint="Instrucciones, formatos o referencias. Máx. 10 MB por archivo"
        />
        {template && template.attachments.length > 0 && (
          <TemplateAttachmentList attachments={template.attachments} removed={removed} onChange={setRemoved} />
        )}

        <FormDivider title="Departamento" />
        <TemplateDepartmentSection
          source={source}
          onSourceChange={setSource}
          departmentId={values.departmentId}
          onDepartmentChange={(departmentId) => patch({ departmentId })}
          departments={departments}
        />

        <FormDivider title="Disponibilidad" />
        <TemplateAvailability active={values.isActive} onChange={(isActive) => patch({ isActive })} />
      </form>
    </Modal>
  );
}
