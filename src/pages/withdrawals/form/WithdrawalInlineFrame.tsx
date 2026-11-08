import { ArrowLeft } from "lucide-react";
import type { ReactNode, RefObject } from "react";
import { FormCodeTag } from "../../../components/ui/FormCodeTag";
import { WITHDRAWAL_FORM_CONTROL } from "../../../lib/withdrawals";

interface WithdrawalInlineFrameProps {
  panelRef: RefObject<HTMLDivElement | null>;
  /** El paso de renglones usa casi todo el ancho de la pantalla. */
  wide: boolean;
  title: string;
  onBack: () => void;
  stepper: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}

/** Marco a página completa: cabecera con volver y código, pasos, cuerpo y pie. */
export function WithdrawalInlineFrame({ panelRef, wide, title, onBack, stepper, footer, children }: WithdrawalInlineFrameProps) {
  return (
    <div
      ref={panelRef}
      className={`mx-auto overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-2xs ${
        wide ? "w-full max-w-[min(96vw,88rem)]" : "max-w-4xl"
      }`}
    >
      <header className="flex items-center gap-3 border-b border-zinc-200/80 bg-white px-4 py-3 sm:gap-4 sm:px-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50/60 text-zinc-600 shadow-2xs transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus:outline-hidden"
          title="Volver a formularios"
          aria-label="Volver a formularios"
        >
          <ArrowLeft className="size-4 text-zinc-600" />
        </button>
        <h2 className="min-w-0 flex-1 truncate font-heading text-base font-bold leading-none text-zinc-900 sm:text-lg">
          {title}
        </h2>
        <FormCodeTag code={WITHDRAWAL_FORM_CONTROL.code} />
      </header>
      <div className="border-b border-zinc-100 px-4 py-3 sm:px-6">{stepper}</div>
      <div className="p-4 sm:p-6">{children}</div>
      <footer className="border-t border-zinc-200/80 bg-zinc-50/70 px-5 py-3.5 sm:px-6">{footer}</footer>
    </div>
  );
}
