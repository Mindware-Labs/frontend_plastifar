import { Plus, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { Controller, useWatch, type Control, type FieldErrors, type UseFormRegister } from "react-hook-form";
import { AppleMotionBlock } from "../../../components/ui/AppleMotionBlock";
import { Button } from "../../../components/ui/Button";
import { DateField, TEXTAREA_AUTO_GROW_CLASS, TextAreaField } from "../../../components/ui/Field";
import type { AppleListPhase } from "../../../hooks/useAppleListMotion";
import { AutoGrowTextarea } from "../../../components/ui/AutoGrowTextarea";
import { HcaFormBlock } from "../HcaFormBlock";
import { EvidenceFilesField } from "./EvidenceFilesField";
import { HCA_LINE_MIN_PX, HCA_TABLE_FIELD } from "./hcaLayout";
import { MAX_PLAN_ROWS, type HcaFormValues } from "./hcaSchema";
import { StaffOrNameCell } from "./StaffOrNameCell";
import type { useHcaPlanRows } from "./useHcaRows";

const TH_CLASS = "border-l border-line py-2 text-left font-heading text-[10px] font-bold uppercase tracking-[0.08em] text-faint";

interface ActionPlanStepProps {
  control: Control<HcaFormValues>;
  register: UseFormRegister<HcaFormValues>;
  errors: FieldErrors<HcaFormValues>;
  plan: ReturnType<typeof useHcaPlanRows>;
  /** Usuario actual; sin ficha de colaborador no se ofrece autoasignarse. */
  currentUser: { staffId?: number; firstName?: string; lastName?: string } | null;
  /** En edición, mientras llega el plan guardado. */
  loadingExtras: boolean;
}

/** Paso 3: tabla qué/quién/cuándo del plan de acción y, debajo, la evidencia de cada acción. */
export function ActionPlanStep({ control, register, errors, plan, currentUser, loadingExtras }: ActionPlanStepProps) {
  const selfId = currentUser?.staffId ? String(currentUser.staffId) : null;
  const selfName = [currentUser?.firstName, currentUser?.lastName].filter(Boolean).join(" ") || undefined;
  const planValues = useWatch({ control, name: "planItems" });
  const rowCount = plan.fields.length;

  return (
    <div className="flex w-full flex-col gap-4 animate-plf-fade">
      {loadingExtras && <p className="text-xs text-faint text-center">Cargando plan de acción…</p>}
      <HcaFormBlock label="Plan de acción">
        <div className="-mx-1 w-full overflow-x-auto sm:-mx-0">
          <table className="w-full min-w-0 table-fixed border-collapse text-[13px] max-sm:block">
            <colgroup className="max-sm:hidden">
              <col className="w-9" />
              <col />
              <col className="w-[13.5rem] lg:w-[17rem] xl:w-[19rem]" />
              <col className="w-[9.75rem] lg:w-[11rem]" />
              <col className="w-9" />
            </colgroup>
            <thead className="max-sm:hidden">
              <tr className="border-b border-line bg-zinc-50/70">
                <th className="py-2 pl-2 text-center font-heading text-[10px] font-bold uppercase tracking-[0.08em] text-faint">
                  #
                </th>
                <th className={`${TH_CLASS} px-3`}>Acción (qué)</th>
                <th className={`${TH_CLASS} px-3`}>Quién</th>
                <th className={`${TH_CLASS} px-2`}>Cuándo</th>
                <th className="border-l border-line" aria-hidden />
              </tr>
            </thead>
            <tbody className="max-sm:block">
              {plan.fields.map((planField, index) => {
                const rowErrors = errors.planItems?.[index];
                const phase = plan.motion.phaseFor(planField.id);
                const descriptionError = rowErrors?.description?.message;
                return (
                  <tr key={planField.id} className="border-b border-line-soft transition-colors hover:bg-zinc-50/40 max-sm:relative max-sm:flex max-sm:flex-col max-sm:gap-1 max-sm:px-1 max-sm:py-3">
                    <PlanMotionCell
                      phase={phase}
                      innerClassName="py-2.5 pl-2 flex items-center justify-center min-h-[38px] max-sm:min-h-0 max-sm:justify-start max-sm:py-0"
                      className="align-middle text-center max-sm:block max-sm:text-left"
                    >
                      <span className="font-heading text-[11.5px] font-normal tabular-nums leading-none text-faint max-sm:font-bold max-sm:uppercase max-sm:tracking-[0.08em]">
                        <span className="sm:hidden">Acción </span>
                        {index + 1}
                      </span>
                    </PlanMotionCell>
                    <PlanMotionCell label="Qué" phase={phase} innerClassName="px-2 py-1.5" className="align-top border-l border-line-soft">
                      <div className={HCA_TABLE_FIELD}>
                        <AutoGrowTextarea
                          rows={1}
                          aria-label={`Acción ${index + 1}`}
                          placeholder="Qué se hará para corregir o prevenir…"
                          className={`w-full rounded-md border bg-white px-2.5 py-2 text-[13px] leading-relaxed text-ink outline-none transition-colors placeholder:text-faint ${
                            descriptionError
                              ? "border-brand-red bg-brand-red/[0.02] focus:ring-2 focus:ring-brand-red/10"
                              : "border-transparent hover:border-line focus:border-brand-red/40 focus:ring-2 focus:ring-brand-red/10 max-sm:border-line"
                          } ${TEXTAREA_AUTO_GROW_CLASS}`}
                          registration={register(`planItems.${index}.description`)}
                          minHeight={HCA_LINE_MIN_PX}
                          measureKey={planValues?.[index]?.description}
                        />
                        {descriptionError ? (
                          <p className="px-0.5 text-[10px] font-medium leading-snug text-brand-red-dark">{descriptionError}</p>
                        ) : null}
                      </div>
                    </PlanMotionCell>
                    <PlanMotionCell label="Quién" phase={phase} innerClassName="px-1 py-1.5" className="align-top border-l border-line-soft">
                      <span id={`hca-plan-who-label-${index}`} className="sr-only">
                        Quién · acción {index + 1}
                      </span>
                      <StaffOrNameCell
                        control={control}
                        register={register}
                        paths={{
                          mode: `planItems.${index}.responsibleMode`,
                          staffId: `planItems.${index}.responsibleStaffId`,
                          name: `planItems.${index}.responsibleManualName`,
                        }}
                        lookupMode="sistema"
                        self={
                          selfId ? { staffId: selfId, name: selfName, assign: () => plan.assignStaff(index, selfId) } : undefined
                        }
                        ids={{
                          lookup: `hca-plan-who-${planField.id}`,
                          manual: `hca-plan-who-manual-${planField.id}`,
                          labelledBy: `hca-plan-who-label-${index}`,
                        }}
                        copy={{
                          lookupPlaceholder: "Responsable…",
                          manualPlaceholder: "Nombre del responsable",
                          clearLabel: "Quitar responsable",
                        }}
                        pickLabel={plan.pickLabels[planField.id]}
                        staffLabel={planField.serverId != null ? plan.serverLabels[planField.serverId] : undefined}
                        onPickLabel={(label) => plan.pickLabel(planField.id, label)}
                        onSwitchToManual={(manual) => plan.changeMode(index, manual ? "manual" : "sistema")}
                        staffError={rowErrors?.responsibleStaffId?.message}
                        manualError={rowErrors?.responsibleManualName?.message}
                      />
                    </PlanMotionCell>
                    <PlanMotionCell label="Cuándo" phase={phase} innerClassName="px-1 py-1.5" className="align-top border-l border-line-soft">
                      <div className={`${HCA_TABLE_FIELD} w-full min-w-0`}>
                        <Controller
                          name={`planItems.${index}.dueDate`}
                          control={control}
                          render={({ field }) => (
                            <DateField
                              label="Cuándo"
                              value={field.value}
                              onChange={field.onChange}
                              placeholder="Fecha…"
                              headerLabel="Cuándo"
                              className="w-full"
                              error={rowErrors?.dueDate?.message}
                            />
                          )}
                        />
                      </div>
                    </PlanMotionCell>
                    <PlanMotionCell
                      phase={phase}
                      innerClassName="px-1 py-1.5 flex items-center justify-center min-h-[38px]"
                      className="align-middle border-l border-line-soft text-center max-sm:absolute max-sm:right-0 max-sm:top-1 max-sm:!w-auto max-sm:border-l-0"
                    >
                      {/* Una acción ya guardada no se puede quitar: el servidor no tiene
                          baja para ellas y al guardar volvía a aparecer. */}
                      {rowCount > 1 && planValues?.[index]?.serverId === undefined ? (
                        <button
                          type="button"
                          title="Quitar acción"
                          aria-label="Quitar acción"
                          disabled={plan.motion.isExiting(planField.id)}
                          onClick={() => plan.remove(planField.id)}
                          className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-faint transition-colors hover:bg-zinc-100 hover:text-brand-red active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      ) : (
                        <div className="size-7" aria-hidden="true" />
                      )}
                    </PlanMotionCell>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {rowCount < MAX_PLAN_ROWS && (
          <div className="mt-3 border-t border-line-soft pt-3">
            <Button type="button" size="sm" variant="secondary" onClick={plan.add}>
              <Plus className="h-3.5 w-3.5" />
              Agregar acción
            </Button>
          </div>
        )}
      </HcaFormBlock>

      <HcaFormBlock label="Evidencias">
        <p className="text-xs text-faint mb-3 leading-relaxed">
          Describe cómo se implementó cada acción y adjunta fotos, videos o archivos. La acción debe tener qué, quién y cuándo; el
          borrador no conserva los archivos.
        </p>
        <div className="space-y-3">
          {plan.fields.map((field, index) => (
            <AppleMotionBlock key={field.id} phase={plan.motion.phaseFor(field.id)} rowPreset="composer">
              <div className="rounded-lg border border-line-soft bg-zinc-50/40 p-3">
                <span className="text-[10px] font-heading font-bold uppercase text-faint">Evidencia · Acción {index + 1}</span>
                <TextAreaField
                  label="Notas de evidencia"
                  rows={2}
                  className="mt-1.5"
                  placeholder="Evidencia de la implementación (opcional)…"
                  error={errors.planItems?.[index]?.evidenceNotes?.message}
                  {...register(`planItems.${index}.evidenceNotes`)}
                />
                <EvidenceFilesField control={control} index={index} />
              </div>
            </AppleMotionBlock>
          ))}
        </div>
      </HcaFormBlock>
    </div>
  );
}

interface PlanMotionCellProps {
  phase: AppleListPhase;
  /** Rótulo del campo: en teléfono, donde no hay cabecera de columna, va sobre el valor. */
  label?: string;
  className?: string;
  innerClassName?: string;
  children: ReactNode;
}

/** Celda que se pliega y despliega con la fila; las celdas de tabla no aceptan la animación directamente. */
function PlanMotionCell({ phase, label, className = "", innerClassName = "", children }: PlanMotionCellProps) {
  const collapsed = phase === "from" || phase === "hold" || phase === "out" || phase === "arm";
  const ready = phase === "hold" || phase === "in" || phase === "arm" || phase === "out";
  const motion = phase === "out" || phase === "arm" ? "out" : phase === "idle" ? "idle" : "in";
  const contentAnimation =
    phase === "in"
      ? "animate-plf-composer-row-in"
      : phase === "out"
        ? "animate-plf-composer-row-out"
        : phase === "from" || phase === "hold"
          ? "opacity-0"
          : "";
  return (
    <td
      data-label={label}
      className={`!py-0 max-sm:block max-sm:w-full max-sm:border-l-0 max-sm:px-0 ${
        label
          ? "max-sm:before:block max-sm:before:pb-0.5 max-sm:before:pl-2 max-sm:before:font-heading max-sm:before:text-[10px] max-sm:before:font-bold max-sm:before:uppercase max-sm:before:tracking-[0.08em] max-sm:before:text-faint max-sm:before:content-[attr(data-label)]"
          : ""
      } ${className}`}
    >
      <div
        className="plf-composer-row-shell"
        data-collapsed={collapsed ? "true" : "false"}
        data-ready={ready ? "true" : "false"}
        data-motion={motion}
      >
        <div className="plf-apple-row-clip">
          <div className={`${innerClassName} ${contentAnimation}`}>{children}</div>
        </div>
      </div>
    </td>
  );
}
