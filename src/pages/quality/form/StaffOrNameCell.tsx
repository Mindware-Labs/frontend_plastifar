import { PenLine, UserCheck, Users } from "lucide-react";
import { Controller, useWatch, type Control, type UseFormRegister } from "react-hook-form";
import { ControlInput } from "../../../components/ui/ControlInput";
import { LookupSelect } from "../../../components/ui/LookupSelect";
import { resolveStaffLabel, searchActiveStaff } from "../../../lib/lookups";
import type { HcaFormValues } from "./hcaSchema";

const SWITCH_BUTTON_CLASS =
  "flex h-5.5 w-5.5 items-center justify-center rounded text-faint hover:text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red/20";

/** Rutas de una fila con persona: plan de acción («sistema»/«manual») o participante («personal»/«manual»). */
type RowPaths =
  | {
      mode: `planItems.${number}.responsibleMode`;
      staffId: `planItems.${number}.responsibleStaffId`;
      name: `planItems.${number}.responsibleManualName`;
    }
  | {
      mode: `participants.${number}.kind`;
      staffId: `participants.${number}.staffId`;
      name: `participants.${number}.name`;
    };

interface StaffOrNameCellProps {
  control: Control<HcaFormValues>;
  register: UseFormRegister<HcaFormValues>;
  paths: RowPaths;
  /** Valor del modo que significa «elegir del sistema». */
  lookupMode: string;
  ids: { lookup: string; manual: string; labelledBy?: string };
  copy: { lookupPlaceholder: string; manualPlaceholder: string; clearLabel: string };
  /** Rótulo de la persona guardada; el elegido en esta sesión (`pickLabel`) tiene prioridad. */
  staffLabel?: string;
  pickLabel?: string;
  onPickLabel: (label: string | null) => void;
  /** true pasa a escribir el nombre; false vuelve al buscador. */
  onSwitchToManual: (manual: boolean) => void;
  staffError?: string;
  manualError?: string;
  /** Usuario actual: añade un botón para asignarse junto al de escribir el nombre. */
  self?: { staffId: string; name: string | undefined; assign: () => void };
  /** Personas que salen en la lista pero no se pueden elegir, con su motivo. */
  disabledReason?: (staffId: string) => string | undefined;
}

/** Celda de tabla para una persona: se busca entre el personal activo o se escribe su nombre. */
export function StaffOrNameCell(props: StaffOrNameCellProps) {
  const { control, paths, ids, copy, staffError, manualError } = props;
  const mode = useWatch({ control, name: paths.mode }) ?? props.lookupMode;
  const fieldError = staffError ?? manualError;
  const staffId = useWatch({ control, name: paths.staffId });
  const self = props.self;
  const isSelf = self !== undefined && mode === props.lookupMode && staffId === self.staffId;

  const selfButton = self ? (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        props.onPickLabel(self.name ?? null);
        self.assign();
      }}
      title={isSelf ? "Asignado a mí" : "Autoasignarme"}
      aria-label={isSelf ? "Asignado a mí" : "Autoasignarme"}
      aria-pressed={isSelf}
      className={`${SWITCH_BUTTON_CLASS} ${isSelf ? "!bg-brand-red/10 !text-brand-red" : ""}`}
    >
      <UserCheck className="h-3.5 w-3.5" />
    </button>
  ) : null;

  return (
    <div className="min-w-0 w-full">
      {mode === props.lookupMode ? (
        <Controller
          name={paths.staffId}
          control={control}
          render={({ field }) => (
            <LookupSelect
              size="sm"
              className="w-full min-w-0"
              id={ids.lookup}
              aria-labelledby={ids.labelledBy}
              value={field.value}
              selectedLabel={props.pickLabel ?? props.staffLabel}
              onChange={(value, option) => {
                if (props.disabledReason?.(value) !== undefined) return;
                field.onChange(value);
                props.onPickLabel(option?.label ?? null);
              }}
              onBlur={field.onBlur}
              placeholder={copy.lookupPlaceholder}
              searchPlaceholder="Buscar por nombre…"
              search={searchActiveStaff}
              disabledReason={props.disabledReason}
              resolveSelectedLabel={resolveStaffLabel}
              clearLabel={copy.clearLabel}
              state={staffError ? "error" : "idle"}
              wideRightAction={self !== undefined}
              rightAction={
                <div className="flex items-center gap-0.5">
                  {selfButton}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      props.onSwitchToManual(true);
                    }}
                    title="Escribir nombre manualmente"
                    aria-label="Escribir nombre manualmente"
                    className={SWITCH_BUTTON_CLASS}
                  >
                    <PenLine className="h-3.5 w-3.5" />
                  </button>
                </div>
              }
            />
          )}
        />
      ) : (
        <div className="relative">
          <ControlInput
            size="sm"
            id={ids.manual}
            aria-labelledby={ids.labelledBy}
            placeholder={copy.manualPlaceholder}
            state={manualError ? "error" : "idle"}
            className={`w-full ${self ? "pr-14" : "pr-8"}`}
            {...props.register(paths.name)}
          />
          <div className="absolute right-1.5 top-1/2 flex -translate-y-1/2 items-center gap-0.5">
            {selfButton}
            <button
              type="button"
              onClick={() => props.onSwitchToManual(false)}
              title="Buscar usuario en el sistema"
              aria-label="Buscar usuario en el sistema"
              className={SWITCH_BUTTON_CLASS}
            >
              <Users className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
      {fieldError ? (
        <p className="mt-0.5 px-0.5 text-[10px] font-medium leading-snug text-brand-red-dark">{fieldError}</p>
      ) : null}
    </div>
  );
}
