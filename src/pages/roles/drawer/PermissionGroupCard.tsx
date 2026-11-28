import { Check, Lock } from "lucide-react";
import type { Permission, PermissionGroup, PermissionKey } from "../../../types/permissions";
import { useIsMobile } from "../../../hooks/useIsMobile";
import { ModuleHeaderIcon } from "./moduleIcons";
import type { PermissionMap } from "./permissionModel";

interface PermissionGroupCardProps {
  group: PermissionGroup;
  grants: PermissionKey[];
  isSystem: boolean;
  permissionMap: PermissionMap;
  onToggle: (key: PermissionKey) => void;
  onGrantModule: (group: PermissionGroup) => void;
  onRevokeModule: (group: PermissionGroup) => void;
}

interface PermissionRowProps {
  p: Permission;
  isSystem: boolean;
  isGranted: boolean;
  requiredLabel: string | null;
  onToggle: (key: PermissionKey) => void;
}

function PermissionRow({ p, isSystem, isGranted, requiredLabel, onToggle }: PermissionRowProps) {
  const phone = useIsMobile(639);
  const labelId = `perm-${p.key}-label`;
  const hintId = `perm-${p.key}-hint`;

  /* Fila completa como checkbox: el texto es parte del clic y el lector anuncia nombre, estado y descripción. */
  return (
    <div
      role="checkbox"
      aria-checked={isGranted}
      aria-disabled={isSystem || undefined}
      aria-labelledby={labelId}
      aria-describedby={p.hint ? hintId : undefined}
      tabIndex={isSystem ? undefined : 0}
      onClick={() => onToggle(p.key)}
      onKeyDown={(event) => {
        if (event.key === " " || event.key === "Enter") {
          event.preventDefault();
          onToggle(p.key);
        }
      }}
      className={`group flex items-start gap-3 ${phone ? "px-3" : "px-4"} py-3 outline-none transition-colors focus-visible:bg-fill focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-red/25 ${
        isSystem
          ? "cursor-default"
          : "cursor-pointer hover:bg-fill"
      } ${isGranted ? "bg-fill/40" : ""}`}
    >
      {/* Control interactivo (Checkbox / Check indicator) */}
      <div className="pt-0.5" aria-hidden>
        {isSystem ? (
          <div className="flex h-5 w-5 items-center justify-center rounded-md border border-line bg-zinc-100 text-faint">
            <Lock className="h-3 w-3" />
          </div>
        ) : (
          <div
            className={`flex h-5 w-5 items-center justify-center rounded-md border transition-all duration-150 ${
              isGranted
                ? "border-ink bg-ink text-white shadow-2xs"
                : "border-zinc-300 bg-white group-hover:border-zinc-400"
            }`}
          >
            {isGranted && <Check className="h-3.5 w-3.5 stroke-[3]" />}
          </div>
        )}
      </div>

      {/* Contenido descriptivo del permiso */}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span
            id={labelId}
            className={`font-heading text-[13px] font-semibold tracking-tight ${
              isGranted ? "text-ink" : "text-subtle"
            }`}
          >
            {p.label}
          </span>

          {p.reserved && (
            <span className="rounded-full bg-amber-100 px-1.5 py-0.2 text-[9.5px] font-bold text-amber-800">
              Función reservada
            </span>
          )}
        </div>

        <p id={hintId} className="mt-1 text-[12px] leading-relaxed text-faint">
          {p.hint}
        </p>

        {requiredLabel && (
          <p className="mt-1 flex items-center gap-1 text-[11px] text-faint">
            <span>Requiere:</span>
            <span className="font-medium text-subtle underline decoration-zinc-300">
              {requiredLabel}
            </span>
          </p>
        )}
      </div>
    </div>
  );
}

export function PermissionGroupCard({
  group,
  grants,
  isSystem,
  permissionMap,
  onToggle,
  onGrantModule,
  onRevokeModule,
}: PermissionGroupCardProps) {
  const phone = useIsMobile(639);
  const groupGrantedCount = isSystem
    ? group.permissions.length
    : group.permissions.filter((p) => grants.includes(p.key)).length;
  const isAllGranted =
    group.permissions.length > 0 && groupGrantedCount === group.permissions.length;

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-white shadow-2xs">
      {/* Cabecera del Módulo */}
      <div
        className={`flex items-center justify-between border-b border-line bg-fill ${
          phone ? "flex-wrap gap-x-2 gap-y-1.5 px-3 py-2" : "px-4 py-2.5"
        }`}
      >
        <div className={`flex items-center gap-2 ${phone ? "min-w-0 flex-wrap" : ""}`}>
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-white border border-line shadow-2xs">
            <ModuleHeaderIcon module={group.module} />
          </div>
          <h3 className="font-heading text-[13px] font-bold text-ink tracking-tight">
            {group.module}
          </h3>
          <span
            className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold tabular-nums ${
              isAllGranted
                ? "bg-emerald-100 text-emerald-800"
                : groupGrantedCount > 0
                ? "bg-zinc-200/70 text-zinc-700"
                : "bg-zinc-100 text-faint"
            }`}
          >
            {groupGrantedCount} de {group.permissions.length} concedidos
          </span>
        </div>

        {!isSystem && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => (isAllGranted ? onRevokeModule(group) : onGrantModule(group))}
              className={`inline-flex items-center gap-1 rounded-edge font-semibold text-subtle outline-none ${
                phone ? "h-9 px-2.5 text-[12px]" : "px-2 py-1 text-[11px]"
              } transition-colors hover:bg-white hover:text-ink focus-visible:ring-2 focus-visible:ring-brand-red/25 cursor-pointer`}
            >
              {isAllGranted ? (
                <span>Revocar módulo</span>
              ) : (
                <span>Conceder módulo</span>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Lista de Permisos del Módulo */}
      <div className="divide-y divide-line-soft">
        {group.permissions.map((p) => (
          <PermissionRow
            key={p.key}
            p={p}
            isSystem={isSystem}
            isGranted={isSystem || grants.includes(p.key)}
            requiredLabel={
              p.requires ? permissionMap.get(p.requires)?.permission.label ?? p.requires : null
            }
            onToggle={onToggle}
          />
        ))}
      </div>
    </div>
  );
}
