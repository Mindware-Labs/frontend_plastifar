import { Controller, type Control, type FieldErrors } from "react-hook-form";
import { LookupField, SelectField, type FieldState } from "../../../components/ui/Field";
import { resolveClientLabel, searchClients } from "../../../lib/lookups";
import type { Contact } from "../../../types/clients";
import type { TaskFormValues } from "../taskSchema";
import { TaskFormSectionDivider } from "./taskFormParts";

interface TaskClientSectionProps {
  control: Control<TaskFormValues>;
  errors: FieldErrors<TaskFormValues>;
  stateOf: (field: keyof TaskFormValues) => FieldState;
  clientId: string;
  contacts: Contact[];
  onClientChosen: (clientId: string) => void;
  onContactChosen: () => void;
}

/** Cliente vinculado y su contacto; sin cliente no se puede elegir contacto. */
export function TaskClientSection({
  control,
  errors,
  stateOf,
  clientId,
  contacts,
  onClientChosen,
  onContactChosen,
}: TaskClientSectionProps) {
  return (
    <>
      <TaskFormSectionDivider title="Cliente y contacto" />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <Controller
          control={control}
          name="clientId"
          render={({ field }) => (
            <LookupField
              size="sm"
              label="Cliente vinculado"
              value={field.value}
              onChange={(value) => {
                field.onChange(value);
                onClientChosen(value);
              }}
              onBlur={field.onBlur}
              search={searchClients}
              resolveSelectedLabel={resolveClientLabel}
              placeholder="Sin cliente vinculado"
              searchPlaceholder="Buscar cliente…"
              clearLabel="Sin cliente vinculado"
              state={stateOf("clientId")}
              error={errors.clientId?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="contactId"
          render={({ field }) => (
            <SelectField
              size="sm"
              label="Contacto del cliente"
              value={field.value}
              onChange={(value) => {
                onContactChosen();
                field.onChange(value);
              }}
              onBlur={field.onBlur}
              disabled={clientId === ""}
              placeholder={clientId === "" ? "Primero elige el cliente" : "Sin contacto seleccionado"}
              options={[
                { value: "", label: "Sin contacto seleccionado" },
                ...contacts.map((contact) => ({
                  value: String(contact.id),
                  label: `${contact.firstName} ${contact.lastName}`,
                })),
              ]}
              state={stateOf("contactId")}
              error={errors.contactId?.message}
            />
          )}
        />
      </div>
    </>
  );
}
