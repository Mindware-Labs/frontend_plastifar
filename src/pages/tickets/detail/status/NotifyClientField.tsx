import { CheckboxField } from "../../../../components/ui/Field";
import { NotifyClientCheckboxDescription } from "./ticketNotifyClient";

interface NotifyClientFieldProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  recipientEmail: string | null;
  ticketSubject: string | undefined;
}

/** Casilla «Notificar al cliente»; deshabilitada si el ticket no tiene correo de contacto. */
export function NotifyClientField({ checked, onChange, recipientEmail, ticketSubject }: NotifyClientFieldProps) {
  return (
    <CheckboxField
      label="Notificar al cliente por correo"
      description={<NotifyClientCheckboxDescription recipientEmail={recipientEmail} ticketSubject={ticketSubject} />}
      checked={checked}
      disabled={!recipientEmail}
      onChange={(event) => onChange(event.target.checked)}
    />
  );
}
