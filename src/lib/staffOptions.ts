import type { SelectOption } from "../components/ui/Select";
import type { TicketStaffOptionResponse } from "../types/api";
import { staffBelongsToDepartment } from "./departments.ts";

/** Aviso si el colaborador elegido no pertenece al departamento elegido; null si la combinación vale. */
export function assignmentConflict(
  staff: readonly TicketStaffOptionResponse[],
  departments: readonly { id: number; name: string }[],
  departmentId: string | undefined,
  staffId: string | undefined,
): string | null {
  if (!departmentId || !staffId) return null;
  const person = staff.find((s) => String(s.id) === staffId);
  if (!person || staffBelongsToDepartment(person, Number(departmentId))) return null;
  const department = departments.find((d) => String(d.id) === departmentId)?.name ?? "el departamento elegido";
  return `${person.fullName} no pertenece a ${department}. Elige a otra persona o cambia el departamento.`;
}

/** Marca a quien no pertenece al departamento: sigue en la lista, pero no se puede elegir y dice por qué. */
export function markStaffOutsideDepartment(
  staff: readonly TicketStaffOptionResponse[],
  department: { id: number | null | undefined; name?: string | null },
): TicketStaffOptionResponse[] {
  if (department.id == null) return staff.map((s) => ({ ...s, unavailableReason: null }));
  const id = department.id;
  const where = department.name ?? "este departamento";
  return staff.map((s) => ({ ...s, unavailableReason: staffBelongsToDepartment(s, id) ? null : `Fuera de ${where}` }));
}

/** Opciones de un select de colaboradores: departamento a la derecha, «(Tú)» en la persona actual y bloqueados los que no pertenecen. */
export function staffSelectOptions(
  staff: readonly TicketStaffOptionResponse[],
  { currentStaffId = 0, selectedValue = "" }: { currentStaffId?: number; selectedValue?: string } = {},
): SelectOption[] {
  return staff.map((s) => ({
    value: String(s.id),
    label: s.id === currentStaffId ? `${s.fullName} (Tú)` : s.fullName,
    hint: s.unavailableReason ?? s.primaryDepartmentName ?? undefined,
    // Quien ya está elegido no se bloquea: la persona debe poder verlo y cambiarlo.
    disabled: Boolean(s.unavailableReason) && String(s.id) !== selectedValue,
  }));
}
