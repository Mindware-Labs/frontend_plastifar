import { AlertCircle, PenLine, Users } from "lucide-react";
import { Controller, useWatch, type Control, type UseFormRegister, type UseFormSetValue } from "react-hook-form";
import { ControlInput } from "../../../components/ui/ControlInput";
import { LookupSelect } from "../../../components/ui/LookupSelect";
import { resolveStaffLabel, searchActiveStaff } from "../../../lib/lookups";
import type { DiscrepancyFormValues } from "./discrepancySchema";

type StaffRole = "dispatcher" | "supervisor";

const ROLE_COPY: Record<StaffRole, { label: string; searchPlaceholder: string; clearLabel: string; manualPlaceholder: string }> = {
  dispatcher: {
    label: "Despachador",
    searchPlaceholder: "Buscar usuario…",
    clearLabel: "Quitar despachador",
    manualPlaceholder: "Nombre despachador",
  },
  supervisor: {
    label: "Supervisor",
    searchPlaceholder: "Buscar supervisor…",
    clearLabel: "Quitar supervisor",
    manualPlaceholder: "Nombre supervisor",
  },
};

const ICON_BUTTON_CLASS =
  "flex h-5.5 w-5.5 items-center justify-center rounded text-faint hover:text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer";

interface LineStaffFieldProps {
  role: StaffRole;
  index: number;
  control: Control<DiscrepancyFormValues>;
  register: UseFormRegister<DiscrepancyFormValues>;
  setValue: UseFormSetValue<DiscrepancyFormValues>;
  error: string | undefined;
}

/** Persona de la línea: se busca entre el personal activo o, si no tiene usuario, se escribe a mano. */
export function LineStaffField({ role, index, control, register, setValue, error }: LineStaffFieldProps) {
  const copy = ROLE_COPY[role];
  const paths =
    role === "dispatcher"
      ? {
          mode: `lines.${index}.dispatcherMode` as const,
          staffId: `lines.${index}.dispatcherStaffId` as const,
          name: `lines.${index}.dispatcherName` as const,
        }
      : {
          mode: `lines.${index}.supervisorMode` as const,
          staffId: `lines.${index}.supervisorStaffId` as const,
          name: `lines.${index}.supervisorName` as const,
        };
  const mode = useWatch({ control, name: paths.mode }) ?? "sistema";
  const name = useWatch({ control, name: paths.name }) ?? "";
  const selectId = `lines.${index}.${role}Select`;

  const changeMode = (next: "sistema" | "manual") => {
    if (next === mode) return;
    setValue(paths.mode, next, { shouldDirty: true });
    if (next === "manual") setValue(paths.staffId, "", { shouldDirty: true });
  };

  return (
    <div className="lg:col-span-2 flex flex-col gap-1.5">
      <label
        htmlFor={mode === "sistema" ? selectId : paths.name}
        className={`font-heading text-[11.5px] font-semibold text-faint flex items-center${
          role === "supervisor" ? " justify-between" : ""
        }`}
      >
        <span>{copy.label}</span>
        {role === "dispatcher" ? (
          <span className="ml-1 text-brand-red">*</span>
        ) : (
          <span className="text-[10px] text-faint font-normal">Opcional</span>
        )}
      </label>

      {mode === "sistema" ? (
        <Controller
          name={paths.staffId}
          control={control}
          render={({ field: staffField }) => (
            <LookupSelect
              size="sm"
              id={selectId}
              value={staffField.value || ""}
              selectedLabel={name || undefined}
              onChange={(value, option) => {
                staffField.onChange(value);
                setValue(paths.name, option ? option.label : "", { shouldValidate: true, shouldDirty: true });
              }}
              onBlur={staffField.onBlur}
              placeholder={copy.searchPlaceholder}
              searchPlaceholder="Buscar por nombre o correo…"
              search={searchActiveStaff}
              resolveSelectedLabel={resolveStaffLabel}
              clearLabel={copy.clearLabel}
              state={error ? "error" : "idle"}
              rightAction={
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    changeMode("manual");
                  }}
                  tabIndex={-1}
                  title="Escribir nombre manualmente"
                  aria-label="Escribir nombre manualmente"
                  className={ICON_BUTTON_CLASS}
                >
                  <PenLine className="h-3.5 w-3.5" />
                </button>
              }
            />
          )}
        />
      ) : (
        <div className="relative">
          <ControlInput
            size="sm"
            id={paths.name}
            placeholder={copy.manualPlaceholder}
            state={error ? "error" : "idle"}
            className="w-full pr-8"
            {...register(paths.name)}
          />
          <button
            type="button"
            onClick={() => changeMode("sistema")}
            tabIndex={-1}
            title="Buscar usuario en el sistema"
            aria-label="Buscar usuario en el sistema"
            className={`absolute right-1.5 top-1/2 -translate-y-1/2 ${ICON_BUTTON_CLASS}`}
          >
            <Users className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {error && (
        <p
          id={`${paths.name}-error`}
          title={error}
          className="animate-plf-shake flex items-center gap-1.5 text-[11px] font-medium text-brand-red-dark leading-none truncate"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{error}</span>
        </p>
      )}
    </div>
  );
}
