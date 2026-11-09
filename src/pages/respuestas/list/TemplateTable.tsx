import { Pencil, Trash2 } from "lucide-react";
import { DataTable, HeadRow, Row, Td, Th } from "../../../components/ui/DataTable";
import { RowAction } from "../../../components/ui/RowAction";
import { SelectBox } from "../../../components/ui/SelectBox";
import { templateToReadablePlain } from "../../../lib/cannedVariables";
import { formatDateTime } from "../../../lib/format";
import type { CannedResponseResponse, CategoriaResponseItem } from "../../../types/api";
import { getCategoryBadgeClasses } from "../cannedHelpers";
import type { ParsedTemplateRow } from "./templateListModel";

interface TemplateTableProps {
  rows: ParsedTemplateRow[];
  categories: CategoriaResponseItem[] | null;
  canMailSend: boolean;
  pageState: boolean | "mixed";
  selectedIds: number[];
  busyId: number | null;
  canManage: (item: CannedResponseResponse) => boolean;
  onToggleAll: () => void;
  onToggle: (id: number) => void;
  onPreview: (item: CannedResponseResponse) => void;
  onEdit: (item: CannedResponseResponse) => void;
  onDelete: (item: CannedResponseResponse) => void;
}

export function TemplateTable({
  rows,
  categories,
  canMailSend,
  pageState,
  selectedIds,
  busyId,
  canManage,
  onToggleAll,
  onToggle,
  onPreview,
  onEdit,
  onDelete,
}: TemplateTableProps) {
  return (
    <div className="plf-results-in">
      <DataTable fixed>
        <thead>
          <HeadRow>
            {canMailSend && (
              <Th className="w-10 px-2 text-center">
                <div className="flex items-center justify-center">
                  <SelectBox
                    checked={pageState}
                    label={
                      pageState === true
                        ? "Quitar la selección de esta página"
                        : "Seleccionar todas las plantillas de esta página"
                    }
                    onToggle={onToggleAll}
                  />
                </div>
              </Th>
            )}
            <Th className="w-[11%]">Categoría</Th>
            <Th className="w-[14%]">Título</Th>
            <Th className="w-[13%]">Asunto sugerido</Th>
            <Th>Vista previa</Th>
            <Th className="w-16 text-center">Usos</Th>
            <Th className="w-[10%]">Último uso</Th>
            <Th className="w-[10%]">Creada por</Th>
            <Th className="w-[11%]">Creado</Th>
            {canMailSend && <Th className="w-[4.5rem] text-right">Acciones</Th>}
          </HeadRow>
        </thead>
        <tbody>
          {rows.map((item) => {
            const { category, cleanTitle, cleanBody, suggestedSubject } = item.parsed;
            const matchedCat = categories?.find((c) => c.name.toLowerCase() === category.toLowerCase());
            const badge = getCategoryBadgeClasses(category, matchedCat?.color);
            const checked = selectedIds.includes(item.id);
            const manageable = canManage(item);

            return (
              <Row
                key={item.id}
                busy={busyId === item.id}
                className="cursor-pointer group hover:bg-zinc-50/70 transition-colors"
                onClick={() => onPreview(item)}
              >
                {/* Checkbox */}
                {canMailSend && (
                  <Td className="w-10 px-2 text-center" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-center">
                      <SelectBox
                        checked={checked}
                        label={`Seleccionar ${cleanTitle}`}
                        onToggle={() => onToggle(item.id)}
                      />
                    </div>
                  </Td>
                )}

                <Td className="overflow-hidden">
                  <span
                    className={`inline-flex max-w-full items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${badge.badge}`}
                  >
                    <span className={`size-1.5 shrink-0 rounded-full ${badge.dot}`} />
                    <span className="truncate">{category}</span>
                  </span>
                </Td>

                <Td className="overflow-hidden text-[13px] font-semibold text-ink">
                  <span className="block truncate" title={cleanTitle}>
                    {cleanTitle}
                  </span>
                </Td>

                <Td className="overflow-hidden text-[12px] text-subtle">
                  {suggestedSubject ? (
                    <span className="block truncate font-medium text-zinc-700" title={suggestedSubject}>
                      {suggestedSubject}
                    </span>
                  ) : (
                    <span className="text-zinc-400">—</span>
                  )}
                </Td>

                <Td
                  className="overflow-hidden truncate text-[12.5px] text-subtle"
                  title={templateToReadablePlain(cleanBody)}
                >
                  {templateToReadablePlain(cleanBody)}
                </Td>

                <Td className="text-center whitespace-nowrap">
                  <span className="font-heading text-[11.5px] font-bold tabular-nums text-zinc-700">
                    {item.usageCount}
                  </span>
                </Td>

                <Td className="overflow-hidden whitespace-nowrap text-[12px] text-subtle">
                  {item.lastUsedAt ? (
                    <span className="block truncate" title={formatDateTime(item.lastUsedAt)}>
                      {formatDateTime(item.lastUsedAt)}
                    </span>
                  ) : (
                    "—"
                  )}
                </Td>

                <Td className="overflow-hidden text-[12px] text-subtle">
                  <span className="block truncate" title={item.createdByName}>
                    {item.createdByName}
                  </span>
                </Td>

                <Td className="overflow-hidden whitespace-nowrap text-[12px] text-subtle">
                  <span className="block truncate" title={formatDateTime(item.createdAt)}>
                    {formatDateTime(item.createdAt)}
                  </span>
                </Td>

                {canMailSend && (
                  <Td onClick={(e) => e.stopPropagation()}>
                    {manageable ? (
                      <div className="flex items-center justify-end gap-1">
                        <RowAction
                          label={`Editar ${cleanTitle}`}
                          icon={Pencil}
                          onClick={() => onEdit(item)}
                          disabled={busyId === item.id}
                        />
                        <RowAction
                          label={`Eliminar ${cleanTitle}`}
                          icon={Trash2}
                          onClick={() => onDelete(item)}
                          disabled={busyId === item.id}
                          danger
                        />
                      </div>
                    ) : null}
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
