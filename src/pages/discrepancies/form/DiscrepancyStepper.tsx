import { WizardStepper } from "../../../components/app/WizardStepper";
import type { DiscrepancyStep } from "./useDiscrepancyDraft";

interface StepperProps {
  step: DiscrepancyStep;
  /** Los pasos 2 y 3 se habilitan al elegir ticket; el 3, además, con alguna línea. */
  hasTicket: boolean;
  hasLines: boolean;
  onSelect: (step: DiscrepancyStep) => void;
}

/** Encabezado del asistente: tres pasos navegables con el anterior marcado como hecho. */
export function DiscrepancyStepper({ step, hasTicket, hasLines, onSelect }: StepperProps) {
  return (
    <WizardStepper<DiscrepancyStep>
      steps={[
        { id: 1, label: "Origen y despacho", hint: "Ticket y fecha", enabled: true },
        { id: 2, label: "Líneas y detalle", hint: "Productos y nota", enabled: hasTicket },
        { id: 3, label: "Puntos de seguridad", hint: "9 puntos de control", enabled: hasTicket && hasLines },
      ]}
      current={step}
      onSelect={onSelect}
      className="max-w-lg gap-2.5"
      compactLabels
    />
  );
}
