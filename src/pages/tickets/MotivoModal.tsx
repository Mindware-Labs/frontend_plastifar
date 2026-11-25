import { zodResolver } from "@hookform/resolvers/zod";
import { AlertOctagon, AlertTriangle, Check, Clock, Flag, Power } from "lucide-react";
import { ListPlus, Pencil, Trash2 } from "lucide-react";
import React, { useEffect, useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { SubmitValidationButton } from "../../components/app/SubmitValidationButton";
import { buildValidationItems, focusFormField } from "../../lib/validationItems";
import { z } from "zod";
import { ApiError } from "../../api/client";
import { ticketsApi } from "../../api/tickets";
import { ticketTopicsApi } from "../../api/ticketTopics";
import { FormErrorNotice } from "../../components/ui/FormErrorNotice";
import { Button } from "../../components/ui/Button";
import { SelectField, TextField, type FieldState } from "../../components/ui/Field";
import { useReceipts } from "../../context/useReceipts";
import { useModalAnimation } from "../../hooks/useModalAnimation";
import { departmentPathOptions } from "../../lib/departments";
import type {
  DepartmentResponse,
  SaveTicketTopicRequest,
  TicketStaffOptionResponse,
  TicketTopicResponse,
  TicketTopicTaskTemplateResponse,
} from "../../types/api";
import { MotivoSplitScrim } from "./motivos/MotivoSplitScrim";
import { ticketTopicTaskTemplatesApi } from "../../api/ticketTopicTaskTemplates";
import { MotivoTaskTemplatePanel } from "./motivos/taskTemplates/MotivoTaskTemplatePanel";
import {
  draftToSaveInput,
  type PendingTaskTemplate,
  type TaskTemplateDraft,
} from "./motivos/taskTemplates/taskTemplateModel";
import { useMotivoTaskTemplates } from "./motivos/taskTemplates/useMotivoTaskTemplates";

type TemplateEditorState =
  | null
  | "create"
  | { type: "server"; template: TicketTopicTaskTemplateResponse }
  | { type: "pending"; clientKey: string };

const PRIORITIES: {
  value: "Emergencia" | "Alta" | "Normal" | "Baja";
  label: string;
  icon: typeof AlertOctagon;
  activeColor: string;
}[] = [
  { value: "Emergencia", label: "Emergencia", icon: AlertOctagon, activeColor: "text-red-600" },
  { value: "Alta", label: "Alta", icon: AlertTriangle, activeColor: "text-amber-600" },
  { value: "Normal", label: "Normal", icon: Clock, activeColor: "text-zinc-700" },
  { value: "Baja", label: "Baja", icon: Flag, activeColor: "text-zinc-500" },
];

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Al menos 2 caracteres")
    .max(120, "Máximo 120 caracteres"),
  departmentId: z.string().optional(),
  priority: z.enum(["Emergencia", "Alta", "Normal", "Baja"]),
  suggestedForm: z.string().nullable().optional(),
  isActive: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

function FormDivider({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-2 pt-2 border-t border-zinc-100 first:border-0 first:pt-0">
      <span className="font-heading text-[10px] font-bold uppercase tracking-[0.08em] text-zinc-400 select-none">
        {title}
      </span>
      <div className="h-px flex-1 bg-zinc-100" />
    </div>
  );
}

interface MotivoModalProps {
  /** Sin motivo = alta. */
  topic?: TicketTopicResponse;
  departments: DepartmentResponse[];
  onClose: () => void;
  onSaved: () => void;
}

export function MotivoModal({ topic, departments, onClose, onSaved }: MotivoModalProps) {
  const isEdit = topic !== undefined;
  const receipts = useReceipts();
  const [formError, setFormError] = useState<string | null>(null);
  const { isExiting, requestClose } = useModalAnimation();
  const [resolvedTopicId, setResolvedTopicId] = useState<number | null>(topic?.id ?? null);
  const taskTemplates = useMotivoTaskTemplates(resolvedTopicId);
  const [assignableStaff, setAssignableStaff] = useState<TicketStaffOptionResponse[]>([]);
  const [templateEditor, setTemplateEditor] = useState<TemplateEditorState>(null);
  const [pendingTemplates, setPendingTemplates] = useState<PendingTaskTemplate[]>([]);

  const templateCount = taskTemplates.items.length + pendingTemplates.length;

  useEffect(() => {
    ticketsApi
      .createOptions()
      .then((opts) => setAssignableStaff(opts.assignableStaff))
      .catch(() => setAssignableStaff([]));
  }, []);

  const {
    control,
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, touchedFields, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: {
      name: topic?.name ?? "",
      departmentId:
        topic?.defaultDepartmentId != null ? String(topic.defaultDepartmentId) : "",
      priority: (topic?.defaultPriority as FormValues["priority"]) ?? "Normal",
      suggestedForm: topic?.suggestedForm ?? "",
      isActive: topic?.isActive ?? true,
    },
  });

  const motivoName = useWatch({ control, name: "name" }) ?? "";
  const motivoDepartmentId = useWatch({ control, name: "departmentId" }) ?? "";
  const templateDepartment = useMemo(() => {
    const id = motivoDepartmentId.trim() ? Number(motivoDepartmentId) : null;
    return { id, name: departments.find((d) => d.id === id)?.name ?? null };
  }, [motivoDepartmentId, departments]);
  const motivoMissing = useMemo(
    () =>
      buildValidationItems([
        {
          id: "motivo-name",
          label: "Falta el nombre del motivo",
          short: "el nombre",
          valid: motivoName.trim().length >= 2,
        },
      ]),
    [motivoName],
  );

  function stateOf(field: keyof FormValues): FieldState {
    if (errors[field]) return "error";
    return touchedFields[field] ? "valid" : "idle";
  }

  async function flushPendingTemplates(topicId: number) {
    if (pendingTemplates.length === 0) return;
    let order = taskTemplates.items.length;
    for (const pending of pendingTemplates) {
      await ticketTopicTaskTemplatesApi.create(topicId, draftToSaveInput(pending, order));
      order += 1;
    }
    setPendingTemplates([]);
    await taskTemplates.refresh();
  }

  async function handleSaveTemplate(draft: TaskTemplateDraft, editing: TicketTopicTaskTemplateResponse | null) {
    if (resolvedTopicId != null) {
      if (editing) {
        await taskTemplates.saveDraft(draft, editing);
        return;
      }
      await ticketTopicTaskTemplatesApi.create(
        resolvedTopicId,
        draftToSaveInput(draft, templateCount),
      );
      await taskTemplates.refresh();
      return;
    }

    if (templateEditor && typeof templateEditor === "object" && templateEditor.type === "pending") {
      setPendingTemplates((prev) =>
        prev.map((p) => (p.clientKey === templateEditor.clientKey ? { ...p, ...draft, clientKey: p.clientKey } : p)),
      );
      return;
    }

    setPendingTemplates((prev) => [...prev, { ...draft, clientKey: crypto.randomUUID() }]);
  }

  async function onSubmit(values: FormValues) {
    setFormError(null);

    const input: SaveTicketTopicRequest = {
      name: values.name.trim(),
      defaultDepartmentId: values.departmentId?.trim()
        ? Number(values.departmentId)
        : null,
      defaultPriority: values.priority,
      suggestedForm: values.suggestedForm || null,
      isActive: values.isActive,
    };

    try {
      let topicId: number;
      if (isEdit && topic) {
        await ticketTopicsApi.update(topic.id, input);
        topicId = topic.id;
        setResolvedTopicId(topic.id);
      } else {
        const created = await ticketTopicsApi.create(input);
        topicId = created.id;
        setResolvedTopicId(created.id);
      }
      await flushPendingTemplates(topicId);
      receipts.done({
        action: isEdit ? "editar-motivo" : "crear-motivo",
        title: isEdit ? "Motivo actualizado" : "Motivo creado exitosamente",
        detail: input.name,
      });
      onSaved();
      if (templateEditor === null) requestClose();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setError("name", { message: err.message });
        setFocus("name");
        return;
      }
      const fallback = isEdit ? "No se pudo guardar el motivo" : "No se pudo crear el motivo";
      setFormError(err instanceof ApiError ? err.message : fallback);
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLFormElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      void handleSubmit(onSubmit)();
    }
  }

  const eyebrow = resolvedTopicId ? `Tickets · Motivo #${resolvedTopicId}` : "Tickets · Motivos";
  const title = isEdit && topic ? `Editar ${topic.name}` : "Nuevo motivo";

  const motivoForm = (
    <form
      id="motivo-form"
      onSubmit={handleSubmit(onSubmit)}
      onKeyDown={handleKeyDown}
      noValidate
      className="flex flex-col gap-3 text-left"
    >
      {formError && <FormErrorNotice message={formError} />}

      <FormDivider title="Identificación" />

      <TextField
        id="motivo-name"
        size="sm"
        label="Nombre del motivo"
        placeholder="Ej. Reclamación de calidad, Devolución, Faltante de despacho…"
        required
        maxLength={120}
        state={stateOf("name")}
        error={errors.name?.message}
        {...register("name")}
      />

      <Controller
        name="departmentId"
        control={control}
        render={({ field }) => (
          <SelectField
            id="motivo-department"
            size="sm"
            label="Departamento predeterminado"
            searchable
            name={field.name}
            value={field.value ?? ""}
            onChange={field.onChange}
            onBlur={field.onBlur}
            placeholder="Sin departamento (opcional)…"
            options={[
              { value: "", label: "Sin departamento" },
              ...departmentPathOptions(departments),
            ]}
            state={stateOf("departmentId")}
            error={errors.departmentId?.message}
          />
        )}
      />

      <FormDivider title="Comportamiento y Reglas" />

      <Controller
        name="priority"
        control={control}
        render={({ field }) => (
          <div className="flex flex-col gap-1.5">
            <label className="font-heading text-[11.5px] font-semibold text-faint">
              Prioridad predeterminada <span className="text-brand-red">*</span>
            </label>
            <div
              role="radiogroup"
              aria-label="Prioridad predeterminada"
              className="grid grid-cols-2 sm:grid-cols-4 gap-1 rounded-lg border border-zinc-200 bg-zinc-50/70 p-0.5"
            >
              {PRIORITIES.map((item) => {
                const isSelected = field.value === item.value;
                const Icon = item.icon;
                return (
                  <button
                    key={item.value}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => field.onChange(item.value)}
                    className={`inline-flex h-7 max-sm:h-9 items-center justify-center gap-1.5 rounded-md px-2 text-[12px] transition-all cursor-pointer select-none ${
                      isSelected
                        ? "border border-zinc-200 bg-white font-semibold text-zinc-900 shadow-2xs"
                        : "border border-transparent font-medium text-zinc-600 hover:text-zinc-900 hover:bg-white/50"
                    }`}
                  >
                    <Icon
                      className={`h-3 w-3 shrink-0 ${isSelected ? item.activeColor : "text-zinc-400"}`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      />

      <FormDivider title="Tareas predefinidas" />

      <div className="flex flex-col gap-2 rounded-lg border border-zinc-200 bg-zinc-50/50 p-3">
        <p className="text-[11.5px] text-zinc-600">
          Al crear un ticket con este motivo, el sistema añadirá estas tareas automáticamente.
        </p>
        {(pendingTemplates.length > 0 || taskTemplates.items.length > 0) && (
          <ul className="space-y-1">
            {pendingTemplates.map((item) => (
              <li
                key={item.clientKey}
                className="flex items-center justify-between gap-2 rounded-md border border-dashed border-zinc-300 bg-white px-2 py-1.5 text-[12px]"
              >
                <span className="truncate font-medium text-zinc-800">
                  {item.title}
                  <span className="ml-1 text-[10px] text-zinc-400">(pendiente)</span>
                </span>
                <span className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    className="inline-flex h-7 w-7 max-sm:h-9 max-sm:w-9 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100"
                    onClick={() => setTemplateEditor({ type: "pending", clientKey: item.clientKey })}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    className="inline-flex h-7 w-7 max-sm:h-9 max-sm:w-9 items-center justify-center rounded-md text-zinc-500 hover:bg-red-50 hover:text-brand-red"
                    onClick={() =>
                      setPendingTemplates((prev) => prev.filter((p) => p.clientKey !== item.clientKey))
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </span>
              </li>
            ))}
            {taskTemplates.items.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-md border border-zinc-200 bg-white px-2 py-1.5 text-[12px]"
              >
                <span className="truncate font-medium text-zinc-800">{item.title}</span>
                <span className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    className="inline-flex h-7 w-7 max-sm:h-9 max-sm:w-9 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100"
                    aria-label={`Editar ${item.title}`}
                    onClick={() => setTemplateEditor({ type: "server", template: item })}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    className="inline-flex h-7 w-7 max-sm:h-9 max-sm:w-9 items-center justify-center rounded-md text-zinc-500 hover:bg-red-50 hover:text-brand-red"
                    aria-label={`Eliminar ${item.title}`}
                    onClick={() => void taskTemplates.remove(item.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="w-full sm:w-auto"
          onClick={() => setTemplateEditor("create")}
        >
          <ListPlus className="h-3.5 w-3.5" />
          Crear tarea predefinida
        </Button>
      </div>

      <Controller
        name="suggestedForm"
        control={control}
        render={({ field }) => (
          <SelectField
            size="sm"
            label="Formulario sugerido (Opcional)"
            value={field.value ?? ""}
            onChange={(val) => field.onChange(val ? val : null)}
            options={[
              { value: "", label: "Ninguno (ticket estándar)" },
              { value: "Reclamacion", label: "PF-FOR-034 · Reclamación de clientes" },
              { value: "RetiroMercancia", label: "PF-FOR-068 · Solicitud de retiro de mercancía" },
              { value: "DiscrepanciaCarga", label: "PF-FOR-291 · Discrepancia de carga" },
              { value: "Hca", label: "PF-FOR-109 · Hecho, Causa y Acción (HCA)" },
            ]}
            state={stateOf("suggestedForm")}
            error={errors.suggestedForm?.message}
          />
        )}
      />

      {isEdit && topic && (
        <>
          <FormDivider title="Disponibilidad" />
          <Controller
            name="isActive"
            control={control}
            render={({ field }) => (
              <div className="flex flex-col gap-1.5">
                <label className="font-heading text-[11.5px] font-semibold text-faint">Estado del motivo</label>
                <div
                  role="radiogroup"
                  aria-label="Estado del motivo"
                  className="grid grid-cols-2 gap-1 rounded-lg border border-zinc-200 bg-zinc-50/70 p-0.5"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={field.value === true}
                    onClick={() => field.onChange(true)}
                    className={`inline-flex h-7 max-sm:h-9 items-center justify-center gap-1.5 rounded-md px-2 text-[12px] ${
                      field.value === true
                        ? "border border-zinc-200 bg-white font-semibold text-zinc-900 shadow-2xs"
                        : "border border-transparent font-medium text-zinc-600"
                    }`}
                  >
                    <Check className={`h-3 w-3 ${field.value === true ? "text-emerald-600" : "text-zinc-400"}`} />
                    <span>Activo</span>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={field.value === false}
                    onClick={() => field.onChange(false)}
                    className={`inline-flex h-7 max-sm:h-9 items-center justify-center gap-1.5 rounded-md px-2 text-[12px] ${
                      field.value === false
                        ? "border border-zinc-200 bg-white font-semibold text-zinc-900 shadow-2xs"
                        : "border border-transparent font-medium text-zinc-600"
                    }`}
                  >
                    <Power className={`h-3 w-3 ${field.value === false ? "text-brand-red" : "text-zinc-400"}`} />
                    <span>Inactivo</span>
                  </button>
                </div>
              </div>
            )}
          />
          {topic.ticketCount > 0 && (
            <p className="text-[11.5px] text-zinc-500">
              {topic.ticketCount === 1
                ? "1 ticket usa este motivo actualmente."
                : `${topic.ticketCount} tickets usan este motivo actualmente.`}
            </p>
          )}
        </>
      )}
    </form>
  );

  const motivoFooter = (
    <div className="flex w-full items-center justify-between gap-3">
      <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-zinc-400 select-none">
        <kbd className="rounded border border-zinc-200 bg-zinc-100 px-1 py-0.5 text-[10px] font-mono text-zinc-500">
          Ctrl
        </kbd>
        <span>+</span>
        <kbd className="rounded border border-zinc-200 bg-zinc-100 px-1 py-0.5 text-[10px] font-mono text-zinc-500">
          Enter
        </kbd>
        <span className="ml-0.5">para guardar</span>
      </span>
      <div className="flex items-center gap-2 ml-auto">
        <Button type="button" variant="secondary" size="sm" onClick={requestClose}>
          Cancelar
        </Button>
        <SubmitValidationButton
          formId="motivo-form"
          ready={motivoMissing.length === 0}
          busy={isSubmitting}
          missingItems={motivoMissing}
          onFocusField={focusFormField}
          hintText="Para guardar el motivo, completa lo siguiente:"
        >
          {isEdit ? "Guardar cambios" : "Crear motivo"}
        </SubmitValidationButton>
      </div>
    </div>
  );

  const editingServer =
    typeof templateEditor === "object" && templateEditor?.type === "server" ? templateEditor.template : null;
  const editingPending =
    typeof templateEditor === "object" && templateEditor?.type === "pending"
      ? pendingTemplates.find((p) => p.clientKey === templateEditor.clientKey)
      : undefined;

  return (
    <MotivoSplitScrim
      eyebrow={eyebrow}
      title={title}
      description={
        templateEditor !== null
          ? "Completa el motivo y la plantilla; al guardar el motivo se persisten ambos."
          : isEdit
            ? "Configura la clasificación, el departamento asignado y las reglas del motivo."
            : "Define un motivo para clasificar y enrutar los tickets en el sistema."
      }
      onClose={onClose}
      isExiting={isExiting}
      onRequestClose={requestClose}
      left={motivoForm}
      right={
        templateEditor !== null ? (
          <MotivoTaskTemplatePanel
            templates={[...taskTemplates.items, ...pendingTemplates.map((p, i) => ({
              id: -i - 1,
              topicId: resolvedTopicId ?? 0,
              sortOrder: i,
              title: p.title,
              description: p.description,
              assigneeMode: p.assigneeMode,
              assignedStaffId: p.assignedStaffId ? Number(p.assignedStaffId) : null,
              assignedStaffName: null,
              dueQty: p.dueQty ? Number(p.dueQty) : null,
              dueUnit: p.dueQty ? p.dueUnit : null,
              attachments: [],
              updatedAt: "",
            }))]}
            assignableStaff={assignableStaff}
            department={templateDepartment}
            editing={editingServer}
            initialDraft={editingPending}
            onClose={() => setTemplateEditor(null)}
            onSaved={() => setTemplateEditor(null)}
            onSave={handleSaveTemplate}
          />
        ) : null
      }
      footer={motivoFooter}
    />
  );
}
