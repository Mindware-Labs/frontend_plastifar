import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { EnterpriseFormDraftResumeModal } from "../../components/app/EnterpriseFormDraftResumeModal";
import { MODULE_HEADER_CONTENT_BAND_CLASS } from "../../components/app/ModuleHeader";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { TicketFormsSkeleton } from "../../components/ui/Skeleton";
import { ENTERPRISE_FORM_PICKER_META, type EnterpriseFormPickerKey } from "../../lib/enterpriseFormDrafts";
import type { TicketDetailResponse } from "../../types/api";
import { FormMigrationModal } from "./forms/FormMigrationModal";
import { buildMigratedEditor, buildMigrationSource, type MigrationSource } from "./forms/formMigration";
import { formPrintPath } from "./forms/formRoutes";
import { buildFormScope, type FormScopeKind } from "./forms/formScope";
import { FormsZeroState } from "./forms/FormsZeroState";
import {
  existingFormEditor,
  FORM_TYPE_BY_PICKER,
  newFormEditor,
  type EnterpriseFormType,
  type FormEditorState,
  type RegisteredFormItem,
} from "./forms/formTypes";
import { InlineFormEditor } from "./forms/InlineFormEditor";
import { NewFormPickerModal } from "./forms/NewFormPickerModal";
import { sortOfficialForms } from "./forms/officialFormsCatalog";
import { RegisteredFormCrossfadeShell } from "./forms/RegisteredFormCrossfadeShell";
import { RegisteredFormTabs } from "./forms/RegisteredFormTabs";
import { RegisteredFormView } from "./forms/RegisteredFormView";
import { draftSavedAtLabel, useEnterpriseFormDrafts } from "./forms/useEnterpriseFormDrafts";
import { useFormPermissions } from "./forms/useFormPermissions";
import { useNewFormUrlCommand } from "./forms/useNewFormUrlCommand";
import { useRegisteredFormSelection } from "./forms/useRegisteredFormSelection";
import { useActiveHcaPlan, useTicketForms } from "./forms/useTicketForms";
import { zeroStateVisibility } from "./forms/zeroState";

export type { EnterpriseFormType, RegisteredFormItem };

interface TicketFormsTabProps {
  ticket: TicketDetailResponse;
  /** En tareas independientes la UI es la misma pero el copy habla de la tarea. */
  formScope?: FormScopeKind;
  standaloneTaskId?: number;
  standaloneTaskStatus?: string;
  taskNumber?: string;
  taskTitle?: string;
  onHasFormsChanged?: (hasForms: boolean) => void;
  onTicketStatusChanged?: () => void;
  onViewDocument?: (form: RegisteredFormItem) => void;
}

// En teléfonos la banda alineada al código del ticket se come demasiado ancho.
const TICKET_FORMS_BAND_CLASS = `${MODULE_HEADER_CONTENT_BAND_CLASS} max-sm:pl-0 max-sm:pr-0`;

/** Pestaña Formularios (PF-FOR-034/068/291/109): compone carga, borradores, editor en línea y diálogos; la lógica vive en `./forms`. */
export function TicketFormsTab({
  ticket,
  formScope = "ticket",
  standaloneTaskId,
  standaloneTaskStatus,
  taskNumber,
  taskTitle,
  onHasFormsChanged,
  onTicketStatusChanged,
  onViewDocument,
}: TicketFormsTabProps) {
  const navigate = useNavigate();
  const scope = buildFormScope({ kind: formScope, ticket, taskNumber, taskTitle, standaloneTaskId, standaloneTaskStatus });
  const { read, write } = useFormPermissions(ticket.departmentId);
  const newFormContext = { clientId: ticket.clientId, ticketId: ticket.id, subject: scope.subject };
  const [editor, setEditor] = useState<FormEditorState | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [migrationSource, setMigrationSource] = useState<MigrationSource | null>(null);

  const openNewForm = (pickerKey: EnterpriseFormPickerKey) =>
    setEditor(newFormEditor(FORM_TYPE_BY_PICKER[pickerKey], newFormContext));
  const openExistingForm = (form: RegisteredFormItem) => setEditor(existingFormEditor(form));

  // `?openForm=<formato>` abre uno nuevo; `?openForm=1` junto a `?form=` abre uno registrado.
  useNewFormUrlCommand(openNewForm);
  const drafts = useEnterpriseFormDrafts(ticket.id);
  const forms = useTicketForms({ ticketId: ticket.id, read, scopeKind: scope.kind, onHasFormsChanged });
  const { activeForm, activeIndex, direction, select } = useRegisteredFormSelection(forms.registeredForms, openExistingForm);
  useActiveHcaPlan(activeForm?.type === "hca" ? activeForm.data.id : null, forms.hcaPlans, forms.loadHcaPlan);

  const suggested = ticket.topicSuggestedForm;
  const catalog = useMemo(() => sortOfficialForms(suggested), [suggested]);

  const startOfficialForm = (pickerKey: EnterpriseFormPickerKey) =>
    drafts.beginFormStart(pickerKey, () => openNewForm(pickerKey));

  const closeEditor = () => {
    setEditor(null);
    drafts.resetAfterInlineForm();
  };

  const handleEditorSaved = (type: EnterpriseFormType) => {
    closeEditor();
    void forms.reload();
    // Guardar una HCA no cambia el estado del ticket.
    if (type !== "hca") onTicketStatusChanged?.();
  };

  const openDocument = (form: RegisteredFormItem) => {
    if (onViewDocument) onViewDocument(form);
    else navigate(formPrintPath(form));
  };

  const confirmMigration = (target: EnterpriseFormType, migrateCommonFields: boolean) => {
    if (!migrationSource) return;
    setMigrationSource(null);
    setEditor(buildMigratedEditor(target, migrationSource.data, migrateCommonFields, newFormContext));
  };

  const embeddedInTask = scope.kind === "task";

  if (forms.loading && !editor) {
    // Misma banda que el contenido cargado: el esqueleto no debe ensancharse ni salirse de la caja.
    return (
      <div className={embeddedInTask ? "w-full min-w-0" : `mt-3.5 min-w-0 ${TICKET_FORMS_BAND_CLASS}`}>
        <TicketFormsSkeleton />
      </div>
    );
  }

  if (forms.error) {
    return (
      <div className="mt-4 flex flex-col items-start gap-3">
        <Alert variant="error" className="w-full">
          {forms.error}
        </Alert>
        <Button type="button" variant="secondary" size="sm" onClick={() => void forms.reload()}>
          Reintentar
        </Button>
      </div>
    );
  }

  if (editor) {
    // En ficha de tarea: mismo ancho que Datos/Notas, sin la banda del header de tickets.
    return (
      <div className={embeddedInTask ? "w-full min-w-0" : `mt-3.5 w-full min-w-0 ${TICKET_FORMS_BAND_CLASS}`}>
        <InlineFormEditor
          editor={editor}
          ticket={ticket}
          scope={scope}
          productLines={forms.productLines}
          onTicketStatusChanged={onTicketStatusChanged}
          onClose={closeEditor}
          onSaved={handleEditorSaved}
        />
      </div>
    );
  }

  const registeredForms = forms.registeredForms;
  const zeroState = zeroStateVisibility({
    hasRegisteredForms: registeredForms.length > 0,
    draftsCount: drafts.pendingDrafts.length,
    landingDismissed: drafts.landingDismissed,
    landingExiting: drafts.landingExiting,
  });
  const resumePrompt = drafts.resumePrompt;

  return (
    <div
      className={
        embeddedInTask
          ? "min-w-0 w-full space-y-3.5 animate-plf-fade"
          : `mt-3.5 min-w-0 space-y-4 animate-plf-fade ${TICKET_FORMS_BAND_CLASS}`
      }
    >
      {registeredForms.length === 0 ? (
        <FormsZeroState
          showLanding={zeroState.landing}
          showGrid={zeroState.grid}
          landingExiting={drafts.landingExiting}
          hostKindLabel={scope.hostKindLabel}
          scopeCode={scope.code}
          drafts={drafts.pendingDrafts}
          onResumeDraft={openNewForm}
          onDiscardDraft={drafts.discardDraft}
          onBrowseForms={drafts.browseOfficialForms}
          grid={{
            scope,
            forms: catalog,
            suggested,
            topicName: ticket.topicName,
            writable: write,
            draftKeys: drafts.draftKeys,
            staggerIn: drafts.gridStaggerIn,
            onStart: startOfficialForm,
          }}
        />
      ) : (
        <div className="space-y-3">
          {registeredForms.length > 1 && (
            <RegisteredFormTabs
              forms={registeredForms}
              activeKey={activeForm?.key}
              activeIndex={activeIndex}
              onSelect={select}
            />
          )}
          {activeForm && (
            <RegisteredFormCrossfadeShell
              activeKey={activeForm.key}
              direction={direction}
              enabled={registeredForms.length > 1}
              forms={registeredForms}
            >
              {(form) => (
                <RegisteredFormView
                  form={form}
                  scope={scope}
                  hcaPlanItems={form.type === "hca" ? forms.hcaPlans[form.data.id] : undefined}
                  onAddAnother={() => setPickerOpen(true)}
                  onOpenDocument={openDocument}
                  onEdit={openExistingForm}
                  onMigrate={(source) => setMigrationSource(buildMigrationSource(source))}
                />
              )}
            </RegisteredFormCrossfadeShell>
          )}
        </div>
      )}

      {migrationSource && (
        <FormMigrationModal
          source={migrationSource}
          scopeLabel={scope.label}
          onCancel={() => setMigrationSource(null)}
          onConfirm={confirmMigration}
        />
      )}

      {pickerOpen && (
        <NewFormPickerModal
          eyebrow={`${scope.hostKindLabel} ${scope.code}`}
          forms={catalog}
          suggested={suggested}
          writable={write}
          hasDraft={drafts.hasStoredDraft}
          onPick={startOfficialForm}
          onClose={() => setPickerOpen(false)}
        />
      )}

      {resumePrompt ? (
        <EnterpriseFormDraftResumeModal
          open
          formCode={ENTERPRISE_FORM_PICKER_META[resumePrompt.pickerKey].formCode}
          formTitle={ENTERPRISE_FORM_PICKER_META[resumePrompt.pickerKey].title}
          ticketNumber={scope.code}
          hostKindLabel={scope.hostKindLabel}
          savedAtLabel={resumePrompt.savedAt ? draftSavedAtLabel(resumePrompt.savedAt) : null}
          stepLabel={resumePrompt.step ? `Paso ${resumePrompt.step}` : null}
          onResume={drafts.resumeFromPrompt}
          onCancel={drafts.cancelPrompt}
        />
      ) : null}
    </div>
  );
}
