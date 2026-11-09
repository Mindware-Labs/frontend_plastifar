import type { UseFormRegister } from "react-hook-form";
import { CheckboxField } from "../../../components/ui/Field";
import { FormDivider } from "../../../components/ui/FormDivider";
import type { SlaPolicyType } from "../../../types/settings";
import type { SlaFormValues } from "./slaFormModel";

interface SlaBehaviorSectionProps {
  register: UseFormRegister<SlaFormValues>;
  selectedType: SlaPolicyType;
  selectedPriority: string;
  isEdit: boolean;
}

export function SlaBehaviorSection({
  register,
  selectedType,
  selectedPriority,
  isEdit,
}: SlaBehaviorSectionProps) {
  return (
    <>
      <FormDivider title="Comportamiento" />

      <div className="flex flex-col gap-2">
        <CheckboxField
          label={`Predeterminada para ${selectedType === "Tarea" ? "tareas" : "tickets"} (${selectedPriority.toLowerCase()})`}
          description="Se aplica automáticamente cuando no se indique una política específica."
          {...register("isDefault")}
        />

        {isEdit && (
          <CheckboxField
            label="Política activa"
            description="Si se desmarca, deja de estar disponible para nuevas asignaciones."
            {...register("isActive")}
          />
        )}
      </div>
    </>
  );
}
