import { useState } from "react";
import type { UseFormSetError, UseFormSetFocus } from "react-hook-form";
import { ApiError } from "../../../api/client";
import { staffApi } from "../../../api/staff";
import { useReceipts } from "../../../context/useReceipts";
import type { StaffResponse } from "../../../types/api";
import { conflictField, needsSalesRepClient, staffPayload, type StaffFormValues } from "./staffFormModel";

/** Deja el rol elegido en el acceso del departamento principal: lo concede o, si ya existía, lo actualiza. */
async function syncPrimaryAccess(staffId: number, departmentId: number, roleId: number) {
  try {
    await staffApi.grantDepartmentAccess(staffId, { departmentId, roleId, isPrimary: true });
  } catch {
    try {
      await staffApi.updateDepartmentAccess(staffId, departmentId, { roleId, isPrimary: true });
    } catch {
      // Ya quedó sincronizado con la actualización principal.
    }
  }
}

interface UseStaffSaveOptions {
  staff?: StaffResponse;
  setError: UseFormSetError<StaffFormValues>;
  setFocus: UseFormSetFocus<StaffFormValues>;
  onSaved: (staff: StaffResponse) => void;
  requestClose: () => void;
}

/** Alta o edición del colaborador; si pasa a ser vendedor, antes se elige un cliente para su cartera. */
export function useStaffSave({ staff, setError, setFocus, onSaved, requestClose }: UseStaffSaveOptions) {
  const receipts = useReceipts();
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingValues, setPendingValues] = useState<StaffFormValues | null>(null);

  async function saveStaff(values: StaffFormValues, assignClientId?: number) {
    setFormError(null);
    const payload = staffPayload(values, assignClientId);

    try {
      if (staff) {
        const saved = await staffApi.update(staff.id, {
          ...payload,
          isActive: values.isActive,
          legacyUsername: staff.legacyUsername,
        });
        await syncPrimaryAccess(staff.id, payload.primaryDepartmentId, payload.primaryRoleId);
        receipts.done({
          action: "editar-colaborador",
          title: "Colaborador actualizado",
          detail: `${saved.firstName} ${saved.lastName}`,
        });
        onSaved(saved);
      } else {
        const saved = await staffApi.create(payload);
        receipts.done({
          action: "crear-colaborador",
          title: "Colaborador creado exitosamente",
          detail: `${saved.firstName} ${saved.lastName}`,
        });
        onSaved(saved);
      }

      requestClose();
    } catch (err) {
      const field = err instanceof ApiError && err.status === 409 ? conflictField(err.message) : null;
      if (field !== null && err instanceof ApiError) {
        setError(field, { message: err.message });
        setFocus(field);
        return;
      }

      const fallback = staff ? "No se pudo guardar el colaborador" : "No se pudo registrar el colaborador";
      setFormError(err instanceof ApiError ? err.message : fallback);
    }
  }

  async function submit(values: StaffFormValues) {
    if (needsSalesRepClient(values, staff)) {
      setPendingValues(values);
      return;
    }
    await saveStaff(values);
  }

  /** Elección de cliente en curso para el nuevo vendedor, o null si no hay ninguna. */
  const clientPrompt = pendingValues && {
    staffName: `${pendingValues.firstName} ${pendingValues.lastName}`.trim(),
    cancel: () => setPendingValues(null),
    confirm: (clientId: number) => {
      setPendingValues(null);
      void saveStaff(pendingValues, clientId);
    },
  };

  return { formError, submit, clientPrompt };
}
