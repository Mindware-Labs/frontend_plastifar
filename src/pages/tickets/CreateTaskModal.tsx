import { useState } from "react";
import { Modal } from "../../components/ui/Modal";
import type { TicketStaffOptionResponse } from "../../types/api";
import { CreateTaskAssignStep } from "./createTask/CreateTaskAssignStep";
import { CreateTaskDetailStep } from "./createTask/CreateTaskDetailStep";
import { CreateTaskFooter } from "./createTask/CreateTaskFooter";
import { localDateString, TITLE_REQUIRED, type CreateTaskStep } from "./createTask/createTaskModel";
import { CreateTaskStepNav } from "./createTask/CreateTaskStepNav";
import { useCreateTaskForm } from "./createTask/useCreateTaskForm";
import { useStepTransition } from "./createTask/useStepTransition";

interface CreateTaskModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (formData: FormData) => Promise<void>;
  assignableStaff: TicketStaffOptionResponse[];
  currentStaffId: number;
  ticketDepartmentId?: number | null;
  ticketDepartmentName?: string | null;
}

/** Al cerrar (crear, cancelar o clic fuera) el diálogo se desmonta y la próxima tarea empieza en blanco. */
export function CreateTaskModal({ open, ...props }: CreateTaskModalProps) {
  if (!open) return null;
  return <CreateTaskDialog {...props} />;
}

/** Tarea interna del ticket en dos pasos: detalle, y luego responsable y plazo. */
function CreateTaskDialog({
  onClose,
  onCreate,
  assignableStaff,
  currentStaffId,
  ticketDepartmentId,
  ticketDepartmentName,
}: Omit<CreateTaskModalProps, "open">) {
  const form = useCreateTaskForm();
  const { step, goTo, wrapRef, panelRef } = useStepTransition<CreateTaskStep>(0);
  const [today] = useState(() => localDateString(new Date()));

  const handleContinue = () => {
    if (form.validateDetail()) goTo(1);
  };

  const create = () => void form.save(onCreate, onClose, () => goTo(0));

  /** El paso 2 exige título; si falta, se avisa sin moverse. */
  const selectStep = (next: CreateTaskStep) => {
    if (next === 0) goTo(0);
    else if (form.title.trim()) goTo(1);
    else form.fail(TITLE_REQUIRED);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Enter en el primer paso avanza al siguiente; solo el último paso crea la tarea.
    if (step === 0) {
      handleContinue();
      return;
    }
    create();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      create();
    }
  };

  return (
    <Modal
      touchFields
      settle={form.settle}
      onClose={() => {
        if (!form.saving) onClose();
      }}
      title="Nueva tarea para este ticket"
      description="Asigna una acción interna (investigación, verificación, reclamo con fábrica) a ti o a otro colaborador."
      eyebrow="Tareas internas"
      maxWidth="max-w-xl"
      footer={
        <CreateTaskFooter
          step={step}
          saving={form.saving}
          error={form.error}
          missing={form.missing}
          onCancel={onClose}
          onBack={() => goTo(0)}
          onContinue={handleContinue}
          onCreate={create}
        />
      }
    >
      <form onSubmit={handleSubmit} onKeyDown={handleKeyDown} className="space-y-4">
        <CreateTaskStepNav step={step} onSelect={selectStep} />

        <div ref={wrapRef} className="-mx-1 -mb-1 px-1 pb-1">
          <div ref={panelRef} className="space-y-4">
            {step === 0 ? (
              <CreateTaskDetailStep form={form} />
            ) : (
              <CreateTaskAssignStep
                form={form}
                assignableStaff={assignableStaff}
                currentStaffId={currentStaffId}
                ticketDepartmentId={ticketDepartmentId}
                ticketDepartmentName={ticketDepartmentName}
                minDate={today}
              />
            )}
          </div>
        </div>
      </form>
    </Modal>
  );
}
