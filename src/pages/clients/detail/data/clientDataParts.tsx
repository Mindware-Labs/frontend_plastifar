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

/** Phones: label stacked over its value, left-aligned, instead of both sharing one line. */
const PHONE_STACK = "max-sm:flex-col max-sm:items-start max-sm:justify-start max-sm:gap-0.5 max-sm:py-2.5";

/** Touch-sized phone/email link on phones; desktop keeps the inline text link. */
export const CHANNEL_LINK_TOUCH = "max-sm:inline-flex max-sm:min-h-10 max-sm:items-center";

/** 40 px copy button on phones, next to the touch-sized link. */
export const COPY_BUTTON_TOUCH = "max-sm:size-10 max-sm:rounded-lg";

/** Fila etiqueta–valor de las tarjetas de la ficha. */
export function ClientInfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={`flex items-center justify-between py-2 text-[12.5px] max-sm:[&>*:last-child]:text-left ${PHONE_STACK}`}>
      <span className="text-subtle font-medium">{label}</span>
      {children}
    </div>
  );
}

/** Fila de un canal (teléfono, correo) con icono en la etiqueta. */
export function ClientChannelRow({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: ReactNode }) {
  return (
    <div className={`flex items-center justify-between py-2 text-[12.5px] ${PHONE_STACK} max-sm:pb-1`}>
      <div className="flex items-center gap-2 text-subtle font-medium">
        <Icon className="h-3.5 w-3.5 text-faint" />
        <span>{label}</span>
      </div>
      <div className="flex min-w-0 items-center gap-1.5 max-sm:max-w-full max-sm:gap-0.5">{children}</div>
    </div>
  );
}
