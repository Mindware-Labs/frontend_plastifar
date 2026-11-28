import { FormLineTabStrip, formLineTabIndexAttr } from "../../../components/ui/FormLineTabStrip";
import { useIsMobile } from "../../../hooks/useIsMobile";
import type { PermissionGroup, PermissionKey } from "../../../types/permissions";
import { ModuleTabIcon } from "./moduleIcons";
import type { ModuleTab } from "./permissionModel";

const rolePermissionTabClass = (selected: boolean) =>
  `inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11.5px] font-medium outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-brand-red/25 cursor-pointer ${
    selected
      ? "border-ink/25 bg-fill text-ink shadow-2xs font-semibold"
      : "border-line bg-white text-subtle hover:border-zinc-300 hover:bg-zinc-50 hover:text-ink"
  }`;

const rolePermissionTabBadgeClass = (selected: boolean, complete: boolean) => {
  if (complete) {
    return selected
      ? "bg-brand-green/12 font-semibold text-brand-green"
      : "bg-emerald-100 font-semibold text-emerald-800";
  }
  return selected
    ? "bg-white font-medium text-ink ring-1 ring-inset ring-line"
    : "bg-zinc-100 font-medium text-subtle ring-1 ring-inset ring-zinc-200/70";
};

interface PermissionModuleTabsProps {
  groups: PermissionGroup[];
  moduleTabs: ModuleTab[];
  selectedModule: string;
  onSelect: (module: string) => void;
  grants: PermissionKey[];
  grantedCount: number;
  totalCatalogCount: number;
  isSystem: boolean;
}

export function PermissionModuleTabs({
  groups,
  moduleTabs,
  selectedModule,
  onSelect,
  grants,
  grantedCount,
  totalCatalogCount,
  isSystem,
}: PermissionModuleTabsProps) {
  const phone = useIsMobile(639);
  const activeTabIndex = Math.max(
    0,
    moduleTabs.findIndex((t) => t.module === selectedModule),
  );

  const moduleGrantedCount = (moduleName: string, permissionCount: number) => {
    if (moduleName === "todos") return grantedCount;
    if (isSystem) return permissionCount;
    const group = groups.find((g) => g.module === moduleName);
    if (!group) return 0;
    return group.permissions.filter((p) => grants.includes(p.key)).length;
  };

  return (
    <FormLineTabStrip activeIndex={activeTabIndex} tabCount={moduleTabs.length}>
      {moduleTabs.map((tab, index) => {
        const isSelected = selectedModule === tab.module;
        const permTotal =
          tab.module === "todos"
            ? totalCatalogCount
            : groups.find((g) => g.module === tab.module)?.permissions.length ?? 0;
        const granted = moduleGrantedCount(tab.module, permTotal);

        return (
          <button
            key={tab.id}
            type="button"
            {...formLineTabIndexAttr(index)}
            onClick={() => onSelect(tab.module)}
            className={phone ? `${rolePermissionTabClass(isSelected)} !h-9 !px-3 !text-[12.5px]` : rolePermissionTabClass(isSelected)}
          >
            <ModuleTabIcon module={tab.module} selected={isSelected} />
            <span>{tab.label}</span>
            <span
              className={`rounded-full px-1.5 py-px text-[10px] tabular-nums ${rolePermissionTabBadgeClass(
                isSelected,
                granted === permTotal && granted > 0,
              )}`}
            >
              {tab.module === "todos" ? permTotal : `${granted}/${permTotal}`}
            </span>
          </button>
        );
      })}
    </FormLineTabStrip>
  );
}
