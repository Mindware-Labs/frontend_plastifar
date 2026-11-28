import { AlertTriangle } from "lucide-react";
import { useState, type ComponentType, type ReactNode } from "react";
import { useModalAnimation } from "../../hooks/useModalAnimation";
import { FormErrorNotice } from "./FormErrorNotice";
import { Button } from "./Button";
import { Modal } from "./Modal";

export type ConfirmTone = "danger" | "warn";

export interface ConfirmDialogProps {
  /** danger = destructivo e irreversible; warn = reversible pero con consecuencia. */
  tone?: ConfirmTone;
  icon?: ComponentType<{ className?: string }>;
  eyebrow?: string;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  /** Si falla, el error se muestra aqui dentro y el dialogo no se cierra. */
  onConfirm: () => Promise<void> | void;
  onClose: () => void;
}

const toneClasses: Record<ConfirmTone, string> = {
  danger: "bg-brand-red/8 text-brand-red",
  warn: "bg-warn/10 text-warn",
};

export function ConfirmDialog({
  tone = "danger",
  icon: Icon = AlertTriangle,
  eyebrow,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancelar",
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { isExiting, requestClose } = useModalAnimation();

  async function handleConfirm() {
    setError(null);
    setIsRunning(true);
    try {
      await onConfirm();
      requestClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo completar la acción");
    } finally {
      setIsRunning(false);
    }
  }

  function handleCancel() {
    if (!isRunning) requestClose();
  }

  return (
    <Modal
      title={title}
      eyebrow={eyebrow}
      onClose={onClose}
      isExiting={isExiting}
      onRequestClose={handleCancel}
      footer={
        // Desktop: `contents` leaves both buttons in the modal's own footer row, untouched.
        // Phones: 44 px buttons sharing the full width; a long label wraps the row, confirm on top.
        <div className="contents max-sm:flex max-sm:w-full max-sm:flex-wrap-reverse max-sm:gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={handleCancel}
            disabled={isRunning}
            className="max-sm:h-11 max-sm:flex-auto"
          >
            {cancelLabel}
          </Button>
          {/* Lo destructivo va delineado en rojo sobre blanco; el rojo pleno se
              reserva para la accion afirmativa. El ambar (reversible con
              consecuencia) si es la primaria del dialogo. */}
          <Button
            type="button"
            variant={tone === "danger" ? "danger" : "primary"}
            onClick={handleConfirm}
            isLoading={isRunning}
            className="max-sm:h-11 max-sm:flex-auto"
          >
            {confirmLabel}
          </Button>
        </div>
      }
    >
      <div className="flex gap-4">
        <span
          aria-hidden
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-edge ${toneClasses[tone]}`}
        >
          <Icon className="h-5 w-5" />
        </span>

        <div className="flex flex-col gap-3">
          <div className="text-[13.5px] leading-relaxed text-brand-gray">{description}</div>
          {error && <FormErrorNotice message={error} />}
        </div>
      </div>
    </Modal>
  );
}
