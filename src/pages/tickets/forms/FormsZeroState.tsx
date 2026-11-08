import type { ComponentProps } from "react";
import { EnterpriseFormDraftLandingView } from "../../../components/app/EnterpriseFormDraftLandingView";
import type { EnterpriseFormPickerKey } from "../../../lib/enterpriseFormDrafts";
import { OfficialFormsGrid } from "./OfficialFormsGrid";

interface FormsZeroStateProps {
  showLanding: boolean;
  showGrid: boolean;
  landingExiting: boolean;
  hostKindLabel: string;
  scopeCode: string;
  drafts: ComponentProps<typeof EnterpriseFormDraftLandingView>["drafts"];
  onResumeDraft: (pickerKey: EnterpriseFormPickerKey) => void;
  onDiscardDraft: (pickerKey: EnterpriseFormPickerKey) => void;
  onBrowseForms: () => void;
  grid: ComponentProps<typeof OfficialFormsGrid>;
}

/** Ticket sin formularios: portada de borradores pendientes y, detrás, la grilla de formatos oficiales. */
export function FormsZeroState(props: FormsZeroStateProps) {
  return (
    <div className="w-full min-w-0">
      {props.showLanding ? (
        <div
          key="enterprise-draft-landing"
          className={props.landingExiting ? "animate-plf-check-out" : "animate-plf-check-in"}
          style={props.landingExiting ? { pointerEvents: "none" } : undefined}
          aria-hidden={props.landingExiting}
        >
          <EnterpriseFormDraftLandingView
            hostKindLabel={props.hostKindLabel}
            ticketNumber={props.scopeCode}
            drafts={props.drafts}
            onResume={props.onResumeDraft}
            onDiscard={props.onDiscardDraft}
            onBrowseForms={props.onBrowseForms}
            browseDisabled={props.landingExiting}
          />
        </div>
      ) : null}

      {props.showGrid ? (
        <div key="enterprise-official-grid" className="animate-plf-apple-tab">
          <OfficialFormsGrid {...props.grid} />
        </div>
      ) : null}
    </div>
  );
}
