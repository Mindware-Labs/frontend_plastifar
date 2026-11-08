import { Plus, Trash2 } from "lucide-react";
import {
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormGetValues,
  type UseFormRegister,
} from "react-hook-form";
import { TEXTAREA_AUTO_GROW_CLASS } from "../../../components/ui/Field";
import { RowAction } from "../../../components/ui/RowAction";
import { AutoGrowTextarea } from "../../../components/ui/AutoGrowTextarea";
import { HCA_LINE_MIN_PX } from "./hcaLayout";
import { MAX_PARTICIPANTS, type HcaFormValues } from "./hcaSchema";
import { StaffOrNameCell } from "./StaffOrNameCell";
import type { useHcaParticipants } from "./useHcaRows";

const FIELD_LABEL_CLASS = "mb-1 block font-heading text-[11.5px] font-semibold text-faint";
/** Columna de la acción «Quitar» a la derecha de cada participante. */
const ROW_GRID = { gridTemplateColumns: "minmax(0, 1fr) 1.75rem" };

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

/** Paso 4: quién elaboró, otro participante opcional y comentarios de cierre. */
export function ParticipantsStep(props: ParticipantsStepProps) {
  const { control, register, errors, participants } = props;
  const commentsValue = useWatch({ control, name: "comments" });
  const [elaboroField, ...others] = participants.fields;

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
      staffError={errors.participants?.[index]?.staffId?.message}
      manualError={errors.participants?.[index]?.name?.message}
    />
  );

  return (
    <div className="animate-plf-fade mx-auto w-full max-w-3xl">
      <div className="overflow-hidden rounded-xl border border-zinc-200/90 bg-white shadow-2xs">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-stretch lg:divide-x lg:divide-zinc-100">
          <div className="min-w-0 p-3 sm:p-4">
            <div className="grid gap-x-1 gap-y-2" style={ROW_GRID}>
              {elaboroField ? (
                <>
                  <div className="flex items-center justify-between gap-2" style={{ gridColumn: "1 / -1" }}>
                    <label htmlFor={`hca-participant-${elaboroField.id}`} className="font-heading text-[11.5px] font-semibold text-faint">
                      Elaboró
                      <span className="ml-1 font-normal text-faint">· tu usuario</span>
                    </label>
                    {participants.fields.length < MAX_PARTICIPANTS ? (
                      <button
                        type="button"
                        onClick={participants.add}
                        className="inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-800"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden />
                        Otro
                      </button>
                    ) : null}
                  </div>
                  <div className="min-w-0">{renderCell(0, elaboroField.id)}</div>
                  <span className="h-7 w-7 shrink-0 self-center" aria-hidden />
                </>
              ) : null}

              {others.map((field, otherIndex) => {
                const index = otherIndex + 1;
                const exiting = participants.removingIds.has(field.id);
                const entering = participants.enteringIds.has(field.id);
                return (
                  <div
                    key={field.id}
                    className={`col-span-full grid gap-x-1 gap-y-1 ${
                      exiting ? "animate-plf-list-row-out" : entering ? "animate-plf-list-row-in" : ""
                    }`}
                    style={ROW_GRID}
                  >
                    <label htmlFor={`hca-participant-${field.id}`} className={FIELD_LABEL_CLASS} style={{ gridColumn: "1 / -1" }}>
                      Otro
                    </label>
                    <div className="min-w-0">{renderCell(index, field.id)}</div>
                    <div className="flex self-center justify-center">
                      <RowAction
                        label="Quitar participante"
                        icon={Trash2}
                        danger
                        disabled={exiting}
                        onClick={() => participants.remove(index)}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex min-h-0 min-w-0 flex-col border-t border-zinc-100 p-3 sm:p-4 lg:border-t-0">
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
    </div>
  );
}
