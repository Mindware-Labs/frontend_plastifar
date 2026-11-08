import { RefreshCw, RotateCcw } from "lucide-react";
import { WITHDRAWAL_REASONS, type WithdrawalReason } from "../../../types/withdrawals";
import { REASON_SUBTITLES } from "./withdrawalOptions";

interface WithdrawalReasonPickerProps {
  value: WithdrawalReason;
  onChange: (reason: WithdrawalReason) => void;
  error?: string;
}

/** Las dos casillas de motivo del PF-FOR-068: devolución o cambio. */
export function WithdrawalReasonPicker({ value, onChange, error }: WithdrawalReasonPickerProps) {
  return (
    <fieldset className="rounded-xl border border-zinc-200/90 bg-white p-3.5">
      <legend className="px-1 font-heading text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
        Motivo del retiro (casilla PF-FOR-068) *
      </legend>
      <div className="mt-1 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {WITHDRAWAL_REASONS.map((option) => {
          const active = value === option;
          const Icon = option === "Por devolución" ? RotateCcw : RefreshCw;
          return (
            <button
              key={option}
              type="button"
              onClick={() => onChange(option)}
              className={`flex items-start gap-3 rounded-lg border p-3 text-left transition-all cursor-pointer ${
                active
                  ? "border-brand-red bg-red-50/40 ring-2 ring-brand-red/10"
                  : "border-zinc-200 bg-zinc-50/40 hover:border-zinc-300 hover:bg-zinc-50"
              }`}
            >
              <div
                className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md border text-[12px] font-bold ${
                  active ? "border-brand-red bg-brand-red text-white" : "border-zinc-300 bg-white text-zinc-500"
                }`}
              >
                {active ? "X" : <Icon className="size-3.5" />}
              </div>
              <div className="min-w-0">
                <p className={`text-[13px] font-semibold ${active ? "text-zinc-900" : "text-zinc-800"}`}>{option}</p>
                <p className="mt-0.5 text-[11.5px] text-zinc-500">{REASON_SUBTITLES[option]}</p>
              </div>
            </button>
          );
        })}
      </div>
      {error && <p className="mt-1.5 text-[12px] text-red-600">{error}</p>}
    </fieldset>
  );
}
