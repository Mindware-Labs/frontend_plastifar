import { Boxes, Landmark, Store, Truck } from "lucide-react";
import { Controller, type Control, type FieldErrors, type UseFormRegister } from "react-hook-form";
import { TextField, type FieldState } from "../../../components/ui/Field";
import { FormDivider } from "../../../components/ui/FormDivider";
import { SegmentedChoice } from "../../../components/ui/SegmentedChoice";
import type { ClientType, SimilarClient } from "../../../types/clients";
import type { ClientFormValues } from "./clientFormModel";
import { SimilarClientsNotice } from "./SimilarClientsNotice";
import { useCurrentRegion } from "../../../hooks/useCurrentRegion";

const CLIENT_TYPE_ITEMS: { value: ClientType; label: string; icon: typeof Truck }[] = [
  { value: "Distribuidor", label: "Distribuidor", icon: Truck },
  { value: "Mayorista", label: "Mayorista", icon: Boxes },
  { value: "Detallista", label: "Detallista", icon: Store },
  { value: "Institucional", label: "Institucional", icon: Landmark },
];

interface ClientIdentitySectionProps {
  control: Control<ClientFormValues>;
  register: UseFormRegister<ClientFormValues>;
  errors: FieldErrors<ClientFormValues>;
  stateOf: (field: keyof ClientFormValues) => FieldState;
  similarClients: SimilarClient[];
  isEdit: boolean;
}

/** Nombre, RNC o NIT (con el aviso de fichas parecidas) y tipo de cliente. */
export function ClientIdentitySection({ control, register, errors, stateOf, similarClients, isEdit }: ClientIdentitySectionProps) {
  const { taxIdFieldLabel } = useCurrentRegion();
  return (
    <>
      <FormDivider title="Identificación" />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="sm:col-span-2">
          <TextField
            size="sm"
            label="Nombre o razón social"
            placeholder="Nombre legal o comercial"
            required
            state={stateOf("name")}
            error={errors.name?.message}
            {...register("name")}
          />
        </div>
        <div>
          <TextField
            size="sm"
            label={taxIdFieldLabel}
            placeholder="Opcional"
            state={stateOf("taxId")}
            error={errors.taxId?.message}
            {...register("taxId")}
          />
        </div>
      </div>

      <SimilarClientsNotice matches={similarClients} isEdit={isEdit} />

      <Controller
        name="type"
        control={control}
        render={({ field }) => (
          <SegmentedChoice
            label="Tipo de cliente"
            required
            options={CLIENT_TYPE_ITEMS}
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            error={errors.type?.message}
            gridClassName="grid-cols-2 sm:grid-cols-4"
          />
        )}
      />
    </>
  );
}
