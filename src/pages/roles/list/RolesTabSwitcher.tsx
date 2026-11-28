import { KeyRound, ShieldCheck } from "lucide-react";
import { SegmentedTabs } from "../../../components/ui/SegmentedTabs";

export type RolesTab = "roles" | "permisos";

interface RolesTabSwitcherProps {
  currentTab: RolesTab;
  onChange: (tab: RolesTab) => void;
  /** Phones: the rail spans the row and each tab takes half, tall enough for a thumb. */
  fullWidth?: boolean;
}

/** Selector segmentado de vista (Roles / Matriz de permisos). */
export function RolesTabSwitcher({ currentTab, onChange, fullWidth = false }: RolesTabSwitcherProps) {
  return (
    <SegmentedTabs
      className="shrink-0 shadow-2xs"
      fullWidth={fullWidth}
      size={fullWidth ? "md" : "sm"}
      ariaLabel="Vistas de roles y permisos"
      activeKey={currentTab}
      items={[
        {
          key: "roles",
          label: (
            <>
              <ShieldCheck
                className={`h-3.5 w-3.5 ${currentTab === "roles" ? "text-brand-red" : "text-faint"}`}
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
                className={`h-3.5 w-3.5 ${currentTab === "permisos" ? "text-brand-red" : "text-faint"}`}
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
