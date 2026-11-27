import { useEffect, useState, type FormEvent, type KeyboardEvent } from "react";
import { clientsApi } from "../../../../api/clients";
import { ticketsApi } from "../../../../api/tickets";
import { Alert } from "../../../../components/ui/Alert";
import { Button } from "../../../../components/ui/Button";
import { ConfirmDialog } from "../../../../components/ui/ConfirmDialog";
import { LookupField, SelectField } from "../../../../components/ui/Field";
import { FormErrorNotice } from "../../../../components/ui/FormErrorNotice";
import { Modal } from "../../../../components/ui/Modal";
import { ShortcutHint } from "../../../../components/ui/ShortcutHint";
import { useReceipts } from "../../../../context/useReceipts";
import { useSettle } from "../../../../hooks/useSettle";
import { resolveClientLabel, searchClients } from "../../../../lib/lookups";
import type { TicketClientImpact, TicketContactOption, TicketDetailResponse } from "../../../../types/api";
import { contactOptionLabel, contactToSelect, toContactOption } from "../../create/createTicketModel";

interface TicketClientModalProps {
  ticket: TicketDetailResponse;
  onClose: () => void;
  refreshTicket: () => Promise<void>;
}

/** «3 retiros, 1 HCA»: lo que se moverá al cliente nuevo, en el orden de la ficha. */
function describeClientImpact(impact: TicketClientImpact): string[] {
  const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
  const parts: string[] = [];
  if (impact.claims > 0) parts.push(plural(impact.claims, "reclamación", "reclamaciones"));
  if (impact.withdrawals > 0) parts.push(plural(impact.withdrawals, "retiro", "retiros"));
  if (impact.discrepancyLines > 0) parts.push(plural(impact.discrepancyLines, "línea de discrepancia", "líneas de discrepancia"));
  if (impact.correctiveActionSheets > 0) parts.push(plural(impact.correctiveActionSheets, "HCA", "HCA"));
  if (impact.creditRequests > 0) parts.push(plural(impact.creditRequests, "nota de crédito", "notas de crédito"));
  if (impact.tasks > 0) parts.push(plural(impact.tasks, "tarea", "tareas"));
  return parts;
}

/**
 * Cambia el cliente y el contacto del ticket. El servidor lleva el cambio a todo lo que apuntaba al
 * cliente anterior (formularios, notas de crédito, tareas); aquí se dice qué antes de guardar.
 */
export function TicketClientModal({ ticket, onClose, refreshTicket }: TicketClientModalProps) {
  const receipts = useReceipts();
  const [settle, triggerSettle] = useSettle();
  const [clientId, setClientId] = useState(ticket.clientId ? String(ticket.clientId) : "");
  const [contactId, setContactId] = useState(ticket.contactId ? String(ticket.contactId) : "");
  // Contactos del cliente para el que se pidieron: si no coincide con el elegido, aún están cargando.
  const [loaded, setLoaded] = useState<{ clientId: string; contacts: TicketContactOption[] } | null>(null);
  const [impact, setImpact] = useState<TicketClientImpact | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    ticketsApi
      .clientImpact(ticket.id)
      .then((result) => {
        if (!cancelled) setImpact(result);
      })
      .catch(() => {
        // Sin el resumen se puede guardar igual: el servidor aplica las mismas reglas.
        if (!cancelled) setImpact(null);
      });
    return () => {
      cancelled = true;
    };
  }, [ticket.id]);

  const originalClientId = ticket.clientId ? String(ticket.clientId) : "";

  // Contactos activos del cliente elegido. Solo al cambiar de cliente se propone su contacto principal:
  // abrir el diálogo no debe dejar un cambio que la persona no hizo.
  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;
    clientsApi
      .get(Number(clientId))
      .then(({ contacts: list }) => {
        if (cancelled) return;
        const options = list.filter((contact) => contact.isActive).map(toContactOption);
        setLoaded({ clientId, contacts: options });
        if (clientId !== originalClientId) setContactId((current) => contactToSelect(options, current) ?? current);
      })
      .catch(() => {
        if (!cancelled) setLoaded({ clientId, contacts: [] });
      });
    return () => {
      cancelled = true;
    };
  }, [clientId, originalClientId]);

  const loadingContacts = clientId !== "" && loaded?.clientId !== clientId;
  const contacts = clientId && loaded?.clientId === clientId ? loaded.contacts : [];

  const sameClient = clientId === originalClientId;
  const unchanged = sameClient && contactId === (ticket.contactId ? String(ticket.contactId) : "");
  const clearing = !clientId && ticket.clientId != null;
  const blockedClear = clearing && impact?.requiresClient === true;
  const moving = !sameClient && clientId !== "" && impact ? describeClientImpact(impact) : [];

  // Cambiar o quitar un cliente que el ticket ya tenía arrastra todo lo relacionado: se confirma antes.
  const needsConfirm = !sameClient && ticket.clientId != null;
  const [confirming, setConfirming] = useState(false);

  /** Guarda y cierra; si falla, lanza para que quien llama muestre el error. */
  const save = async () => {
    await ticketsApi.changeClient(ticket.id, {
      clientId: clientId ? Number(clientId) : null,
      contactId: clientId && contactId ? Number(contactId) : null,
    });
    onClose();
    await refreshTicket();
    receipts.done({
      action: "cambiar-cliente-ticket",
      title: sameClient ? "Contacto actualizado" : clientId ? "Cliente cambiado" : "Cliente quitado",
      detail: ticket.number,
    });
  };

  const submit = async () => {
    if (saving || unchanged || blockedClear) return;
    if (needsConfirm) {
      setConfirming(true);
      return;
    }
    try {
      setSaving(true);
      setError(null);
      await save();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cambiar el cliente.");
      triggerSettle();
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void submit();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      void submit();
    }
  };

  return (
    <Modal
      settle={settle}
      eyebrow={ticket.number}
      title="Cambiar cliente y contacto"
      maxWidth="max-w-lg"
      onClose={() => {
        if (!saving) onClose();
      }}
      footer={
        <div className="flex w-full items-center justify-between gap-3">
          <ShortcutHint action="para guardar" />
          <div className="ml-auto flex items-center gap-2">
            <Button type="button" variant="secondary" size="sm" disabled={saving} onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" form="ticket-client-form" size="sm" disabled={saving || unchanged || blockedClear}>
              {saving ? "Guardando…" : "Guardar cambios"}
            </Button>
          </div>
        </div>
      }
    >
      <form id="ticket-client-form" onSubmit={handleSubmit} onKeyDown={handleKeyDown} className="flex flex-col gap-3.5 text-left">
        {error && <FormErrorNotice message={error} />}

        <LookupField
          id="ticket-client-change"
          label="Cliente"
          size="sm"
          value={clientId}
          onChange={(value) => {
            setClientId(value);
            setContactId("");
            if (error) setError(null);
          }}
          search={searchClients}
          resolveSelectedLabel={resolveClientLabel}
          placeholder="Sin cliente"
          searchPlaceholder="Buscar cliente…"
          clearLabel="Sin cliente"
        />

        <SelectField
          id="ticket-contact-change"
          label="Contacto"
          size="sm"
          value={contactId}
          onChange={(value) => {
            setContactId(value);
            if (error) setError(null);
          }}
          disabled={!clientId || loadingContacts || contacts.length === 0}
          placeholder={
            !clientId ? "Elige primero el cliente" : loadingContacts ? "Cargando contactos…" : contacts.length === 0 ? "El cliente no tiene contactos" : "Sin contacto específico"
          }
          options={[
            { value: "", label: "Sin contacto específico" },
            ...contacts.map((contact) => ({ value: String(contact.id), label: contactOptionLabel(contact) })),
          ]}
        />

        {blockedClear && (
          <Alert variant="error">
            Este ticket tiene formularios registrados que necesitan un cliente. Cámbialo por otro en lugar de quitarlo.
          </Alert>
        )}

        {moving.length > 0 && (
          <Alert variant="info">
            También pasarán al cliente nuevo: {moving.join(", ")}. Las respuestas y avisos al cliente irán al contacto que elijas.
          </Alert>
        )}
      </form>

      {/* Abre en su propio portal, encima de este diálogo. */}
      {confirming && (
        <ConfirmDialog
          tone="warn"
          eyebrow={ticket.number}
          title={clientId ? "¿Cambiar el cliente del ticket?" : "¿Quitar el cliente del ticket?"}
          description={
            <span className="flex flex-col gap-2">
              {clientId ? (
                <span>
                  Todo lo relacionado con este ticket pasará al cliente nuevo, incluidos los formularios (reclamación, retiro,
                  discrepancia, HCA), las notas de crédito y las tareas.
                </span>
              ) : (
                <span>El ticket y sus tareas quedarán sin cliente ni contacto.</span>
              )}
              {moving.length > 0 && <span>En este ticket: {moving.join(", ")}.</span>}
              {clientId && <span>Las respuestas y avisos al cliente irán al contacto que elegiste.</span>}
            </span>
          }
          confirmLabel={clientId ? "Cambiar cliente" : "Quitar cliente"}
          onConfirm={save}
          onClose={() => setConfirming(false)}
        />
      )}
    </Modal>
  );
}
