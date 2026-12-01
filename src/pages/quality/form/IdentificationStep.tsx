import { PenLine, UserCheck, Users } from "lucide-react";
import {
  Controller,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormRegister,
  type UseFormSetValue,
} from "react-hook-form";
import { ProductLookupField } from "../../../components/app/ProductLookupField";
import { Logo } from "../../../components/Logo";
import { ControlInput } from "../../../components/ui/ControlInput";
import { DateField, SelectField, type FieldState } from "../../../components/ui/Field";
import { LookupSelect } from "../../../components/ui/LookupSelect";
import { resolveStaffLabel, searchActiveStaff } from "../../../lib/lookups";
import type { TicketProductResponse } from "../../../types/api";
import type { CorrectiveActionSheet } from "../../../types/quality";
import type { Plant } from "../../../types/settings";
import type { HcaFormValues } from "./hcaSchema";

const SWITCH_BUTTON_CLASS =
  "flex h-5.5 w-5.5 items-center justify-center rounded text-faint hover:text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red/20";

interface IdentificationStepProps {
  control: Control<HcaFormValues>;
  register: UseFormRegister<HcaFormValues>;
  setValue: UseFormSetValue<HcaFormValues>;
  errors: FieldErrors<HcaFormValues>;
  stateOf: (field: keyof HcaFormValues) => FieldState;
  sheet: CorrectiveActionSheet | undefined;
  /** Quien elaboró la hoja (o el usuario actual en alta). */
  elaboradoLabel: string;
  /** Usuario actual; sin ficha de colaborador no se ofrece autoasignarse. */
  currentUser: { staffId?: number; firstName?: string; lastName?: string } | null;
  plants: Plant[];
  ticketProducts: TicketProductResponse[] | undefined;
  onProductChange: (productId: string) => void;
}

/** Paso 1: cabecera del formato PF-FOR-109 con código, fecha, autor, producto, planta y responsable. */
export function IdentificationStep(props: IdentificationStepProps) {
  const { control, errors, sheet } = props;

  return (
    <div className="flex flex-col gap-5 animate-plf-fade max-w-4xl mx-auto w-full">
      <div className="overflow-hidden rounded-xl border border-line bg-white shadow-2xs">
        <div className="grid grid-cols-1 lg:grid-cols-[auto_1fr_1fr] border-b border-line-soft">
          <div className="flex flex-col items-center justify-center gap-1 border-b lg:border-b-0 lg:border-r border-line-soft px-5 py-4 bg-zinc-50/50">
            <Logo height={26} />
            <span className="font-heading text-lg font-bold tracking-wide text-ink">HCA</span>
            <span className="text-[10px] uppercase text-faint text-center">Hecho, Causa y Acción</span>
          </div>
          <div className="grid grid-rows-3 divide-y divide-line-soft border-b lg:border-b-0 lg:border-r border-line-soft">
            <HeaderField label="Código" value={sheet ? sheet.number : "Se asigna al guardar"} mono />
            <Controller
              name="detectedAt"
              control={control}
              render={({ field }) => (
                <div className="px-3 py-2">
                  <DateField
                    label="Fecha"
                    required
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="Fecha del hecho…"
                    headerLabel="Fecha"
                    state={props.stateOf("detectedAt")}
                    error={errors.detectedAt?.message}
                  />
                </div>
              )}
            />
            <div className="px-3 py-2.5 flex flex-col justify-center">
              <span className="text-[10px] font-heading font-bold uppercase tracking-wider text-faint">Elaborado por</span>
              <span className="text-sm font-medium text-ink mt-0.5 truncate" title={props.elaboradoLabel}>
                {props.elaboradoLabel}
              </span>
            </div>
          </div>
          <div className="grid grid-rows-3 divide-y divide-line-soft">
            <div className="px-3 py-2">
              <Controller
                name="productId"
                control={control}
                render={({ field }) => (
                  <ProductLookupField
                    size="sm"
                    label="Producto"
                    name={field.name}
                    value={field.value}
                    ticketProducts={props.ticketProducts}
                    onChange={(value) => {
                      field.onChange(value);
                      props.onProductChange(value);
                    }}
                    onBlur={field.onBlur}
                    clearLabel="Sin producto específico"
                    error={errors.productId?.message}
                  />
                )}
              />
            </div>
            <div className="px-3 py-2">
              <Controller
                name="plantId"
                control={control}
                render={({ field }) => (
                  <SelectField
                    size="sm"
                    label="Planta"
                    name={field.name}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    placeholder="Sin planta"
                    options={[
                      { value: "", label: "Sin planta específica" },
                      ...props.plants
                        .filter((plant) => plant.isActive || String(plant.id) === field.value)
                        .map((plant) => ({ value: String(plant.id), label: `${plant.name} · ${plant.country}` })),
                    ]}
                    error={errors.plantId?.message}
                  />
                )}
              />
            </div>
            <ResponsibleField {...props} />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Responsable de la hoja: del sistema o escrito a mano; al cambiar de modo se limpia el otro valor. */
function ResponsibleField({ control, register, setValue, errors, stateOf, sheet, currentUser }: IdentificationStepProps) {
  const mode = useWatch({ control, name: "responsibleMode" }) ?? "sistema";
  const staffId = useWatch({ control, name: "responsibleStaffId" });
  const selfId = currentUser?.staffId ? String(currentUser.staffId) : "";
  const selfName = [currentUser?.firstName, currentUser?.lastName].filter(Boolean).join(" ") || undefined;
  const isSelfAssigned = selfId !== "" && mode === "sistema" && staffId === selfId;

  const changeMode = (next: "sistema" | "manual") => {
    if (next === mode) return;
    setValue("responsibleMode", next, { shouldDirty: true, shouldValidate: true });
    if (next === "manual") setValue("responsibleStaffId", "");
    else setValue("responsibleManualName", "");
  };

  const assignToSelf = () => {
    changeMode("sistema");
    setValue("responsibleStaffId", selfId, { shouldDirty: true, shouldTouch: true, shouldValidate: true });
  };

  const errorMessage = errors.responsibleStaffId?.message ?? errors.responsibleManualName?.message;

  return (
    <div className="px-3 py-2 flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={mode === "sistema" ? "hca-responsible-select" : "hca-responsible-manual"}
          className="font-heading text-[11.5px] font-semibold text-faint flex items-center"
        >
          <span>Responsable</span>
          <span className="ml-1 text-brand-red">*</span>
        </label>
        {selfId !== "" && (
          <button
            type="button"
            onClick={assignToSelf}
            className={`inline-flex shrink-0 items-center gap-1 text-[11.5px] font-medium transition-colors ${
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
      {mode === "sistema" ? (
        <Controller
          name="responsibleStaffId"
          control={control}
          render={({ field }) => (
            <LookupSelect
              size="sm"
              id="hca-responsible-select"
              value={field.value}
              selectedLabel={
                sheet?.responsibleStaffId != null && String(sheet.responsibleStaffId) === field.value
                  ? sheet.responsibleName
                  : field.value === selfId
                    ? selfName
                    : undefined
              }
              onChange={(value) => field.onChange(value)}
              onBlur={field.onBlur}
              placeholder="Buscar usuario…"
              searchPlaceholder="Buscar por nombre o correo…"
              search={searchActiveStaff}
              resolveSelectedLabel={resolveStaffLabel}
              clearLabel="Quitar responsable"
              state={errors.responsibleStaffId ? "error" : stateOf("responsibleStaffId")}
              rightAction={
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    changeMode("manual");
                  }}
                  title="Escribir nombre manualmente"
                  aria-label="Escribir nombre manualmente"
                  className={SWITCH_BUTTON_CLASS}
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
            id="hca-responsible-manual"
            placeholder="Nombre del responsable"
            state={errors.responsibleManualName ? "error" : "idle"}
            className="w-full pr-8"
            {...register("responsibleManualName")}
          />
          <button
            type="button"
            onClick={() => changeMode("sistema")}
            title="Buscar usuario en el sistema"
            aria-label="Buscar usuario en el sistema"
            className={`absolute right-1.5 top-1/2 -translate-y-1/2 ${SWITCH_BUTTON_CLASS}`}
          >
            <Users className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      {errorMessage && <p className="text-[11px] font-medium text-brand-red leading-none">{errorMessage}</p>}
    </div>
  );
}

function HeaderField({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="px-3 py-2.5 flex flex-col justify-center min-h-[52px]">
      <span className="text-[10px] font-heading font-bold uppercase tracking-wider text-faint">{label}</span>
      <span className={`text-sm font-medium text-ink mt-0.5 truncate ${mono ? "font-mono" : ""}`} title={value}>
        {value}
      </span>
    </div>
  );
}
