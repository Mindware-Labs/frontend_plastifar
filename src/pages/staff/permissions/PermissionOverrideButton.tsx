import { RotateCcw, UserCheck, UserMinus, type LucideIcon } from "lucide-react";
import { Button } from "../../../components/ui/Button";
import { Spinner } from "../../../components/ui/Spinner";
import type { PermissionOverride } from "./effectivePermissionsModel";

const OVERRIDE_BUTTONS: Record<
  PermissionOverride,
  { label: string; title: string; icon: LucideIcon; className: string; spinnerClass: string }
> = {
  reset: {
    label: "Restablecer",
    title: "Restablecer al permiso definido por sus roles asignados",
    icon: RotateCcw,
    className: "text-[11.5px] h-7 px-2 max-sm:h-10 text-subtle hover:bg-zinc-100 hover:text-ink",
    spinnerClass: "size-3 text-faint",
  },
  revoke: {
    label: "Quitar permiso",
    title: "Quitar este permiso a nivel individual para este usuario",
    icon: UserMinus,
    className: "text-[11.5px] h-7 px-2 max-sm:h-10 text-rose-600 hover:bg-rose-50 hover:text-rose-700",
    spinnerClass: "size-3 text-rose-500",
  },
  grant: {
    label: "Permitir",
    title: "Conceder este permiso a nivel individual para este usuario",
    icon: UserCheck,
    className: "text-[11.5px] h-7 px-2 max-sm:h-10 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800",
    spinnerClass: "size-3 text-emerald-600",
  },
};

interface PermissionOverrideButtonProps {
  action: PermissionOverride;
  busy: boolean;
  onClick: () => void;
}

/** Botón de la excepción que corresponde al permiso; mientras se aplica muestra un indicador de carga. */
export function PermissionOverrideButton({ action, busy, onClick }: PermissionOverrideButtonProps) {
  const { label, title, icon: Icon, className, spinnerClass } = OVERRIDE_BUTTONS[action];
  return (
    <Button size="sm" variant="ghost" disabled={busy} onClick={onClick} className={className} title={title}>
      {busy ? <Spinner size="sm" className={spinnerClass} /> : <Icon className="size-3 mr-1" />}
      <span>{label}</span>
    </Button>
  );
}
