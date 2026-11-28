import { Button } from "../../../components/ui/Button";
import { SelectField } from "../../../components/ui/Field";
import { Modal } from "../../../components/ui/Modal";

interface BulkSedeModalProps {
  selectedCount: number;
  busy: boolean;
  sedeId: string;
  options: { value: string; label: string }[];
  onSedeChange: (sedeId: string) => void;
  onSave: () => Promise<void>;
  onClose: () => void;
}

/** Elige la sede destino para los departamentos seleccionados. */
export function BulkSedeModal({ selectedCount, busy, sedeId, options, onSedeChange, onSave, onClose }: BulkSedeModalProps) {
  return (
    <Modal
      size="sm"
      touchFields
      title={`Cambiar sede (${selectedCount} departamentos)`}
      description="Elige la sede a la que deseas asignar los departamentos seleccionados."
      onClose={onClose}
      footer={
        <div className="ml-auto flex items-center gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Cancelar
          </Button>
          <Button size="sm" isLoading={busy} disabled={sedeId === ""} onClick={onSave}>
            Guardar cambios
          </Button>
        </div>
      }
    >
      <SelectField
        size="sm"
        searchable
        label="Sede destino"
        value={sedeId}
        onChange={onSedeChange}
        placeholder="Elige una sede"
        options={options}
        required
      />
    </Modal>
  );
}
