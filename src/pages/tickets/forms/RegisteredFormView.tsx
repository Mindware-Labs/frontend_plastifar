import { FileText, Plus } from "lucide-react";
import { Button } from "../../../components/ui/Button";
import { TaskFormHostLinkSubtitle } from "../../../lib/taskFormPresentation";
import type { ActionPlanItem } from "../../../types/quality";
import { FormActionsMenu } from "./FormActionsMenu";
import type { FormScope } from "./formScope";
import { FormStatusBadges } from "./FormStatusBadges";
import type { RegisteredFormItem } from "./formTypes";
import { ClaimSummary } from "./summaries/ClaimSummary";
import { DiscrepancySummary } from "./summaries/DiscrepancySummary";
import { HcaSummary } from "./summaries/HcaSummary";
import { WithdrawalSummary } from "./summaries/WithdrawalSummary";

interface RegisteredFormViewProps {
  form: RegisteredFormItem;
  scope: FormScope;
  /** Plan de acción de la HCA visible; undefined mientras carga. */
  hcaPlanItems: ActionPlanItem[] | undefined;
  onAddAnother: () => void;
  onOpenDocument: (form: RegisteredFormItem) => void;
  onEdit: (form: RegisteredFormItem) => void;
  onMigrate: (form: RegisteredFormItem) => void;
}

/** Ficha de un formulario registrado: cabecera con acciones y su resumen según el formato. */
export function RegisteredFormView({ form, scope, hcaPlanItems, ...actions }: RegisteredFormViewProps) {
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-100 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-heading text-[11px] font-bold uppercase tracking-wider text-brand-red bg-brand-red/10 px-2 py-0.5 rounded">
              {form.code}
            </span>
            <h3 className="text-sm font-semibold text-zinc-900">{form.title}</h3>
            <FormStatusBadges form={form} />
          </div>
          {scope.kind === "task" ? (
            <TaskFormHostLinkSubtitle taskNumber={scope.taskCode} />
          ) : (
            <p className="mt-1 text-xs text-zinc-500">Formulario empresarial vinculado a {scope.code} · Plastifar S.A.</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            size="sm"
            variant="primary"
            onClick={actions.onAddAnother}
            title={`Llenar o agregar otro formulario vinculado a esta ${scope.label}`}
          >
            <Plus className="size-3.5 mr-1" />
            Llenar otro formulario
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => actions.onOpenDocument(form)}
            title="Ver y exportar documento oficial (Excel, PDF e impresión)"
          >
            <FileText className="size-3.5 mr-1 text-zinc-600" />
            Documento
          </Button>
          <FormActionsMenu form={form} onEdit={actions.onEdit} onMigrate={actions.onMigrate} />
        </div>
      </div>

      <div className="mt-4">
        <FormSummary form={form} scope={scope} hcaPlanItems={hcaPlanItems} />
      </div>
    </>
  );
}

function FormSummary({ form, scope, hcaPlanItems }: Pick<RegisteredFormViewProps, "form" | "scope" | "hcaPlanItems">) {
  switch (form.type) {
    case "reclamacion":
      return <ClaimSummary claim={form.data} scope={scope} />;
    case "retiro":
      return <WithdrawalSummary withdrawal={form.data} scope={scope} />;
    case "discrepancia":
      return <DiscrepancySummary detail={form.data} scope={scope} />;
    case "hca":
      return <HcaSummary sheet={form.data} planItems={hcaPlanItems} scope={scope} />;
  }
}
