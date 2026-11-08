import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../components/ui/Button";
import { Modal } from "../../../components/ui/Modal";
import { defaultMigrationTarget, MIGRATION_TARGETS, type MigrationSource } from "./formMigration";
import type { EnterpriseFormType } from "./formTypes";

interface FormMigrationModalProps {
  source: MigrationSource;
  scopeLabel: string;
  onCancel: () => void;
  onConfirm: (target: EnterpriseFormType, migrateCommonFields: boolean) => void;
}

/** «Cambiar de formulario»: elige otro formato y, opcionalmente, lleva los datos comunes al nuevo. */
export function FormMigrationModal({ source, scopeLabel, onCancel, onConfirm }: FormMigrationModalProps) {
  const [target, setTarget] = useState<EnterpriseFormType>(() => defaultMigrationTarget(source.type));
  const [migrateCommonFields, setMigrateCommonFields] = useState(true);

  return (
    <Modal
      title="Cambiar de Formulario"
      eyebrow="Migración entre procesos de Plastifar"
      description={`Selecciona el nuevo formulario empresarial al que deseas cambiar en esta ${scopeLabel}.`}
      onClose={onCancel}
    >
      <div className="space-y-4">
        <div className="rounded-lg bg-zinc-50 p-3 border border-zinc-200 text-xs">
          <span className="font-heading text-[10px] font-bold uppercase text-zinc-400">Formulario actual:</span>
          <p className="font-semibold text-zinc-800 mt-0.5">{source.label}</p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-800 mb-1.5">¿A qué formulario deseas cambiar?</label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {MIGRATION_TARGETS.filter((opt) => opt.id !== source.type).map((opt) => {
              const isSelected = target === opt.id;
              return (
                <div
                  key={opt.id}
                  onClick={() => setTarget(opt.id)}
                  className={`cursor-pointer rounded-lg border p-3 text-xs transition-all ${
                    isSelected
                      ? "border-brand-red bg-brand-red/5 ring-1 ring-brand-red/30"
                      : "border-zinc-200 bg-white hover:border-zinc-300"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold uppercase text-brand-red">{opt.code}</span>
                    {isSelected && <CheckCircle2 className="size-3.5 text-brand-red" />}
                  </div>
                  <p className="mt-1 font-semibold text-zinc-900">{opt.label}</p>
                  <p className="mt-0.5 text-[11px] text-zinc-500">{opt.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3.5 text-xs">
          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={migrateCommonFields}
              onChange={(e) => setMigrateCommonFields(e.target.checked)}
              className="mt-0.5 size-4 rounded border-amber-300 text-brand-red focus:ring-brand-red"
            />
            <div>
              <span className="font-semibold text-amber-900">Migrar datos comunes al nuevo formulario (Recomendado)</span>
              <p className="mt-0.5 text-[11.5px] text-amber-800 leading-relaxed">
                {`Transfiere automáticamente el cliente, la referencia de factura, las líneas de producto cargadas y la descripción o nota. El formulario actual permanecerá guardado en esta ${scopeLabel}.`}
              </p>
            </div>
          </label>

          {migrateCommonFields && source.data.lines.length > 0 && (
            <div className="mt-2.5 pt-2.5 border-t border-amber-200/60 text-[11px] text-amber-900">
              <span className="font-medium">Se transferirán:</span> {source.data.lines.length} producto(s)
              {source.data.invoiceRef ? ` · Factura: ${source.data.invoiceRef}` : ""}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100">
          <Button variant="secondary" size="sm" onClick={onCancel}>
            Cancelar
          </Button>
          <Button variant="primary" size="sm" onClick={() => onConfirm(target, migrateCommonFields)}>
            Continuar al nuevo formulario
          </Button>
        </div>
      </div>
    </Modal>
  );
}
