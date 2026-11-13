import { Globe2 } from "lucide-react";
import { useRegions } from "../../hooks/useRegions";
import { SegmentedTabs } from "../ui/SegmentedTabs";

/** Pestañas de región de un supervisor (fase 4): elegir una cambia la región en todo el panel. */
export function RegionTabs() {
  const { regions, canSupervise, activeCode, switchTo } = useRegions();
  if (!canSupervise || regions.length < 2 || !activeCode) return null;

  return (
    <SegmentedTabs
      className="shrink-0 shadow-2xs"
      ariaLabel="Región"
      activeKey={activeCode}
      items={regions.map((region) => ({
        key: region.code,
        label: (
          <>
            <Globe2 className={`h-3.5 w-3.5 ${region.code === activeCode ? "text-brand-red" : "text-faint"}`} />
            <span>{region.name}</span>
          </>
        ),
        onClick: () => switchTo(region.code),
      }))}
    />
  );
}
