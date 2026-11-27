import { AlertCircle, UserCheck } from "lucide-react";
import type { FieldState } from "../ui/Field";
import { Select, type SelectOption } from "../ui/Select";
import { markStaffOutsideDepartment, staffSelectOptions } from "../../lib/staffOptions";
import type { TicketStaffOptionResponse } from "../../types/api";

interface AssigneeStaffSelectProps {
  id: string;
  label?: string;
  assignableStaff: readonly TicketStaffOptionResponse[];
  departmentId: string;
  departmentName?: string | null;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  currentStaffId: number;
  assignmentProblem: string | null;
  loading?: boolean;
  disabled?: boolean;
  placeholder?: string;
  emptyOptionLabel?: string;
  /** Opciones propias de la pantalla, antes de «sin asignar». */
  leadingOptions?: SelectOption[];
  state?: FieldState;
}

/** Select de colaborador con autoasignación, bloqueo por departamento y aviso en tiempo real (mismo patrón que tickets). */
export function AssigneeStaffSelect({
  id,
  label = "Asignado a",
  assignableStaff,
  departmentId,
  departmentName,
  value,
  onChange,
  onBlur,
  currentStaffId,
  assignmentProblem,
  loading = false,
  disabled = false,
  placeholder = "Sin asignar",
  emptyOptionLabel = "Sin asignar",
  leadingOptions = [],
  state,
}: AssigneeStaffSelectProps) {
  const assignedValue = value ?? "";
  const isSelfAssigned = currentStaffId > 0 && assignedValue === String(currentStaffId);
  const canSelfAssign =
    currentStaffId > 0 && assignableStaff.some((s) => s.id === currentStaffId);
  const fieldState = state ?? (assignmentProblem ? "error" : "idle");

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="font-heading text-[11.5px] font-semibold text-faint">
          {label}
        </label>
        {canSelfAssign && (
          <button
            type="button"
            disabled={disabled || loading}
            onClick={() => onChange(String(currentStaffId))}
            className={`inline-flex shrink-0 items-center gap-1 text-[11.5px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
              isSelfAssigned
                ? "cursor-default font-semibold text-brand-red"
                : "cursor-pointer text-zinc-500 hover:text-zinc-900 hover:underline"
            }`}
          >
            <UserCheck className="size-3.5 text-brand-red" aria-hidden />
            {isSelfAssigned ? "Asignado a mí ✓" : "Autoasignarme a mí"}
          </button>
        )}
      </div>
      <Select
        id={id}
        size="sm"
        searchable
        value={assignedValue}
        onChange={onChange}
        onBlur={onBlur}
        disabled={disabled || loading}
        state={fieldState}
        aria-describedby={assignmentProblem ? `${id}-error` : undefined}
        aria-invalid={fieldState === "error"}
        placeholder={loading ? "Cargando colaboradores…" : placeholder}
        options={[
          ...leadingOptions,
          { value: "", label: emptyOptionLabel },
          ...staffSelectOptions(
            markStaffOutsideDepartment(assignableStaff, {
              id: departmentId ? Number(departmentId) : null,
              name: departmentName,
            }),
            { currentStaffId, selectedValue: assignedValue },
          ),
        ]}
      />
      {assignmentProblem && (
        <p
          id={`${id}-error`}
          role="alert"
          className="animate-plf-shake flex items-start gap-1.5 text-[11px] font-medium leading-snug text-brand-red-dark"
        >
          <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
          <span>{assignmentProblem}</span>
        </p>
      )}
    </div>
  );
}
