import {
  BarChart3,
  Building2,
  FileWarning,
  Inbox,
  Layers,
  LayoutGrid,
  ListTodo,
  PackageMinus,
  PackageSearch,
  Settings,
  ShieldCheck,
  Ticket,
  Users,
  type LucideIcon,
} from "lucide-react";

/** Iconos alineados con PermissionCatalog.cs y la barra lateral. */
const MODULE_ICON_META: Record<string, { Icon: LucideIcon; tone: string }> = {
  todos: { Icon: LayoutGrid, tone: "text-zinc-500" },
  Personal: { Icon: Users, tone: "text-blue-600" },
  "Departamentos y Sedes": { Icon: Building2, tone: "text-sky-600" },
  Clientes: { Icon: Building2, tone: "text-emerald-600" },
  Correo: { Icon: Inbox, tone: "text-violet-600" },
  Tickets: { Icon: Ticket, tone: "text-indigo-600" },
  Calidad: { Icon: ShieldCheck, tone: "text-amber-600" },
  Reclamaciones: { Icon: FileWarning, tone: "text-rose-600" },
  "Discrepancias de carga": { Icon: PackageSearch, tone: "text-purple-600" },
  Discrepancias: { Icon: PackageSearch, tone: "text-purple-600" },
  Retiros: { Icon: PackageMinus, tone: "text-orange-600" },
  Tareas: { Icon: ListTodo, tone: "text-teal-600" },
  Reportes: { Icon: BarChart3, tone: "text-cyan-600" },
  Configuración: { Icon: Settings, tone: "text-zinc-600" },
};

function moduleIconMeta(module: string) {
  return MODULE_ICON_META[module] ?? { Icon: Layers, tone: "text-zinc-500" };
}

export function ModuleTabIcon({ module, selected }: { module: string; selected: boolean }) {
  const { Icon, tone } = moduleIconMeta(module);
  return (
    <Icon
      className={`h-3.5 w-3.5 shrink-0 ${selected ? "text-ink" : tone}`}
      aria-hidden
    />
  );
}

export function ModuleHeaderIcon({ module }: { module: string }) {
  const { Icon, tone } = moduleIconMeta(module);
  return <Icon className={`h-3.5 w-3.5 ${tone}`} aria-hidden />;
}
