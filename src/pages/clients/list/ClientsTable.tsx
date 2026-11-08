import { Ban, CheckCircle2, Pencil, Ticket, Trash2, UserCog, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { Avatar } from "../../../components/ui/Avatar";
import { Badge } from "../../../components/ui/Badge";
import { DataTable, HeadRow, Row, Td, Th, type SortDir } from "../../../components/ui/DataTable";
import { RowAction } from "../../../components/ui/RowAction";
import { SelectBox } from "../../../components/ui/SelectBox";
import { StatusDot } from "../../../components/ui/StatusDot";
import type { Client } from "../../../types/clients";
import { contactsCellKind, type ClientSortKey } from "./clientListModel";

interface ClientsTableProps {
  rows: Client[];
  canWrite: boolean;
  sortOf: (key: ClientSortKey) => { dir: SortDir | null; onToggle: () => void };
  pageState: boolean | "mixed";
  onTogglePage: () => void;
  selectedIds: readonly number[];
  onToggleSelect: (id: number) => void;
  busyId: number | null;
  salesRepLabel: (id: number | null) => string | null;
  onOpen: (id: number) => void;
  onReassign: (client: Client) => void;
  onEdit: (client: Client) => void;
  onToggleActive: (client: Client) => void;
  onDelete: (client: Client) => void;
}

/** Tabla del directorio; con permiso de escritura, casillas de selección y acciones por fila. */
export function ClientsTable({
  rows,
  canWrite,
  sortOf,
  pageState,
  onTogglePage,
  selectedIds,
  onToggleSelect,
  busyId,
  salesRepLabel,
  onOpen,
  onReassign,
  onEdit,
  onToggleActive,
  onDelete,
}: ClientsTableProps) {
  return (
    <div className="plf-results-in">
      <DataTable>
        <thead>
          <HeadRow>
            {canWrite && (
              <Th className="w-10 px-2 text-center">
                <div className="flex items-center justify-center">
                  <SelectBox
                    checked={pageState}
                    label={
                      pageState === true
                        ? "Quitar la selección de esta página"
                        : "Seleccionar todos los clientes de esta página"
                    }
                    onToggle={onTogglePage}
                  />
                </div>
              </Th>
            )}
            <Th sort={sortOf("nombre")}>Cliente</Th>
            <Th sort={sortOf("codigo")}>Código</Th>
            <Th sort={sortOf("tipo")}>Tipo</Th>
            <Th>Vendedor</Th>
            <Th sort={sortOf("tickets")}>Tickets</Th>
            <Th sort={sortOf("contactos")}>Contactos</Th>
            <Th sort={sortOf("estado")}>Estado</Th>
            {canWrite && <Th className="w-24 text-right">Acciones</Th>}
          </HeadRow>
        </thead>

        <tbody>
          {rows.map((client) => {
            const checked = selectedIds.includes(client.id);
            const busy = busyId === client.id;
            const repName = salesRepLabel(client.salesRepStaffId);
            const contactsKind = contactsCellKind(client);
            return (
              // La fila entera abre la ficha; los controles internos no propagan el clic.
              <Row
                key={client.id}
                busy={busy}
                data-checked={checked}
                onClick={() => onOpen(client.id)}
                className="cursor-pointer"
              >
                {canWrite && (
                  <Td className="w-10 px-2 text-center" onClick={(event) => event.stopPropagation()}>
                    <div className="flex items-center justify-center">
                      <SelectBox checked={checked} label={`Seleccionar ${client.name}`} onToggle={() => onToggleSelect(client.id)} />
                    </div>
                  </Td>
                )}
                <Td>
                  <Link
                    to={`/clientes/${client.id}`}
                    className="flex items-center gap-2.5 rounded-edge underline-offset-4 outline-none
                      focus-visible:ring-3 focus-visible:ring-brand-red/20"
                  >
                    <Avatar name={client.name} seed={client.id} />
                    <span className="whitespace-nowrap text-[13px] font-medium text-ink hover:underline">{client.name}</span>
                  </Link>
                </Td>
                <Td>
                  <span className="text-[12.5px] tabular-nums text-brand-gray">{client.code}</span>
                </Td>
                <Td>
                  <Badge tone="neutral">{client.type}</Badge>
                </Td>
                <Td className="whitespace-nowrap text-[12.5px] text-brand-gray">
                  <span className="block max-w-[170px] truncate" title={repName ?? undefined}>
                    {repName ?? <span className="text-warn">Sin vendedor</span>}
                  </span>
                </Td>
                <Td>
                  {client.ticketCount > 0 ? (
                    <span className="inline-flex items-center gap-1.5 text-[12.5px] tabular-nums text-brand-gray">
                      <Ticket aria-hidden className="h-3.5 w-3.5 text-faint" />
                      {client.ticketCount}
                    </span>
                  ) : (
                    <span className="text-[12.5px] text-faint">0</span>
                  )}
                </Td>
                <Td>
                  {contactsKind === "count" ? (
                    <span className="inline-flex items-center gap-1.5 text-[12.5px] tabular-nums text-brand-gray">
                      <Users aria-hidden className="h-3.5 w-3.5 text-faint" />
                      {client.contactCount}
                    </span>
                  ) : contactsKind === "inFile" ? (
                    <span className="text-[12.5px] text-brand-gray" title="Teléfono, correo o persona en la ficha del cliente">
                      En ficha
                    </span>
                  ) : (
                    <span className="text-[12.5px] text-faint">Ninguno</span>
                  )}
                </Td>
                <Td>
                  <StatusDot active={client.isActive} />
                </Td>
                {canWrite && (
                  // `pl-0`: sin el relleno izquierdo la tabla no desborda el panel.
                  <Td className="pl-0" onClick={(event) => event.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1">
                      <RowAction
                        label={`Reasignar vendedor de ${client.name}`}
                        icon={UserCog}
                        onClick={() => onReassign(client)}
                        disabled={busy}
                      />
                      <RowAction label={`Editar ${client.name}`} icon={Pencil} onClick={() => onEdit(client)} disabled={busy} />
                      <RowAction
                        label={client.isActive ? `Desactivar ${client.name}` : `Reactivar ${client.name}`}
                        icon={client.isActive ? Ban : CheckCircle2}
                        onClick={() => onToggleActive(client)}
                        disabled={busy}
                        danger={client.isActive}
                      />
                      <RowAction
                        label={`Eliminar ${client.name}`}
                        icon={Trash2}
                        onClick={() => onDelete(client)}
                        disabled={busy}
                        danger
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
