import { Lock } from "lucide-react";
import { Button } from "../../../components/ui/Button";
import { useIsMobile } from "../../../hooks/useIsMobile";

interface RolePermissionsFooterProps {
  isSystem: boolean;
  hasChanges: boolean;
  changeCount: number;
  isSaving: boolean;
  onCloseRequest: () => void;
  onSave: () => void;
}

export function RolePermissionsFooter({
  isSystem,
  hasChanges,
  changeCount,
  isSaving,
  onCloseRequest,
  onSave,
}: RolePermissionsFooterProps) {
  const phone = useIsMobile(639);
  const buttonClass = phone ? "!h-11 flex-1" : undefined;

  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-3">
      <div className={`min-w-0 text-[12px] text-subtle ${phone ? "w-full" : ""}`}>
        {isSystem ? (
          <span className="inline-flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 shrink-0 text-faint" />
            Rol protegido del sistema (solo lectura)
          </span>
        ) : hasChanges ? (
          <span className="inline-flex items-center rounded-edge border border-amber-200/80 bg-amber-50 px-2 py-0.5 font-medium text-amber-800">
            {changeCount}{" "}
            {changeCount === 1 ? "cambio pendiente" : "cambios pendientes"}
          </span>
        ) : (
          <span className="text-faint">Sin cambios pendientes</span>
        )}
      </div>

      <div className={`flex items-center gap-2 ${phone ? "w-full" : "shrink-0"}`}>
        <Button type="button" variant="secondary" size="sm" onClick={onCloseRequest} className={buttonClass}>
          {hasChanges ? "Cancelar" : "Cerrar"}
        </Button>
        {!isSystem && (
          <Button
            type="button"
            size="sm"
            onClick={onSave}
            isLoading={isSaving}
            disabled={!hasChanges}
            className={buttonClass}
          >
            Guardar permisos
          </Button>
        )}
      </div>
    </div>
  );
}
