import { useEffect, useState, type FormEvent } from "react";
import { ticketsApi } from "../../../../api/tickets";
import { AssigneeStaffSelect } from "../../../../components/app/AssigneeStaffSelect";
import { Button } from "../../../../components/ui/Button";
import { TextField } from "../../../../components/ui/Field";
import { Modal } from "../../../../components/ui/Modal";
import { Spinner } from "../../../../components/ui/Spinner";
import { useAuth } from "../../../../context/useAuth";
import { useReceipts } from "../../../../context/useReceipts";
import { useSettle } from "../../../../hooks/useSettle";
import type { TicketDetailResponse, TicketStaffOptionResponse } from "../../../../types/api";

interface TicketAssignModalProps {
  ticket: Pick<TicketDetailResponse, "id" | "number" | "assignedStaffId" | "departmentId" | "departmentName">;
  assignableStaff: TicketStaffOptionResponse[];
  /** Vuelve a pedir la lista compartida; debe ser estable entre renders. */
  reloadAssignableStaff: () => Promise<void>;
  onClose: () => void;
  refreshTicket: () => Promise<void>;
}

export function TicketAssignModal({
  ticket,
  assignableStaff,
  reloadAssignableStaff,
  onClose,
  refreshTicket,
}: TicketAssignModalProps) {
  const receipts = useReceipts();
  const { user } = useAuth();
  const currentStaffId = user?.staffId ?? 0;
  const [selectedStaffId, setSelectedStaffId] = useState(ticket.assignedStaffId ? String(ticket.assignedStaffId) : "");
  const [comment, setComment] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const needsStaff = assignableStaff.length === 0;
  const [loadingStaff, setLoadingStaff] = useState(needsStaff);
  const [settle, triggerSettle] = useSettle();
  const unchanged = selectedStaffId === (ticket.assignedStaffId ? String(ticket.assignedStaffId) : "");

  // Si la carga inicial de la ficha falló, la lista se pide al abrir.
  useEffect(() => {
    if (!needsStaff) return;
    reloadAssignableStaff()
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "No se pudo cargar el personal asignable."))
      .finally(() => setLoadingStaff(false));
  }, [needsStaff, reloadAssignableStaff]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (unchanged) return;
    try {
      setAssigning(true);
      setError(null);
      await ticketsApi.assign(ticket.id, {
        staffId: selectedStaffId ? parseInt(selectedStaffId, 10) : null,
        comment: comment.trim() || undefined,
      });
      onClose();
      await refreshTicket();
      receipts.done({
        action: "asignar-ticket",
        title: selectedStaffId ? "Ticket asignado" : "Asignación retirada",
        detail: ticket.number,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al asignar");
      triggerSettle();
    } finally {
      setAssigning(false);
    }
  };

  return (
    <Modal
      touchFields
      settle={settle}
      eyebrow={ticket.number}
      title="Asignar ticket"
      description="Puedes asignarlo a cualquier colaborador activo. El ticket sigue en su departamento y la persona lo verá en Asignaciones."
      maxWidth="max-w-md"
      onClose={() => {
        if (!assigning) onClose();
      }}
      footer={
        <>
          <Button type="button" variant="secondary" size="sm" disabled={assigning} onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form="assign-ticket-form"
            size="sm"
            isLoading={assigning}
            disabled={unchanged}
            tone={error ? "ink" : "primary"}
            toneLabel={error}
          >
            Guardar asignación
          </Button>
        </>
      }
    >
      <form id="assign-ticket-form" onSubmit={handleSubmit} className="space-y-3">
        {loadingStaff ? (
          <div className="flex justify-center py-6">
            <Spinner size="sm" label="Cargando colaboradores…" />
          </div>
        ) : (
          <>
            <AssigneeStaffSelect
              id="assign-staff-select"
              label="Colaborador"
              assignableStaff={assignableStaff}
              departmentId=""
              assignmentProblem={null}
              value={selectedStaffId}
              onChange={(val) => {
                setSelectedStaffId(val);
                if (error) setError(null);
              }}
              currentStaffId={currentStaffId}
              placeholder="Sin asignar"
              emptyOptionLabel="Sin asignar"
            />
            <TextField
              id="assign-comment-input"
              label="Comentario"
              size="sm"
              hint="Opcional: por qué cambia la persona responsable."
              value={comment}
              onChange={(event) => {
                setComment(event.target.value);
                if (error) setError(null);
              }}
              placeholder="Ej.: reasignado para soporte de producto"
            />
          </>
        )}
      </form>
    </Modal>
  );
}
