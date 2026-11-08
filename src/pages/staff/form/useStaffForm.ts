import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { staffApi } from "../../../api/staff";
import type { FieldState } from "../../../components/ui/Field";
import type { StaffResponse } from "../../../types/api";
import { staffFormDefaults, staffFormMissingItems, staffFormSchema, type StaffFormValues } from "./staffFormModel";

/** Formulario del colaborador con lo que falta para guardar y el estado visual de cada campo. */
export function useStaffForm(staff?: StaffResponse) {
  const {
    register,
    control,
    handleSubmit,
    setError,
    setFocus,
    setValue,
    formState: { errors, touchedFields, isSubmitting },
  } = useForm<StaffFormValues>({
    resolver: zodResolver(staffFormSchema),
    mode: "onTouched",
    defaultValues: staffFormDefaults(staff),
  });

  const firstName = useWatch({ control, name: "firstName" }) ?? "";
  const lastName = useWatch({ control, name: "lastName" }) ?? "";
  const email = useWatch({ control, name: "email" }) ?? "";
  const primaryDepartmentId = useWatch({ control, name: "primaryDepartmentId" }) ?? "";
  const primaryRoleId = useWatch({ control, name: "primaryRoleId" }) ?? "";

  const missing = useMemo(
    () => staffFormMissingItems({ firstName, lastName, email, primaryDepartmentId, primaryRoleId }),
    [firstName, lastName, email, primaryDepartmentId, primaryRoleId],
  );

  // En edición, si el colaborador no trae rol principal, se toma el de su acceso principal.
  useEffect(() => {
    if (!staff || staff.primaryRoleId) return;
    let mounted = true;
    staffApi
      .getDepartmentAccess(staff.id)
      .then((detail) => {
        if (!mounted) return;
        const primary = detail.accesses.find((a) => a.isPrimary) ?? detail.accesses[0];
        if (primary) {
          setValue("primaryRoleId", String(primary.roleId), { shouldValidate: true });
        }
      })
      .catch(() => {
        // Si falla, el selector queda como estaba y el colaborador lo elige a mano.
      });

    return () => {
      mounted = false;
    };
  }, [staff, setValue]);

  function stateOf(field: keyof StaffFormValues): FieldState {
    if (errors[field]) return "error";
    return touchedFields[field] ? "valid" : "idle";
  }

  return { register, control, handleSubmit, setError, setFocus, errors, isSubmitting, stateOf, missing };
}
