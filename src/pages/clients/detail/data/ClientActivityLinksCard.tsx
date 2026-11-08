import { ArrowRight, Building2, Ticket, Users, type LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";

interface ClientActivityLinksCardProps {
  /** Ruta base de la ficha (`/clientes/:id`). */
  basePath: string;
  totalContacts: number;
  /** null mientras no llega el primer listado de tickets. */
  totalTickets: number | null;
}

/** Totales de contactos y tickets con accesos a esas listas y al directorio. */
export function ClientActivityLinksCard({ basePath, totalContacts, totalTickets }: ClientActivityLinksCardProps) {
  return (
    <div className="rounded-card border border-line bg-white shadow-card p-4">
      <div className="flex items-center gap-2 mb-3">
        <Ticket className="h-4 w-4 text-subtle" />
        <h4 className="font-heading text-[11.5px] font-bold uppercase tracking-wider text-ink">Actividad del Cliente</h4>
      </div>

      <div className="grid grid-cols-2 gap-2 text-center mb-3">
        <CountLink to={`${basePath}/contactos`} value={totalContacts} label="Contactos" />
        <CountLink to={`${basePath}/historial`} value={totalTickets ?? "…"} label="Tickets" />
      </div>

      <div className="space-y-1 text-[12px]">
        <ShortcutLink to="/clientes" icon={Building2} label="Directorio de clientes (tabla)" />
        <ShortcutLink to={`${basePath}/contactos`} icon={Users} label="Directorio de contactos" />
        <ShortcutLink to={`${basePath}/historial`} icon={Ticket} label="Historial de tickets" />
      </div>
    </div>
  );
}

function CountLink({ to, value, label }: { to: string; value: number | string; label: string }) {
  return (
    <Link to={to} className="p-2.5 rounded-edge bg-canvas hover:bg-fill border border-line-soft transition-colors block">
      <div className="font-heading text-[18px] font-bold text-ink tabular-nums">{value}</div>
      <div className="text-[11px] font-medium text-subtle mt-0.5">{label}</div>
    </Link>
  );
}

function ShortcutLink({ to, icon: Icon, label }: { to: string; icon: LucideIcon; label: string }) {
  return (
    <Link
      to={to}
      className="flex items-center justify-between p-2 rounded-edge hover:bg-canvas text-subtle hover:text-ink font-medium transition-colors border border-transparent hover:border-line"
    >
      <span className="flex items-center gap-2">
        <Icon className="h-3.5 w-3.5 text-faint" />
        {label}
      </span>
      <ArrowRight className="h-3.5 w-3.5 text-faint" />
    </Link>
  );
}
