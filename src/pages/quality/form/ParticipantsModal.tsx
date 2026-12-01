import { Plus, Trash2 } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { APPLE_LIST_ENTER_MS } from "../../../hooks/useAppleListMotion";
import { prefersReducedMotion } from "../../../hooks/motion";
import { AppleMotionBlock } from "../../../components/ui/AppleMotionBlock";
import { Button } from "../../../components/ui/Button";
import { Modal } from "../../../components/ui/Modal";
import { RowAction } from "../../../components/ui/RowAction";
import type { useHcaParticipants } from "./useHcaRows";

interface ParticipantsModalProps {
  participants: ReturnType<typeof useHcaParticipants>;
  renderCell: (index: number, rowId: string) => ReactNode;
  onClose: () => void;
}

/** Todos los participantes, uno por fila; se editan sobre el mismo formulario. */
export function ParticipantsModal({ participants, renderCell, onClose }: ParticipantsModalProps) {
  const total = participants.fields.length;
  const lastRowRef = useRef<HTMLLIElement>(null);
  const previousTotal = useRef(total - 1);

  // La fila nueva se acompaña hasta la vista cuando termina de desplegarse.
  useEffect(() => {
    const grew = total > previousTotal.current;
    previousTotal.current = total;
    if (!grew) return;
    const reduced = prefersReducedMotion();
    const timer = window.setTimeout(
      () => lastRowRef.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "nearest" }),
      reduced ? 0 : APPLE_LIST_ENTER_MS,
    );
    return () => window.clearTimeout(timer);
  }, [total]);

  return (
    <Modal
      title="Participantes"
      eyebrow="PF-FOR-109 · Hecho, Causa y Acción"
      description={`${total} ${total === 1 ? "participante" : "participantes"} en esta hoja.`}
      size="lg"
      touchFields
      onClose={onClose}
      footer={({ requestClose }) => (
        <div className="flex w-full items-center justify-between gap-3">
          <Button type="button" size="sm" variant="secondary" onClick={participants.add}>
            <Plus className="h-3.5 w-3.5" />
            Agregar participante
          </Button>
          <Button type="button" size="sm" onClick={requestClose}>
            Listo
          </Button>
        </div>
      )}
    >
      <ol className="flex flex-col">
        {participants.fields.map((field, index) => (
          <li key={field.id} ref={index === total - 1 ? lastRowRef : undefined} className="min-w-0">
            <AppleMotionBlock phase={participants.motion.phaseFor(field.id)} rowPreset="composer">
              <div className="pb-3">
                <label
                  htmlFor={`hca-participant-${field.id}`}
                  className="mb-1 block font-heading text-[11.5px] font-semibold text-faint"
                >
                  {index === 0 ? "Elaboró" : `Participante ${index + 1}`}
                </label>
                <div className="flex items-start gap-1">
                  <div className="min-w-0 flex-1">{renderCell(index, field.id)}</div>
                  <div className="flex w-7 shrink-0 justify-center pt-0.5">
                    {index > 0 && (
                      <RowAction
                        label="Quitar participante"
                        icon={Trash2}
                        danger
                        disabled={participants.motion.isExiting(field.id)}
                        onClick={() => participants.remove(index)}
                      />
                    )}
                  </div>
                </div>
              </div>
            </AppleMotionBlock>
          </li>
        ))}
      </ol>
    </Modal>
  );
}
