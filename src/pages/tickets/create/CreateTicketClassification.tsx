import { AlertCircle, UserCheck } from "lucide-react";
import { Controller, useWatch, type Control, type FieldErrors } from "react-hook-form";
import { SelectField, type FieldState } from "../../../components/ui/Field";
import { Select } from "../../../components/ui/Select";
import { departmentPathOptions, staffBelongsToDepartment } from "../../../lib/departments";
import type { DepartmentResponse, TicketCreateOptionsResponse } from "../../../types/api";
import { CreateTicketDivider } from "./createTicketParts";
import type { CreateTicketValues } from "./createTicketModel";

interface CreateTicketClassificationProps {
  control: Control<CreateTicketValues>;
  errors: FieldErrors<CreateTicketValues>;
  stateOf: (field: keyof CreateTicketValues) => FieldState;
  catalogs: TicketCreateOptionsResponse | null;
  loadingCatalogs: boolean;
  departmentTree: DepartmentResponse[] | undefined;
  /** 0 sin sesión de colaborador. */
  currentStaffId: number;
  /** Aviso cuando el colaborador elegido no pertenece al departamento elegido. */
  assignmentProblem: string | null;
  /** Cualquier cambio descarta el aviso de error visible. */
  onEdit: () => void;
}

/** Motivo, colaborador asignado (con atajo para autoasignarse) y departamento; todo opcional. */
export function CreateTicketClassification({
  control,
  errors,
  stateOf,
  catalogs,
  loadingCatalogs,
  departmentTree,
  currentStaffId,
  assignmentProblem,
  onEdit,
}: CreateTicketClassificationProps) {
  const departmentId = useWatch({ control, name: "departmentId" });
  const departmentName = catalogs?.departments.find((d) => String(d.id) === departmentId)?.name;

  return (
    <>
      <CreateTicketDivider title="Clasificación" aside="Opcional" />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <Controller
          control={control}
          name="topicId"
          render={({ field }) => (
            <SelectField
              id="ticket-topic"
              label="Motivo del ticket"
              size="sm"
              searchable
              value={field.value ?? ""}
              onChange={(val) => {
                field.onChange(val);
                onEdit();
              }}
              disabled={loadingCatalogs}
              state={stateOf("topicId")}
              error={errors.topicId?.message}
              placeholder={loadingCatalogs ? "Cargando motivos…" : "Aún sin motivo"}
              options={[
                { value: "", label: "Aún sin motivo" },
                ...(catalogs?.topics ?? []).map((t) => ({ value: String(t.id), label: t.name })),
              ]}
            />
          )}
        />

        <Controller
          control={control}
          name="assignedStaffId"
          render={({ field }) => {
            const assignedValue = field.value ?? "";
            const isSelfAssigned = currentStaffId > 0 && assignedValue === String(currentStaffId);
            const canSelfAssign =
              currentStaffId > 0 && (catalogs?.assignableStaff ?? []).some((s) => s.id === currentStaffId);

            return (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="ticket-assigned-staff" className="font-heading text-[11.5px] font-semibold text-faint">
                    Asignar a colaborador
                  </label>
                  {canSelfAssign && (
                    <button
                      type="button"
                      disabled={loadingCatalogs}
                      onClick={() => {
                        field.onChange(String(currentStaffId));
                        onEdit();
                      }}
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
                  id="ticket-assigned-staff"
                  size="sm"
                  searchable
                  value={assignedValue}
                  onChange={(val) => {
                    field.onChange(val);
                    onEdit();
                  }}
                  disabled={loadingCatalogs}
                  state={assignmentProblem ? "error" : "idle"}
                  aria-describedby={assignmentProblem ? "ticket-assigned-staff-error" : undefined}
                  placeholder={loadingCatalogs ? "Cargando colaboradores…" : "Sin asignar, en cola general"}
                  options={[
                    { value: "", label: "Sin asignar, en cola general" },
                    ...(catalogs?.assignableStaff ?? []).map((s) => {
                      const outside = departmentId ? !staffBelongsToDepartment(s, Number(departmentId)) : false;
                      return {
                        value: String(s.id),
                        label: s.id === currentStaffId ? `${s.fullName} (Tú)` : s.fullName,
                        hint: outside ? `Fuera de ${departmentName ?? "este departamento"}` : (s.roleName ?? undefined),
                        disabled: outside && String(s.id) !== assignedValue,
                      };
                    }),
                  ]}
                />
                {assignmentProblem && (
                  <p
                    id="ticket-assigned-staff-error"
                    role="alert"
                    className="animate-plf-shake flex items-start gap-1.5 text-[11px] font-medium leading-snug text-brand-red-dark"
                  >
                    <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" />
                    <span>{assignmentProblem}</span>
                  </p>
                )}
              </div>
            );
          }}
        />

        <div className="sm:col-span-2">
          <Controller
            control={control}
            name="departmentId"
            render={({ field }) => (
              <SelectField
                id="ticket-department"
                label="Departamento"
                size="sm"
                searchable
                value={field.value ?? ""}
                onChange={(val) => {
                  field.onChange(val);
                  onEdit();
                }}
                disabled={loadingCatalogs}
                placeholder={loadingCatalogs ? "Cargando departamentos…" : "Aún sin departamento"}
                options={[
                  { value: "", label: "Aún sin departamento" },
                  ...departmentPathOptions(catalogs?.departments ?? [], departmentTree),
                ]}
              />
            )}
          />
        </div>
      </div>
    </>
  );
}
