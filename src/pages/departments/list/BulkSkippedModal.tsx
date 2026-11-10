import type { BulkDepartmentSkipped } from "../../../api/departments";
import { Button } from "../../../components/ui/Button";
import { Modal } from "../../../components/ui/Modal";

interface BulkSkippedModalProps {
  deleted: number;
  skipped: BulkDepartmentSkipped[];
  onClose: () => void;
}

/**
 * Cierre de un borrado en lote que no pudo con todo.
 *
 * El servidor aplica a cada departamento las mismas comprobaciones que al
 * borrado individual y devuelve, por cada uno que dejó en su sitio, el primer
 * motivo que lo impide. Se listan tal cual: el motivo ya dice qué resolver.
 */
export function BulkSkippedModal({ deleted, skipped, onClose }: BulkSkippedModalProps) {
  const omitted = skipped.length;
  return (
    <Modal
      size="md"
      title={omitted === 1 ? "Un departamento no se eliminó" : `${omitted} departamentos no se eliminaron`}
      description={
        deleted > 0
          ? `Se eliminaron ${deleted} ${deleted === 1 ? "departamento" : "departamentos"}. Estos siguen en su sitio:`
          : "Ninguno de los seleccionados se pudo eliminar:"
      }
      onClose={onClose}
      footer={({ requestClose }) => (
        <div className="ml-auto">
          <Button type="button" size="sm" onClick={requestClose}>
            Entendido
          </Button>
        </div>
      )}
    >
      <ul className="divide-y divide-line">
        {skipped.map((entry) => (
          <li key={entry.id} className="py-2.5 first:pt-0 last:pb-0">
            <p className="text-[13.5px] font-medium text-ink">{entry.name}</p>
            <p className="mt-0.5 text-[13px] leading-snug text-subtle">{entry.reason}</p>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
