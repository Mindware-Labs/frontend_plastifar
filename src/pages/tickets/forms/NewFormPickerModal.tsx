import { EnterpriseFormDraftBadge } from "../../../components/app/EnterpriseFormDraftBadge";
import { Button } from "../../../components/ui/Button";
import { Modal } from "../../../components/ui/Modal";
import type { EnterpriseFormPickerKey } from "../../../lib/enterpriseFormDrafts";
import type { OfficialFormEntry } from "./officialFormsCatalog";

interface NewFormPickerModalProps {
  /** «Ticket PLT-…» o «Tarea TAR-…». */
  eyebrow: string;
  forms: OfficialFormEntry[];
  suggested: string | null | undefined;
  writable: Record<EnterpriseFormPickerKey, boolean>;
  hasDraft: (pickerKey: EnterpriseFormPickerKey) => boolean;
  onPick: (pickerKey: EnterpriseFormPickerKey) => void;
  onClose: () => void;
}

/** «Llenar otro formulario»: el mismo catálogo oficial en tarjetas compactas. */
export function NewFormPickerModal({ eyebrow, forms, suggested, writable, hasDraft, onPick, onClose }: NewFormPickerModalProps) {
  return (
    <Modal
      title="Formulario oficial"
      eyebrow={eyebrow}
      description="Selecciona el formato empresarial que deseas iniciar o retomar."
      onClose={onClose}
      maxWidth="max-w-2xl"
      footer={
        <div className="flex w-full items-center justify-end">
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Cancelar
          </Button>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {forms.map((form) => {
          const isRecommended = form.key === suggested;
          const disabled = !writable[form.key];
          const Icon = form.icon;
          return (
            <button
              key={form.key}
              type="button"
              disabled={disabled}
              onClick={() => {
                onClose();
                onPick(form.key);
              }}
              className={`flex min-h-[9.5rem] flex-col rounded-xl border p-4 text-left transition-all ${
                isRecommended
                  ? "border-brand-red/40 bg-brand-red/[0.04] ring-1 ring-brand-red/20 hover:bg-brand-red/[0.07]"
                  : "border-zinc-200 bg-white hover:border-zinc-300 hover:bg-zinc-50/80"
              } ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className={`font-heading text-[10px] font-bold uppercase tracking-[0.08em] ${form.codeColor}`}>
                  {form.code}
                </span>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  {isRecommended ? (
                    <span className="rounded-md border border-brand-red/20 bg-brand-red/10 px-1.5 py-0.5 text-[10px] font-bold text-brand-red">
                      Recomendado
                    </span>
                  ) : null}
                  {hasDraft(form.key) ? <EnterpriseFormDraftBadge className="px-1.5 py-0.5 text-[10px]" /> : null}
                </div>
              </div>
              <span className="mt-2 text-[13px] font-semibold leading-snug text-zinc-900">{form.title}</span>
              <span className="mt-1 line-clamp-2 flex-1 text-[11.5px] leading-relaxed text-zinc-500">{form.description}</span>
              <div className="mt-3 flex items-center justify-between border-t border-zinc-100 pt-2.5 text-[10.5px] text-zinc-400">
                <span>{form.dept}</span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-700">
                  Iniciar
                  <Icon className="size-3" />
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
