import type { ReactNode } from "react";
import { Button } from "../../../components/ui/Button";
import { Modal } from "../../../components/ui/Modal";
import { Select } from "../../../components/ui/Select";
import { BULK_PRIORITY_OPTIONS } from "./ticketListModel";
import type { TicketBulkActions } from "./useTicketBulkActions";

interface BulkModalProps {
  title: string;
  description: string;
  submitLabel: string;
  submitting: boolean;
  onClose: () => void;
  onSubmit: () => void;
  children: ReactNode;
}

function BulkModal({ title, description, submitLabel, submitting, onClose, onSubmit, children }: BulkModalProps) {
  return (
    <Modal
      eyebrow="Tickets · Acciones en lote"
      title={title}
      description={description}
      onClose={onClose}
      footer={({ requestClose }) => (
        <>
          <Button type="button" variant="secondary" onClick={requestClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button type="button" isLoading={submitting} onClick={onSubmit}>
            {submitLabel}
          </Button>
        </>
      )}
    >
      <div className="flex flex-col gap-4">{children}</div>
    </Modal>
  );
}

/** Diálogos de asignar y de cambiar prioridad a los tickets marcados. */
export function TicketBulkModals({ bulk, selectedCount }: { bulk: TicketBulkActions; selectedCount: number }) {
  if (bulk.bulkModal === "asignar") {
    return (
      <BulkModal
        title="Asignar tickets"
        description={`Elige quién atenderá los ${selectedCount} tickets seleccionados.`}
        submitLabel="Asignar"
        submitting={bulk.bulkSubmitting}
        onClose={bulk.closeBulkModal}
        onSubmit={bulk.assign}
      >
        <div className="flex flex-col gap-1.5">
          <label htmlFor="bulk-staff" className="font-heading text-[11.5px] font-semibold text-faint">
            Colaborador
          </label>
          <Select
            id="bulk-staff"
            value={bulk.bulkStaffId}
            onChange={bulk.setBulkStaffId}
            options={[
              { value: "", label: "Sin asignar" },
              ...bulk.staffOptions.map((s) => ({ value: String(s.id), label: s.fullName, hint: s.primaryDepartmentName ?? undefined })),
            ]}
          />
        </div>
        <p className="text-[12px] leading-relaxed text-subtle">
          Solo se asignan los tickets de departamentos a los que esa persona tiene acceso. Los solucionados o cancelados
          se omiten.
        </p>
      </BulkModal>
    );
  }

  if (bulk.bulkModal === "prioridad") {
    return (
      <BulkModal
        title="Cambiar prioridad"
        description={`Nueva prioridad para los ${selectedCount} tickets seleccionados.`}
        submitLabel="Cambiar prioridad"
        submitting={bulk.bulkSubmitting}
        onClose={bulk.closeBulkModal}
        onSubmit={bulk.changePriority}
      >
        <div className="flex flex-col gap-1.5">
          <label htmlFor="bulk-priority" className="font-heading text-[11.5px] font-semibold text-faint">
            Prioridad
          </label>
          <Select
            id="bulk-priority"
            value={bulk.bulkPriority}
            onChange={bulk.setBulkPriority}
            options={BULK_PRIORITY_OPTIONS}
          />
        </div>
        <p className="text-[12px] leading-relaxed text-subtle">
          La fecha límite de SLA se recalcula con la política de la nueva prioridad.
        </p>
      </BulkModal>
    );
  }

  return null;
}
