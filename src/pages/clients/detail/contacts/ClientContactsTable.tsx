import { Ban, CheckCircle2, Pencil, Star } from "lucide-react";
import { Button } from "../../../../components/ui/Button";
import { DataTable, HeadRow, Row, Td, Th } from "../../../../components/ui/DataTable";
import { RowAction } from "../../../../components/ui/RowAction";
import { StatusDot } from "../../../../components/ui/StatusDot";
import { formatPhoneNumber } from "../../../../lib/format";
import type { Contact } from "../../../../types/clients";
import { contactFullName, contactToggleLabel, isContactToggleLocked } from "../clientDetailModel";

interface ClientContactsTableProps {
  rows: Contact[];
  canWrite: boolean;
  busyContactId: number | null;
  onMakePrimary: (contact: Contact) => void;
  onEdit: (contact: Contact) => void;
  onToggle: (contact: Contact) => void;
}

/** Tabla de contactos con principal, estado y, si se puede editar, sus acciones. */
export function ClientContactsTable({ rows, canWrite, busyContactId, onMakePrimary, onEdit, onToggle }: ClientContactsTableProps) {
  return (
    <div className="plf-results-in">
      <DataTable>
        <thead>
          <HeadRow>
            <Th>Nombre</Th>
            <Th>Correo</Th>
            <Th>Teléfono</Th>
            <Th>Cargo</Th>
            <Th>Principal</Th>
            <Th>Estado</Th>
            {canWrite && <Th className="w-24 text-right">Acciones</Th>}
          </HeadRow>
        </thead>

        <tbody>
          {rows.map((contact) => {
            const busy = busyContactId === contact.id;
            return (
              <Row key={contact.id} busy={busy}>
                <Td className="text-[13px] font-medium text-ink">
                  {contact.firstName} {contact.lastName}
                </Td>
                <Td className="text-[12.5px] text-brand-gray">{contact.email ?? "—"}</Td>
                <Td className="text-[12.5px] text-brand-gray">{contact.phone ? formatPhoneNumber(contact.phone) : "—"}</Td>
                <Td className="text-[12.5px] text-brand-gray">{contact.position ?? "—"}</Td>
                <Td>
                  {contact.isPrimary ? (
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[12.5px] font-medium text-ink">
                      <Star aria-hidden className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                      Principal
                    </span>
                  ) : canWrite && contact.isActive ? (
                    <Button size="sm" variant="ghost" className="-mx-3.5" onClick={() => onMakePrimary(contact)} disabled={busy}>
                      Hacer principal
                    </Button>
                  ) : (
                    <span className="text-[12.5px] text-faint">—</span>
                  )}
                </Td>
                <Td>
                  <StatusDot active={contact.isActive} />
                </Td>
                {canWrite && (
                  <Td>
                    <div className="flex items-center justify-end gap-1">
                      <RowAction
                        label={`Editar a ${contactFullName(contact)}`}
                        icon={Pencil}
                        onClick={() => onEdit(contact)}
                        disabled={busy}
                      />
                      <RowAction
                        label={contactToggleLabel(contact)}
                        icon={contact.isActive ? Ban : CheckCircle2}
                        onClick={() => onToggle(contact)}
                        disabled={isContactToggleLocked(contact) || busy}
                        danger={contact.isActive && !contact.isPrimary}
                      />
                    </div>
                  </Td>
                )}
              </Row>
            );
          })}
        </tbody>
      </DataTable>
    </div>
  );
}
