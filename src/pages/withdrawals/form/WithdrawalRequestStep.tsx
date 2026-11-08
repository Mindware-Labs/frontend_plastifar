import { DateField, LookupField, SelectField } from "../../../components/ui/Field";
import { resolveTicketLabel, searchTickets } from "../../../lib/discrepancies";
import { today } from "../../../lib/quality";
import type { WithdrawalReason } from "../../../types/withdrawals";
import { WithdrawalReasonPicker } from "./WithdrawalReasonPicker";
import { WithdrawalTicketContextBar } from "./WithdrawalTicketContextBar";
import { CURRENCY_OPTIONS, ERROR_ORIGIN_OPTIONS } from "./withdrawalOptions";
import type { WithdrawalFormErrors } from "./withdrawalValidation";

interface WithdrawalRequestStepProps {
  className: string;
  errors: WithdrawalFormErrors;
  /** Con ticket fijo o elegido se muestra su barra; si no, el buscador. */
  hasTicketContext: boolean;
  /** Solo sin ticket fijo se puede cambiar el elegido. */
  canChangeTicket: boolean;
  onChangeTicket: () => void;
  codeLabel: string;
  ticketNumber: string;
  companyName: string;
  selectedTicketId: string;
  onSelectTicket: (ticketId: string) => void;
  reason: WithdrawalReason;
  onReasonChange: (reason: WithdrawalReason) => void;
  requestDate: string;
  onRequestDateChange: (date: string) => void;
  errorOrigin: string;
  onErrorOriginChange: (origin: string) => void;
  currency: string;
  onCurrencyChange: (currency: string) => void;
}

/** Paso 1: ticket y empresa, motivo, fecha, origen del error y moneda. */
export function WithdrawalRequestStep({
  className,
  errors,
  hasTicketContext,
  canChangeTicket,
  onChangeTicket,
  codeLabel,
  ticketNumber,
  companyName,
  selectedTicketId,
  onSelectTicket,
  reason,
  onReasonChange,
  requestDate,
  onRequestDateChange,
  errorOrigin,
  onErrorOriginChange,
  currency,
  onCurrencyChange,
}: WithdrawalRequestStepProps) {
  return (
    <div className={`space-y-4 ${className}`}>
      {hasTicketContext ? (
        <div className="flex flex-col gap-2">
          {canChangeTicket && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onChangeTicket}
                className="cursor-pointer text-[11px] font-medium text-zinc-500 underline-offset-2 transition-colors hover:text-brand-red hover:underline"
              >
                Elegir otro ticket
              </button>
            </div>
          )}
          <WithdrawalTicketContextBar codeLabel={codeLabel} ticketNumber={ticketNumber} companyName={companyName} />
        </div>
      ) : (
        <LookupField
          size="sm"
          label="Ticket origen"
          required
          value={selectedTicketId}
          onChange={onSelectTicket}
          placeholder="Buscar ticket por número o cliente…"
          searchPlaceholder="Código TIC- o nombre del cliente…"
          search={searchTickets}
          resolveSelectedLabel={resolveTicketLabel}
          error={errors.ticketId}
        />
      )}

      <WithdrawalReasonPicker value={reason} onChange={onReasonChange} error={errors.reason} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <DateField
          label="Fecha de solicitud (DÍA / MES / AÑO)"
          required
          value={requestDate}
          maxDate={today()}
          onChange={onRequestDateChange}
          error={errors.requestDate}
        />

        <SelectField
          size="sm"
          label="Origen del error"
          value={errorOrigin}
          onChange={onErrorOriginChange}
          options={ERROR_ORIGIN_OPTIONS}
          error={errors.errorOrigin}
        />

        <SelectField
          size="sm"
          label="Moneda"
          required
          value={currency}
          onChange={onCurrencyChange}
          options={CURRENCY_OPTIONS}
          error={errors.currency}
        />
      </div>
    </div>
  );
}
