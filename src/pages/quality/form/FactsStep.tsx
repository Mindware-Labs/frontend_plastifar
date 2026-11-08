import { Plus, Trash2 } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
import { useWatch, type Control, type FieldErrors, type UseFormRegister } from "react-hook-form";
import { AppleMotionBlock } from "../../../components/ui/AppleMotionBlock";
import { Button } from "../../../components/ui/Button";
import { TEXTAREA_AUTO_GROW_CLASS, TextAreaField } from "../../../components/ui/Field";
import { AutoGrowTextarea } from "../../../components/ui/AutoGrowTextarea";
import { autoResizeTextarea } from "../../../lib/autoResizeTextarea";
import { HcaFormBlock } from "../HcaFormBlock";
import { HCA_LINE_MIN_PX } from "./hcaLayout";
import { MAX_CAUSES, type HcaFormValues } from "./hcaSchema";
import type { useHcaCauses } from "./useHcaRows";

interface FactsStepProps {
  control: Control<HcaFormValues>;
  register: UseFormRegister<HcaFormValues>;
  errors: FieldErrors<HcaFormValues>;
  causes: ReturnType<typeof useHcaCauses>;
  /** «Ticket» o «Tarea», con el rótulo y cliente del caso si vienen fijados. */
  contextCodeLabel: string;
  fixedTicketLabel: string | undefined;
  ticketClientName: string | undefined;
}

/** Paso 2: descripción del hecho, acción inmediata y causas (hasta 20). */
export function FactsStep({ control, register, errors, causes, contextCodeLabel, fixedTicketLabel, ticketClientName }: FactsStepProps) {
  const descriptionRef = useRef<HTMLTextAreaElement | null>(null);
  const immediateActionRef = useRef<HTMLTextAreaElement | null>(null);
  const descriptionValue = useWatch({ control, name: "description" });
  const immediateActionValue = useWatch({ control, name: "immediateAction" });
  const causesValue = useWatch({ control, name: "causes" });
  const causesCount = causes.fields.length;
  const description = register("description");
  const immediateAction = register("immediateAction");

  useLayoutEffect(() => {
    autoResizeTextarea(descriptionRef.current, 96);
    autoResizeTextarea(immediateActionRef.current, 64);
  }, [descriptionValue, immediateActionValue]);

  return (
    <div className="flex flex-col gap-4 animate-plf-fade max-w-4xl mx-auto w-full">
      {fixedTicketLabel && (
        <p className="text-[11px] text-zinc-500 leading-snug">
          {contextCodeLabel} vinculada: <span className="font-medium text-zinc-700">{fixedTicketLabel}</span>
          {ticketClientName ? ` · ${ticketClientName}` : ""}
        </p>
      )}
      <HcaFormBlock label="Hecho">
        <TextAreaField
          label="Descripción del hecho / no conformidad"
          required
          rows={3}
          className={TEXTAREA_AUTO_GROW_CLASS}
          placeholder="Describe qué ocurrió: lote, cantidad, efecto y contexto operativo…"
          error={errors.description?.message}
          name={description.name}
          onBlur={description.onBlur}
          onChange={(event) => {
            void description.onChange(event);
            autoResizeTextarea(event.target, 96);
          }}
          ref={(element) => {
            description.ref(element);
            descriptionRef.current = element;
            autoResizeTextarea(element, 96);
          }}
        />
        <div className="mt-3">
          <TextAreaField
            label="Acción inmediata (opcional)"
            rows={2}
            className={TEXTAREA_AUTO_GROW_CLASS}
            placeholder="Contención aplicada al detectar el problema…"
            error={errors.immediateAction?.message}
            name={immediateAction.name}
            onBlur={immediateAction.onBlur}
            onChange={(event) => {
              void immediateAction.onChange(event);
              autoResizeTextarea(event.target, 64);
            }}
            ref={(element) => {
              immediateAction.ref(element);
              immediateActionRef.current = element;
              autoResizeTextarea(element, 64);
            }}
          />
        </div>
      </HcaFormBlock>

      <HcaFormBlock label="Causas">
        <div className="space-y-4">
          {causes.fields.map((field, index) => {
            const causeFieldId = `hca-cause-${field.id}`;
            const causeLabel = index === 0 ? "Causa identificada" : `Causa ${index + 1}`;
            const causeError = errors.causes?.[index]?.text?.message;

            return (
              <AppleMotionBlock key={field.id} phase={causes.motion.phaseFor(field.id)} rowPreset="composer">
                <div className="space-y-1.5 pb-0.5">
                  <div className="flex h-6 items-center justify-between">
                    <label
                      htmlFor={causeFieldId}
                      className="flex items-center gap-1.5 font-heading text-xs font-semibold tracking-wide text-zinc-700"
                    >
                      <span className="font-mono text-[11px] font-bold text-faint">{index + 1}.</span>
                      <span>{causeLabel}</span>
                    </label>
                    {causesCount > 1 ? (
                      <button
                        type="button"
                        title={`Quitar ${causeLabel.toLowerCase()}`}
                        aria-label={`Quitar ${causeLabel.toLowerCase()}`}
                        disabled={causes.motion.isExiting(field.id)}
                        onClick={() => causes.remove(field.id)}
                        className="inline-flex size-6 cursor-pointer items-center justify-center rounded-md text-faint transition-colors hover:bg-zinc-100 hover:text-brand-red active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    ) : (
                      <div className="size-6" aria-hidden="true" />
                    )}
                  </div>
                  <AutoGrowTextarea
                    id={causeFieldId}
                    rows={1}
                    aria-invalid={causeError !== undefined}
                    placeholder="Describe una causa raíz o factor contribuyente…"
                    className={`w-full rounded-edge border bg-white px-3 py-2.5 text-[13px] leading-relaxed text-ink outline-none transition-colors placeholder:text-faint ${
                      causeError
                        ? "border-brand-red bg-brand-red/[0.02] focus:ring-3 focus:ring-brand-red/10"
                        : "border-line-strong hover:border-hairline-hover focus:border-brand-red focus:ring-3 focus:ring-brand-red/10"
                    } ${TEXTAREA_AUTO_GROW_CLASS}`}
                    registration={register(`causes.${index}.text`)}
                    minHeight={HCA_LINE_MIN_PX}
                    measureKey={causesValue?.[index]?.text}
                  />
                  {causeError ? (
                    <p className="animate-plf-shake text-[11px] font-medium text-brand-red-dark leading-none">{causeError}</p>
                  ) : null}
                </div>
              </AppleMotionBlock>
            );
          })}
          {typeof errors.causes?.message === "string" && (
            <p className="text-[11.5px] font-medium text-brand-red">{errors.causes.message}</p>
          )}
          {causesCount < MAX_CAUSES && (
            <div className="pt-0.5">
              <Button type="button" size="sm" variant="secondary" onClick={causes.add}>
                <Plus className="h-3.5 w-3.5" />
                Agregar causa
              </Button>
            </div>
          )}
        </div>
      </HcaFormBlock>
    </div>
  );
}
