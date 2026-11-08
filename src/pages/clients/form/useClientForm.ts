import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { FieldState } from "../../../components/ui/Field";
import type { Client } from "../../../types/clients";
import { clientFormDefaults, clientFormMissingItems, clientFormSchema, type ClientFormValues } from "./clientFormModel";
import { useSimilarClients } from "./useSimilarClients";

/** Formulario del cliente con lo que falta para guardar, las fichas parecidas y el estado visual de cada campo. */
export function useClientForm(client?: Client) {
  const {
    control,
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, touchedFields, isSubmitting },
  } = useForm<ClientFormValues>({
    resolver: zodResolver(clientFormSchema),
    mode: "onTouched",
    defaultValues: clientFormDefaults(client),
  });

  const notesValue = useWatch({ control, name: "notes" }) ?? "";
  const clientName = useWatch({ control, name: "name" }) ?? "";
  const clientType = useWatch({ control, name: "type" }) ?? "";
  const clientTaxId = useWatch({ control, name: "taxId" }) ?? "";
  const clientEmail = useWatch({ control, name: "email" }) ?? "";
  const clientPhone = useWatch({ control, name: "phone" }) ?? "";

  const similarClients = useSimilarClients({
    name: clientName,
    taxId: clientTaxId,
    email: clientEmail,
    phone: clientPhone,
    excludeId: client?.id,
  });

  const missing = useMemo(() => clientFormMissingItems(clientName, clientType), [clientName, clientType]);

  function stateOf(field: keyof ClientFormValues): FieldState {
    if (errors[field]) return "error";
    return touchedFields[field] ? "valid" : "idle";
  }

  return {
    control,
    register,
    handleSubmit,
    setError,
    setFocus,
    errors,
    isSubmitting,
    stateOf,
    missing,
    similarClients,
    notesLength: notesValue.length,
  };
}
