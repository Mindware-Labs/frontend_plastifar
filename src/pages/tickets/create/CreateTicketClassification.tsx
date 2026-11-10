import { Controller, useWatch, type Control, type FieldErrors } from "react-hook-form";
import { AssigneeStaffSelect } from "../../../components/app/AssigneeStaffSelect";
import { SelectField, type FieldState } from "../../../components/ui/Field";
import { departmentPathOptions } from "../../../lib/departments";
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

        <div className="sm:col-span-2">
          <Controller
            control={control}
            name="assignedStaffId"
            render={({ field }) => (
              <AssigneeStaffSelect
                id="ticket-assigned-staff"
                label="Asignar a colaborador"
                assignableStaff={catalogs?.assignableStaff ?? []}
                departmentId={departmentId ?? ""}
                departmentName={departmentName}
                value={field.value ?? ""}
                onChange={(val) => {
                  field.onChange(val);
                  onEdit();
                }}
                onBlur={field.onBlur}
                currentStaffId={currentStaffId}
                assignmentProblem={assignmentProblem}
                loading={loadingCatalogs}
                disabled={loadingCatalogs}
                placeholder="Sin asignar, en cola general"
                emptyOptionLabel="Sin asignar, en cola general"
              />
            )}
          />
        </div>
      </div>
    </>
  );
}
