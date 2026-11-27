import { Pencil, Trash2 } from "lucide-react";
import { DataTable, HeadRow, Row, Td, Th } from "../../../components/ui/DataTable";
import { RowAction } from "../../../components/ui/RowAction";
import { formatActivityDate } from "../../../lib/format";
import type { TaskTemplate } from "../../../types/tasks";
import { PriorityCell } from "../../tickets/ticketCells";
import { TEMPLATE_INHERITED, TEMPLATE_NO_SLA, TemplateStatusBadge } from "./templateCells";

interface TaskTemplateTableProps {
  rows: TaskTemplate[];
  canManage: boolean;
  onOpen: (template: TaskTemplate) => void;
  onEdit: (template: TaskTemplate) => void;
  onDelete: (template: TaskTemplate) => void;
}

/** Tabla de plantillas, una línea por fila; la fila abre el panel con los detalles. */
export function TaskTemplateTable({ rows, canManage, onOpen, onEdit, onDelete }: TaskTemplateTableProps) {
  return (
    <div className="plf-results-in">
      <DataTable fixed tableClassName="min-w-[960px]">
        <colgroup>
          <col className="w-[28%]" />
          <col className="w-[22%]" />
          <col className="w-[10%]" />
          <col className="w-[17%]" />
          <col className="w-[11%]" />
          <col className="w-[12%]" />
          {canManage && <col className="w-24" />}
        </colgroup>
        <thead>
          <HeadRow>
            <Th>Plantilla</Th>
            <Th>Política SLA</Th>
            <Th>Prioridad</Th>
            <Th>Departamento</Th>
            <Th>Estado</Th>
            <Th>Actualizada</Th>
            {canManage && <Th className="text-right">Acciones</Th>}
          </HeadRow>
        </thead>
        <tbody>
          {rows.map((template) => {
            const updated = formatActivityDate(template.updatedAt);
            return (
              <Row key={template.id} onClick={() => onOpen(template)} className="h-12 cursor-pointer">
                <Td>
                  <button
                    type="button"
                    title={template.title}
                    onClick={(event) => {
                      event.stopPropagation();
                      onOpen(template);
                    }}
                    className="block max-w-full cursor-pointer truncate rounded-edge text-left text-[13px] font-medium text-ink outline-none hover:underline focus-visible:ring-3 focus-visible:ring-brand-red/20"
                  >
                    {template.title}
                  </button>
                </Td>
                <Td className={`truncate ${template.slaPolicyName ? "text-zinc-700" : "text-faint"}`} title={template.slaPolicyName ?? undefined}>
                  {template.slaPolicyName ?? TEMPLATE_NO_SLA}
                </Td>
                <Td className="truncate">
                  {template.priority ? <PriorityCell priority={template.priority} /> : <span className="text-faint">—</span>}
                </Td>
                <Td className="truncate text-zinc-700" title={template.departmentName ?? TEMPLATE_INHERITED}>
                  {template.departmentName ?? TEMPLATE_INHERITED}
                </Td>
                <Td className="whitespace-nowrap">
                  <TemplateStatusBadge active={template.isActive} />
                </Td>
                <Td className="truncate tabular-nums text-zinc-600" title={updated.full}>
                  {updated.compact}
                </Td>
                {canManage && (
                  <Td onClick={(event) => event.stopPropagation()}>
                    <span className="flex justify-end gap-1">
                      <RowAction icon={Pencil} label={`Editar ${template.title}`} onClick={() => onEdit(template)} />
                      <RowAction icon={Trash2} label={`Eliminar ${template.title}`} onClick={() => onDelete(template)} />
                    </span>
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
