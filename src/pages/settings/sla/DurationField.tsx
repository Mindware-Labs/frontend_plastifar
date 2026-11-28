import { Activity, AlertCircle, Clock } from "lucide-react";
import type { RefObject } from "react";
import { Select } from "../../../components/ui/Select";
import type { SlaTimeUnit } from "../../../lib/sla";
import { TIME_UNIT_OPTIONS } from "./slaFormConstants";

interface DurationFieldProps {
  label: string;
  required?: boolean;
  value: string;
  unit: SlaTimeUnit;
  onValueChange: (val: string) => void;
  onUnitChange: (unit: SlaTimeUnit) => void;
  error?: string;
  equivalenceText?: string;
  simulationControl?: {
    active: boolean;
    disabled?: boolean;
    onToggle: () => void;
  };
  inputAnchorRef?: RefObject<HTMLDivElement | null>;
}

export function DurationField({
  label,
  required,
  value,
  unit,
  onValueChange,
  onUnitChange,
  error,
  equivalenceText,
  simulationControl,
  inputAnchorRef,
}: DurationFieldProps) {
  return (
    <div className="flex flex-col gap-1 text-left">
      <div className="flex items-center justify-between gap-2">
        <label className="font-heading text-[11.5px] font-semibold text-faint">
          {label} {required && <span className="text-brand-red">*</span>}
        </label>
        {simulationControl && (
          <button
            type="button"
            aria-label="Simulación en vivo"
            aria-pressed={simulationControl.active}
            title="Ver simulación en vivo"
            disabled={simulationControl.disabled}
            onClick={simulationControl.onToggle}
            className={`inline-flex h-7 w-7 shrink-0 max-sm:-my-1.5 max-sm:size-10 items-center justify-center rounded-lg border transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${
              simulationControl.active
                ? "border-brand-red/35 bg-brand-red/10 text-brand-red shadow-2xs"
                : "border-line bg-white text-faint hover:border-zinc-300 hover:bg-zinc-50 hover:text-ink"
            }`}
          >
            <Activity className="h-3.5 w-3.5" aria-hidden />
          </button>
        )}
      </div>

      <div
        ref={inputAnchorRef}
        className={`flex h-9 max-sm:h-11 rounded-lg border bg-white transition-colors overflow-hidden ${
          error
            ? "border-brand-red ring-1 ring-brand-red/20"
            : "border-line hover:border-zinc-300 focus-within:border-zinc-400"
        }`}
      >
        <input
          type="number"
          min={1}
          value={value}
          data-skip-autofocus
          onChange={(e) => onValueChange(e.target.value)}
          placeholder="Ej. 8"
          className="w-full min-w-0 border-0 bg-transparent px-3 py-1.5 text-[13px] text-ink focus:outline-none placeholder:text-faint tabular-nums"
        />
        <div className="w-[120px] shrink-0 border-l border-line flex items-center h-full">
          <Select
            size="sm"
            centered
            value={unit}
            onChange={(val) => onUnitChange(val as SlaTimeUnit)}
            options={TIME_UNIT_OPTIONS}
            className="w-full h-full"
            buttonClassName="border-0 rounded-none rounded-r-lg bg-zinc-50/70 hover:bg-zinc-100/80 focus:bg-white shadow-none h-full !py-0 !px-2.5"
          />
        </div>
      </div>

      {equivalenceText && (
        <span className="flex items-center gap-1 text-[11px] text-faint font-mono mt-0.5">
          <Clock className="h-3 w-3 text-faint shrink-0" />
          <span className="truncate">{equivalenceText}</span>
        </span>
      )}

      {error && (
        <p className="flex items-center gap-1 text-[11px] font-medium text-brand-red-dark animate-plf-shake">
          <AlertCircle className="h-3 w-3 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
