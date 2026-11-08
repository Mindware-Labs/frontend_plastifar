import type { TicketDetailResponse } from "../../../types/api";
import type { ProductLine } from "../../../types/settings";
import { ClaimFormModal } from "../../claims/ClaimFormModal";
import { DiscrepancyFormModal } from "../../discrepancies/DiscrepancyFormModal";
import { HcaFormModal } from "../../quality/HcaFormModal";
import { WithdrawalFormModal } from "../../withdrawals/WithdrawalFormModal";
import type { FormScope } from "./formScope";
import type { EnterpriseFormType, FormEditorState } from "./formTypes";

interface InlineFormEditorProps {
  editor: FormEditorState;
  ticket: TicketDetailResponse;
  scope: FormScope;
  productLines: ProductLine[];
  onTicketStatusChanged?: () => void;
  onClose: () => void;
  onSaved: (type: EnterpriseFormType) => void;
}

/** Formulario empresarial en modo página, en lugar de la pestaña, para alta o edición. */
export function InlineFormEditor({
  editor,
  ticket,
  scope,
  productLines,
  onTicketStatusChanged,
  onClose,
  onSaved,
}: InlineFormEditorProps) {
  const host = { formHostKind: scope.kind, ...scope.hostTaskProps, ticketStatus: ticket.status, onTicketStatusChanged };
  const saved = () => onSaved(editor.type);

  switch (editor.type) {
    case "reclamacion":
      return (
        <ClaimFormModal
          inline
          ticketId={ticket.id}
          ticketNumber={scope.code}
          ticketTopicId={ticket.topicId}
          clientName={ticket.clientName ?? "Cliente"}
          contactName={ticket.contactName ?? ticket.clientContactPersonName}
          contactPhone={ticket.contactPhone}
          clientPhone={ticket.clientPhone}
          clientContactPersonName={ticket.clientContactPersonName}
          ticketProducts={ticket.products}
          fixedTicketLabel={scope.referenceLabel}
          {...host}
          claim={editor.claim}
          initialData={editor.initialData}
          onClose={onClose}
          onSaved={saved}
        />
      );
    case "retiro":
      return (
        <WithdrawalFormModal
          inline
          withdrawal={editor.withdrawal}
          ticketId={ticket.id}
          ticketNumber={scope.code}
          ticketClientName={ticket.clientName ?? undefined}
          ticketProducts={ticket.products}
          initialLines={editor.initialLines}
          {...host}
          onClose={onClose}
          onSaved={saved}
        />
      );
    case "discrepancia":
      return (
        <DiscrepancyFormModal
          inline
          discrepancy={editor.discrepancy}
          ticketId={ticket.id}
          fixedTicketLabel={scope.referenceLabel}
          ticketClientName={ticket.clientName ?? undefined}
          ticketClientId={ticket.clientId ?? undefined}
          ticketProducts={ticket.products}
          {...host}
          initialData={editor.initialData}
          onClose={onClose}
          onSaved={saved}
        />
      );
    case "hca":
      return (
        <HcaFormModal
          inline
          sheet={editor.sheet}
          productLines={productLines}
          defaults={editor.defaults}
          fixedTicketLabel={scope.referenceLabel}
          ticketClientName={ticket.clientName ?? undefined}
          ticketProductLineId={ticket.productLineId}
          ticketProducts={ticket.products}
          {...host}
          onClose={onClose}
          onSaved={saved}
        />
      );
  }
}
