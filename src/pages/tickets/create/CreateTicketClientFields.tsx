import { Controller, type Control, type FieldErrors } from "react-hook-form";
import { SelectField, type FieldState } from "../../../components/ui/Field";
import type { TicketContactOption, TicketCreateOptionsResponse } from "../../../types/api";
import { CreateTicketDivider } from "./createTicketParts";
import { contactOptionLabel, type CreateTicketValues } from "./createTicketModel";

interface CreateTicketClientFieldsProps {
  control: Control<CreateTicketValues>;
  errors: FieldErrors<CreateTicketValues>;
  stateOf: (field: keyof CreateTicketValues) => FieldState;
  catalogs: TicketCreateOptionsResponse | null;
  loadingCatalogs: boolean;
  hasClient: boolean;
  contactOptions: TicketContactOption[];
  onClearClient: () => void;
}

/** Cliente registrado y su contacto; con cliente elegido se ofrece quitarlo. */
export function CreateTicketClientFields({
  control,
  errors,
  stateOf,
  catalogs,
  loadingCatalogs,
  hasClient,
  contactOptions,
  onClearClient,
}: CreateTicketClientFieldsProps) {
  return (
    <>
      <CreateTicketDivider
        title="Cliente y contacto"
        aside={
          hasClient ? (
            <button
              type="button"
              onClick={onClearClient}
              className="cursor-pointer rounded font-medium text-zinc-500 underline-offset-4 transition-colors hover:text-brand-red hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-red"
            >
              Quitar cliente
            </button>
          ) : (
            "Opcional"
          )
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <Controller
          control={control}
          name="clientId"
          render={({ field }) => (
            <SelectField
              id="ticket-client"
              label="Cliente registrado"
              size="sm"
              value={field.value ?? ""}
              onChange={field.onChange}
              disabled={loadingCatalogs}
              state={stateOf("clientId")}
              error={errors.clientId?.message}
              placeholder={loadingCatalogs ? "Cargando clientes…" : "Aún sin cliente asociado"}
              options={[
                { value: "", label: "Aún sin cliente asociado" },
                ...(catalogs?.clients ?? []).map((c) => ({ value: String(c.id), label: `${c.name} (${c.code})` })),
              ]}
            />
          )}
        />

        <Controller
          control={control}
          name="contactId"
          render={({ field }) => (
            <SelectField
              id="ticket-contact"
              label="Contacto del cliente"
              size="sm"
              value={field.value ?? ""}
              onChange={field.onChange}
              placeholder={contactOptions.length === 0 ? "Aún no hay contactos registrados" : "Aún sin contacto específico"}
              disabled={contactOptions.length === 0}
              options={[
                { value: "", label: "Aún sin contacto específico" },
                ...contactOptions.map((k) => ({ value: String(k.id), label: contactOptionLabel(k) })),
              ]}
            />
          )}
        />
      </div>
    </>
  );
}
