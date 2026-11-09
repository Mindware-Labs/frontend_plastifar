import { KeyRound, ShieldCheck } from "lucide-react";
import { SegmentedTabs } from "../../../components/ui/SegmentedTabs";

export type RolesTab = "roles" | "permisos";

interface RolesTabSwitcherProps {
  currentTab: RolesTab;
  onChange: (tab: RolesTab) => void;
}

/** Selector segmentado de vista (Roles / Matriz de permisos). */
export function RolesTabSwitcher({ currentTab, onChange }: RolesTabSwitcherProps) {
  return (
    <SegmentedTabs
      className="shrink-0 shadow-2xs"
      ariaLabel="Vistas de roles y permisos"
      activeKey={currentTab}
      items={[
        {
          key: "roles",
          label: (
            <>
              <ShieldCheck
                className={`h-3.5 w-3.5 ${currentTab === "roles" ? "text-brand-red" : "text-zinc-400"}`}
              />
              <span>Roles</span>
            </>
          ),
          onClick: () => onChange("roles"),
        },
        {
          key: "permisos",
          label: (
            <>
              <KeyRound
                className={`h-3.5 w-3.5 ${currentTab === "permisos" ? "text-brand-red" : "text-zinc-400"}`}
              />
              <span>Matriz de permisos</span>
            </>
          ),
          onClick: () => onChange("permisos"),
        },
      ]}
    />
  );
}
