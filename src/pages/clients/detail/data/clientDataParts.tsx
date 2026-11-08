import { Boxes, Landmark, Store, Truck, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

const TYPE_ICONS: Record<string, LucideIcon> = {
  Distribuidor: Truck,
  Mayorista: Boxes,
  Detallista: Store,
  Institucional: Landmark,
};

/** Icono del tipo de cliente; los tipos sin icono propio usan el de tienda. */
export function ClientTypeIcon({ type, className }: { type: string; className: string }) {
  const Icon = TYPE_ICONS[type] ?? Store;
  return <Icon className={className} />;
}

/** Fila etiqueta–valor de las tarjetas de la ficha. */
export function ClientInfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between py-2 text-[12.5px]">
      <span className="text-subtle font-medium">{label}</span>
      {children}
    </div>
  );
}

/** Fila de un canal (teléfono, correo) con icono en la etiqueta. */
export function ClientChannelRow({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between py-2 text-[12.5px]">
      <div className="flex items-center gap-2 text-subtle font-medium">
        <Icon className="h-3.5 w-3.5 text-faint" />
        <span>{label}</span>
      </div>
      <div className="flex items-center gap-1.5">{children}</div>
    </div>
  );
}
