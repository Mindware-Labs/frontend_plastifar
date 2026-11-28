import { AlertCircle } from "lucide-react";
import { Controller, type Control, type FieldErrors, type UseFormRegister } from "react-hook-form";
import { CheckboxField, type FieldState } from "../../../components/ui/Field";
import { FormDivider } from "../../../components/ui/FormDivider";
import { TimePicker } from "../../../components/ui/TimePicker";
import { WEEKDAYS } from "../../../types/settings";
import { WORKDAY_CLOSE_PRESETS, WORKDAY_OPEN_PRESETS } from "./slaFormConstants";
import type { SlaFormValues } from "./slaFormModel";

interface SlaWorkdaySectionProps {
  control: Control<SlaFormValues>;
  register: UseFormRegister<SlaFormValues>;
  errors: FieldErrors<SlaFormValues>;
  stateOf: (field: keyof SlaFormValues) => FieldState;
  businessHoursOnly: boolean;
}

export function SlaWorkdaySection({
  control,
  register,
  errors,
  stateOf,
  businessHoursOnly,
}: SlaWorkdaySectionProps) {
  return (
    <>
      <FormDivider title="Jornada y cómputo" />

      <CheckboxField
        label="Cómputo en horario laboral"
        description="Si se desmarca, el reloj corre continuo (24/7), incluyendo noches y fines de semana."
        {...register("businessHoursOnly")}
      />

      <div
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          businessHoursOnly ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0 pointer-events-none"
        }`}
      >
        <div className="overflow-hidden">
          <div className="flex flex-col gap-3 rounded-lg border border-line bg-zinc-50/50 p-3 pt-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1 text-left">
                <label className="font-heading text-[11.5px] font-semibold text-faint">
                  Apertura <span className="text-brand-red">*</span>
                </label>
                <Controller
                  name="workdayStart"
                  control={control}
                  render={({ field }) => (
                    <TimePicker
                      value={field.value}
                      onChange={field.onChange}
                      state={stateOf("workdayStart")}
                      error={errors.workdayStart?.message}
                      preferDropUp
                      presets={[...WORKDAY_OPEN_PRESETS]}
                    />
                  )}
                />
                {errors.workdayStart?.message && (
                  <p className="flex items-center gap-1 text-[11px] font-medium text-brand-red-dark">
                    <AlertCircle className="h-3 w-3 shrink-0" />
                    <span>{errors.workdayStart.message}</span>
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1 text-left">
                <label className="font-heading text-[11.5px] font-semibold text-faint">
                  Cierre <span className="text-brand-red">*</span>
                </label>
                <Controller
                  name="workdayEnd"
                  control={control}
                  render={({ field }) => (
                    <TimePicker
                      value={field.value}
                      onChange={field.onChange}
                      state={stateOf("workdayEnd")}
                      error={errors.workdayEnd?.message}
                      preferDropUp
                      presets={[...WORKDAY_CLOSE_PRESETS]}
                    />
                  )}
                />
                {errors.workdayEnd?.message && (
                  <p className="flex items-center gap-1 text-[11px] font-medium text-brand-red-dark">
                    <AlertCircle className="h-3 w-3 shrink-0" />
                    <span>{errors.workdayEnd.message}</span>
                  </p>
                )}
              </div>
            </div>

            <Controller
              name="workDays"
              control={control}
              render={({ field }) => (
                <div
                  role="group"
                  aria-labelledby="sla-workdays-label"
                  className="flex w-full flex-col gap-1 text-left"
                >
                  <span
                    id="sla-workdays-label"
                    className="font-heading text-[11.5px] font-semibold text-faint"
                  >
                    Días laborables
                  </span>
                  <div className="grid w-full grid-cols-7 gap-2 max-sm:gap-1">
                    {WEEKDAYS.map((day) => {
                      const checked = (field.value as string[]).includes(day.key);

                      return (
                        <label
                          key={day.key}
                          className={`flex h-9 w-full cursor-pointer items-center justify-center rounded-lg border max-sm:h-11 font-heading text-[12.5px] font-bold transition-all select-none
                              has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-red/30 ${
                                checked
                                  ? "border-ink bg-ink text-white shadow-xs"
                                  : "border-line bg-white text-subtle hover:border-zinc-300 hover:text-ink shadow-2xs"
                              }`}
                        >
                          <input
                            type="checkbox"
                            className="sr-only"
                            checked={checked}
                            aria-label={day.label}
                            aria-invalid={errors.workDays !== undefined}
                            aria-describedby={errors.workDays ? "workdays-error" : undefined}
                            onChange={(event) =>
                              field.onChange(
                                event.target.checked
                                  ? [...(field.value as string[]), day.key]
                                  : (field.value as string[]).filter((value) => value !== day.key),
                              )
                            }
                          />
                          {day.key}
                        </label>
                      );
                    })}
                  </div>
                  {errors.workDays?.message && (
                    <span id="workdays-error" className="text-[11px] font-medium text-brand-red-dark animate-plf-shake">
                      {errors.workDays.message}
                    </span>
                  )}
                </div>
              )}
            />
          </div>
        </div>
      </div>
    </>
  );
}
