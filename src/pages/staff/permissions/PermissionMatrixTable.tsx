import { Ban, CheckCircle2, XCircle } from "lucide-react";
import { Badge } from "../../../components/ui/Badge";
import { DataTable, HeadRow, Row, Td, Th } from "../../../components/ui/DataTable";
import { overrideFor, type PermissionOverride, type UnifiedPermissionItem } from "./effectivePermissionsModel";
import { PermissionOverrideButton } from "./PermissionOverrideButton";

interface PermissionMatrixTableProps {
  items: UnifiedPermissionItem[];
  busyKey: string | null;
  onOverride: (permissionKey: string, action: PermissionOverride) => void;
}

/** Cada permiso con su estado, módulo, dónde aplica (o por qué no) y la excepción que se le puede hacer. */
export function PermissionMatrixTable({ items, busyKey, onOverride }: PermissionMatrixTableProps) {
  return (
    <DataTable bare>
      <thead>
        <HeadRow>
          <Th className="w-36">Estado</Th>
          <Th className="sm:w-[310px]">Permiso / Acción</Th>
          <Th className="w-32">Módulo</Th>
          <Th>Ámbito / Dónde aplica</Th>
          <Th className="w-48 text-right pr-4">Personalización</Th>
        </HeadRow>
      </thead>
      <tbody>
        {items.map((item) => {
          const action = overrideFor(item);
          return (
            <Row key={item.key}>
              <Td>
                {item.isAllowed ? (
                  <Badge tone="green" className="gap-1 font-semibold">
                    <CheckCircle2 className="size-3 text-emerald-600" />
                    <span>Permitido</span>
                  </Badge>
                ) : (
                  <Badge tone="neutral" className="gap-1 border-rose-200 bg-rose-50 text-rose-700 font-semibold">
                    <XCircle className="size-3 text-rose-500" />
                    <span>No permitido</span>
                  </Badge>
                )}
              </Td>

              <Td>
                <div className="flex flex-col gap-0.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[13px] font-medium leading-tight text-ink">{item.label}</span>
                    {item.isCustomGranted && (
                      <Badge
                        tone="amber"
                        className="text-[9.5px] h-4 px-1"
                        title="Permiso concedido individualmente como excepción para este usuario"
                      >
                        Personalizado (+Concedido)
                      </Badge>
                    )}
                    {item.isCustomRevoked && (
                      <Badge
                        tone="red"
                        className="text-[9.5px] h-4 px-1"
                        title="Permiso revocado individualmente como excepción para este usuario"
                      >
                        Personalizado (-Quitado)
                      </Badge>
                    )}
                  </div>
                  <span className="mt-0.5 text-[11.5px] leading-normal text-zinc-500">{item.hint}</span>
                </div>
              </Td>

              <Td>
                <Badge tone="slate">{item.module}</Badge>
              </Td>

              <Td className="text-[12.5px]">
                {item.isAllowed ? (
                  item.scope === "todos" ? (
                    <Badge tone="green">Todos los departamentos</Badge>
                  ) : item.departments.length > 0 ? (
                    <span className="font-medium text-zinc-700">{item.departments.join(", ")}</span>
                  ) : (
                    <span className="text-faint">—</span>
                  )
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-[12px] text-faint">
                    <Ban className="size-3 text-rose-400 shrink-0" />
                    <span>{item.denialReason}</span>
                  </span>
                )}
              </Td>

              <Td className="text-right pr-4">
                <div className="flex items-center justify-end gap-1.5">
                  <PermissionOverrideButton
                    action={action}
                    busy={busyKey === item.key}
                    onClick={() => onOverride(item.key, action)}
                  />
                </div>
              </Td>
            </Row>
          );
        })}
      </tbody>
    </DataTable>
  );
}
