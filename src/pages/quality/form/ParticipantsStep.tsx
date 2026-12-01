import { Plus, Trash2, Users } from "lucide-react";
import { useEffect, useEffectEvent, useState } from "react";
import {
  useFormState,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormGetValues,
  type UseFormRegister,
} from "react-hook-form";
import { TEXTAREA_AUTO_GROW_CLASS } from "../../../components/ui/Field";
import { RowAction } from "../../../components/ui/RowAction";
import { AppleMotionBlock } from "../../../components/ui/AppleMotionBlock";
import { AutoGrowTextarea } from "../../../components/ui/AutoGrowTextarea";
import { HCA_LINE_MIN_PX } from "./hcaLayout";
import { takenParticipantReason } from "./hcaParticipants";
import type { HcaFormValues } from "./hcaSchema";
import { ParticipantsModal } from "./ParticipantsModal";
import { StaffOrNameCell } from "./StaffOrNameCell";
import type { useHcaParticipants } from "./useHcaRows";

const FIELD_LABEL_CLASS = "mb-1 block font-heading text-[11.5px] font-semibold text-faint";
/** Columna de la acción «Quitar» a la derecha de cada participante. */
const ROW_GRID = { gridTemplateColumns: "minmax(0, 1fr) 1.75rem" };
/** Participantes a la vista en el paso («Elaboró» y otro); el resto está en la ventana. */
const INLINE_ROWS = 2;
const LINK_BUTTON_CLASS =
  "inline-flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-faint transition-colors hover:bg-zinc-100 hover:text-ink";

interface ParticipantsStepProps {
  control: Control<HcaFormValues>;
  register: UseFormRegister<HcaFormValues>;
  getValues: UseFormGetValues<HcaFormValues>;
  errors: FieldErrors<HcaFormValues>;
  participants: ReturnType<typeof useHcaParticipants>;
  currentStaffId: number | undefined;
  /** Nombre visible del usuario actual («Elaboró» por defecto). */
  elaboradoLabel: string;
}

/** Paso 4: quién elaboró, los demás participantes (más de dos, en una ventana) y comentarios de cierre. */
export function ParticipantsStep(props: ParticipantsStepProps) {
  const { control, register, errors, participants } = props;
  const commentsValue = useWatch({ control, name: "comments" });
  // Repinta las filas al cambiar cualquiera, para que las listas abiertas marquen a quien ya está.
  useWatch({ control, name: "participants" });
  const [elaboroField, ...others] = participants.fields.slice(0, INLINE_ROWS);
  const total = participants.fields.length;
  const [showAll, setShowAll] = useState(false);
  const { submitCount } = useFormState({ control });
  const hiddenErrors = participants.fields.filter((_, index) => index >= INLINE_ROWS && errors.participants?.[index]).length;

  // Un error en una fila oculta no se puede enfocar: al intentar guardar se abre la ventana.
  const revealHiddenErrors = useEffectEvent(() => {
    if (hiddenErrors > 0) setShowAll(true);
  });
  useEffect(() => {
    if (submitCount > 0) revealHiddenErrors();
  }, [submitCount]);

  const addParticipant = () => {
    if (total >= INLINE_ROWS) setShowAll(true);
    participants.add();
  };

  /** Al cerrar se descartan los renglones que quedaron en blanco fuera de la vista. */
  const closeAll = () => {
    setShowAll(false);
    for (let index = total - 1; index >= INLINE_ROWS; index -= 1) {
      const row = props.getValues(`participants.${index}`);
      if (row && row.serverId === undefined && row.staffId === "" && row.name.trim() === "") participants.remove(index);
    }
  };

  /** Rótulo de la persona elegida: el usuario actual se muestra con su nombre; otra, con el que trae la fila. */
  const staffLabelFor = (index: number): string | undefined => {
    const row = props.getValues(`participants.${index}`);
    if (row?.kind !== "personal" || row.staffId === "") return undefined;
    if (row.staffId === String(props.currentStaffId ?? "")) return props.elaboradoLabel;
    return row.name.trim() !== "" ? row.name.trim() : undefined;
  };

  const renderCell = (index: number, rowId: string) => (
    <StaffOrNameCell
      control={control}
      register={register}
      paths={{ mode: `participants.${index}.kind`, staffId: `participants.${index}.staffId`, name: `participants.${index}.name` }}
      lookupMode="personal"
      ids={{ lookup: `hca-participant-${rowId}`, manual: `hca-participant-manual-${rowId}` }}
      copy={{ lookupPlaceholder: "Participante…", manualPlaceholder: "Nombre completo…", clearLabel: "Quitar participante" }}
      pickLabel={participants.pickLabels[rowId]}
      staffLabel={staffLabelFor(index)}
      onPickLabel={(label) => participants.pickLabel(rowId, label)}
      onSwitchToManual={(manual) => participants.changeKind(index, manual ? "manual" : "personal")}
      disabledReason={(staffId) => takenParticipantReason(props.getValues("participants"), index, staffId)}
      staffError={errors.participants?.[index]?.staffId?.message}
      manualError={errors.participants?.[index]?.name?.message}
    />
  );

  return (
    <div className="animate-plf-fade mx-auto w-full max-w-3xl">
      <div className="overflow-hidden rounded-xl border border-line bg-white shadow-2xs">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-stretch lg:divide-x lg:divide-line-soft">
          <div className="min-w-0 p-3 sm:p-4">
            <div className="grid gap-x-1 gap-y-2" style={ROW_GRID}>
              {elaboroField ? (
                <>
                  <label
                    htmlFor={`hca-participant-${elaboroField.id}`}
                    className="font-heading text-[11.5px] font-semibold text-faint"
                    style={{ gridColumn: "1 / -1" }}
                  >
                    Elaboró
                    <span className="ml-1 font-normal text-faint">· tu usuario</span>
                  </label>
                  <div className="min-h-8 min-w-0">
                    {showAll ? null : <div className="animate-plf-fade">{renderCell(0, elaboroField.id)}</div>}
                  </div>
                  <span className="h-7 w-7 shrink-0 self-center" aria-hidden />
                </>
              ) : null}

              {others.map((field, otherIndex) => {
                const index = otherIndex + 1;
                return (
                  <AppleMotionBlock
                    key={field.id}
                    phase={participants.motion.phaseFor(field.id)}
                    rowPreset="composer"
                    className="col-span-full"
                  >
                    <div className="grid gap-x-1 gap-y-1" style={ROW_GRID}>
                      <label
                        htmlFor={`hca-participant-${field.id}`}
                        className={FIELD_LABEL_CLASS}
                        style={{ gridColumn: "1 / -1" }}
                      >
                        Otro
                      </label>
                      <div className="min-h-8 min-w-0">{showAll ? null : <div className="animate-plf-fade">{renderCell(index, field.id)}</div>}</div>
                      <div className="flex self-center justify-center">
                        <RowAction
                          label="Quitar participante"
                          icon={Trash2}
                          danger
                          disabled={participants.motion.isExiting(field.id)}
                          onClick={() => participants.remove(index)}
                        />
                      </div>
                    </div>
                  </AppleMotionBlock>
                );
              })}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
              <button type="button" onClick={addParticipant} className={LINK_BUTTON_CLASS}>
                <Plus className="h-3.5 w-3.5" aria-hidden />
                Agregar participante
              </button>
              {total > INLINE_ROWS && (
                <button
                  type="button"
                  onClick={() => setShowAll(true)}
                  className={`animate-plf-fade ${LINK_BUTTON_CLASS} ${hiddenErrors > 0 ? "!text-brand-red-dark" : ""}`}
                >
                  <Users className="h-3.5 w-3.5" aria-hidden />
                  Ver todos ({total}){hiddenErrors > 0 ? ` · ${hiddenErrors} por revisar` : ""}
                </button>
              )}
            </div>
          </div>

          <div className="flex min-h-0 min-w-0 flex-col border-t border-line-soft p-3 sm:p-4 lg:border-t-0">
            <label htmlFor="hca-comments" className={FIELD_LABEL_CLASS}>
              Comentarios
            </label>
            <AutoGrowTextarea
              id="hca-comments"
              rows={1}
              placeholder="Acuerdos de seguimiento o notas para el cierre…"
              aria-invalid={errors.comments?.message !== undefined}
              className={`min-h-[42px] w-full flex-1 rounded-edge border bg-white px-3 py-2.5 text-[13px] leading-relaxed text-ink outline-none transition-colors placeholder:text-faint lg:min-h-[42px] ${
                errors.comments?.message
                  ? "border-brand-red bg-brand-red/[0.02] focus:ring-3 focus:ring-brand-red/10"
                  : "border-line-strong hover:border-hairline-hover focus:border-brand-red focus:ring-3 focus:ring-brand-red/10"
              } ${TEXTAREA_AUTO_GROW_CLASS}`}
              registration={register("comments")}
              minHeight={HCA_LINE_MIN_PX}
              measureKey={`${commentsValue}|${participants.fields.length}`}
            />
            {errors.comments?.message ? (
              <p className="mt-1 text-[10px] font-medium leading-snug text-brand-red-dark">{errors.comments.message}</p>
            ) : null}
          </div>
        </div>
      </div>
      {showAll && <ParticipantsModal participants={participants} renderCell={renderCell} onClose={closeAll} />}
    </div>
  );
}
