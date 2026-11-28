import { useRef, useState } from "react";
import { ApiError } from "../../api/client";
import { settingsApi } from "../../api/settings";
import { Alert } from "../../components/ui/Alert";
import { Modal } from "../../components/ui/Modal";
import { useModalAnimation } from "../../hooks/useModalAnimation";
import { durationToMinutes } from "../../lib/sla";
import type { Holiday, SlaPolicy } from "../../types/settings";
import { SlaBehaviorSection } from "./sla/SlaBehaviorSection";
import { SlaCommitmentSection } from "./sla/SlaCommitmentSection";
import { SlaLiveSimulationPanel } from "./sla/SlaLiveSimulationPanel";
import { SlaModalFooter } from "./sla/SlaModalFooter";
import { SlaScopeSection } from "./sla/SlaScopeSection";
import { SlaSimulationModal } from "./sla/SlaSimulationModal";
import { SlaWorkdaySection } from "./sla/SlaWorkdaySection";
import { toSaveSlaRequest, type SlaFormValues } from "./sla/slaFormModel";
import { useBlurInitialFocus } from "./sla/useBlurInitialFocus";
import { useSlaForm } from "./sla/useSlaForm";
import { useSlaSimulation } from "./sla/useSlaSimulation";

interface SlaModalProps {
  policy?: SlaPolicy;
  holidays: Holiday[];
  onClose: () => void;
  onSaved: (policy: SlaPolicy) => void;
}

export function SlaModal({ policy, holidays, onClose, onSaved }: SlaModalProps) {
  const isEdit = policy !== undefined;
  const [formError, setFormError] = useState<string | null>(null);
  const plazoInputAnchorRef = useRef<HTMLDivElement>(null);
  const { isExiting, requestClose } = useModalAnimation();

  const {
    control,
    register,
    handleSubmit,
    setValue,
    errors,
    isSubmitting,
    stateOf,
    nameError,
    selectedType,
    selectedPriority,
    businessHoursOnly,
    workdayStart,
    workdayEnd,
    workDays,
    resolutionQty,
    resolutionUnit,
    slaFormMissing,
    perWorkday,
    computedResolutionMinutes,
  } = useSlaForm(policy);

  const { simulationOpen, setSimulationOpen, simulation, plazoSummary } = useSlaSimulation({
    computedResolutionMinutes,
    businessHoursOnly,
    workdayStart,
    workdayEnd,
    workDays,
    holidays,
    resolutionQty,
    resolutionUnit,
  });

  useBlurInitialFocus();

  function handleKeyDown(e: React.KeyboardEvent<HTMLFormElement>) {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      void handleSubmit(onSubmit)();
    }
  }

  async function onSubmit(form: SlaFormValues) {
    setFormError(null);

    const resMins = durationToMinutes(
      Number(form.resolutionQty),
      form.resolutionUnit,
      form.businessHoursOnly,
      perWorkday,
      form.workDays.length,
    );

    const request = toSaveSlaRequest(form, resMins);

    try {
      const saved = isEdit
        ? await settingsApi.slaPolicies.update(policy.id, request)
        : await settingsApi.slaPolicies.create(request);
      onSaved(saved);
      requestClose();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "No se pudo guardar la política de SLA");
    }
  }

  return (
    <>
      <Modal
        touchFields
        maxWidth="max-w-xl"
        eyebrow={isEdit ? `Política #${policy.id} · ${policy.type}` : "Configuración de nivel de servicio"}
        title={isEdit ? `Editar ${policy.name}` : "Nueva política de SLA"}
        description={
          isEdit
            ? "Actualiza los tiempos comprometidos, jornada aplicable o alcance de la política."
            : "Define los plazos objetivos de atención y cumplimiento para tickets o tareas."
        }
        onClose={onClose}
        isExiting={isExiting}
        onRequestClose={requestClose}
        footer={
          <SlaModalFooter
            isEdit={isEdit}
            missingItems={slaFormMissing}
            isSubmitting={isSubmitting}
            onCancel={requestClose}
          />
        }
      >
        <form
          id="sla-form"
          onSubmit={handleSubmit(onSubmit)}
          onKeyDown={handleKeyDown}
          noValidate
          className="flex flex-col gap-3 text-left"
        >
          {formError && <Alert variant="error">{formError}</Alert>}

          <SlaScopeSection
            control={control}
            register={register}
            errors={errors}
            stateOf={stateOf}
            nameError={nameError}
            selectedType={selectedType}
          />

          <SlaCommitmentSection
            control={control}
            setValue={setValue}
            errors={errors}
            resolutionUnit={resolutionUnit}
            plazoInputAnchorRef={plazoInputAnchorRef}
            simulationOpen={simulationOpen}
            simulationDisabled={computedResolutionMinutes <= 0}
            onToggleSimulation={() => setSimulationOpen((open) => !open)}
          />

          <SlaWorkdaySection
            control={control}
            register={register}
            errors={errors}
            stateOf={stateOf}
            businessHoursOnly={businessHoursOnly}
          />

          <SlaBehaviorSection
            register={register}
            selectedType={selectedType}
            selectedPriority={selectedPriority}
            isEdit={isEdit}
          />
        </form>
      </Modal>

      {simulationOpen && simulation ? (
        <SlaSimulationModal anchorRef={plazoInputAnchorRef} onClose={() => setSimulationOpen(false)}>
          <SlaLiveSimulationPanel
            policyType={selectedType}
            now={simulation.now}
            resolution={simulation.resolution}
            plazoLabel={plazoSummary}
            onClose={() => setSimulationOpen(false)}
          />
        </SlaSimulationModal>
      ) : null}
    </>
  );
}
