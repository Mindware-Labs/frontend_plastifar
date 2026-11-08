import { CheckCircle2, MessageSquarePlus } from "lucide-react";
import { SegmentedTabs } from "../../../components/ui/SegmentedTabs";
import type { TaskUpdateMode } from "./taskUpdateModel";

interface TaskUpdateModeTabsProps {
  mode: TaskUpdateMode;
  onModeChange: (mode: TaskUpdateMode) => void;
  showProgress: boolean;
  showComplete: boolean;
}

/** Pestañas «Registrar avance» y «Completar tarea»; solo aparecen si se pueden hacer las dos cosas. */
export function TaskUpdateModeTabs({ mode, onModeChange, showProgress, showComplete }: TaskUpdateModeTabsProps) {
  if (!showProgress || !showComplete) return null;

  return (
    <SegmentedTabs
      fullWidth
      size="md"
      ariaLabel="Tipo de actualización"
      activeKey={mode}
      items={[
        {
          key: "progress",
          label: (
            <>
              <MessageSquarePlus className="h-3.5 w-3.5 shrink-0" />
              <span>Registrar avance</span>
            </>
          ),
          onClick: () => onModeChange("progress"),
        },
        {
          key: "complete",
          label: (
            <>
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>Completar tarea</span>
            </>
          ),
          onClick: () => onModeChange("complete"),
        },
      ]}
    />
  );
}
