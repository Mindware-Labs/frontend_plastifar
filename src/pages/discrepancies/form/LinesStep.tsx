import type { ComponentProps } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";
import { AppleSlidePanel } from "../../../components/ui/AppleSlidePanel";
import { FormDivider } from "../../../components/ui/FormDivider";
import { DiscrepancyLineCard } from "./DiscrepancyLineCard";
import { LineTabs } from "./LineTabs";
import { OperationalNoteField } from "./OperationalNoteField";

type LineCardShared = Omit<
  ComponentProps<typeof DiscrepancyLineCard>,
  "index" | "lineErrors" | "existingLine" | "canRemove" | "onRemove"
>;

interface LinesStepProps {
  tabs: Omit<ComponentProps<typeof LineTabs>, "activeIndex">;
  activeIndex: number;
  card: LineCardShared;
  existingLines: ComponentProps<typeof DiscrepancyLineCard>["existingLine"][] | undefined;
  note: { field: UseFormRegisterReturn<"note">; value: string; error: string | undefined };
}

/** Paso 2: pestañas de líneas, la ficha de la línea activa y la nota operativa. */
export function LinesStep({ tabs, activeIndex, card, existingLines, note }: LinesStepProps) {
  const lineCount = tabs.fieldIds.length;
  const activeId = tabs.fieldIds[activeIndex] ?? tabs.fieldIds[0];
  const index = activeId ? tabs.fieldIds.indexOf(activeId) : 0;
  const exiting = activeId ? tabs.isExiting(activeId) : false;

  return (
    <div className="flex min-w-0 flex-col gap-3.5 animate-plf-fade">
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex items-center justify-between">
          <FormDivider title="Líneas en discrepancia (Formato PF-FOR-291)" />
          <span className="text-xs font-medium text-faint select-none">
            {lineCount} {lineCount === 1 ? "línea registrada" : "líneas registradas"}
          </span>
        </div>
        <LineTabs {...tabs} activeIndex={activeIndex} />
      </div>

      {activeId && (
        <AppleSlidePanel
          key={activeId}
          motionKey={activeId}
          enter={tabs.isEntering(activeId)}
          exit={exiting}
          className={exiting ? "pointer-events-none" : undefined}
        >
          <div>
            <DiscrepancyLineCard
              {...card}
              index={index}
              lineErrors={tabs.lineErrors?.[index]}
              existingLine={existingLines?.[index]}
              canRemove={lineCount > 1 && !exiting}
              onRemove={() => tabs.onRemove(index)}
            />
          </div>
        </AppleSlidePanel>
      )}

      <OperationalNoteField field={note.field} value={note.value} error={note.error} />
    </div>
  );
}
