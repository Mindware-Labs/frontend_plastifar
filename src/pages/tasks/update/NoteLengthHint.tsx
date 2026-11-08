/** Contador «n / 4000» bajo una nota; en rojo desde 3800 caracteres. */
export function NoteLengthHint({ length }: { length: number }) {
  return (
    <span className={`block text-right text-[11px] tabular-nums text-zinc-400 ${length > 3800 ? "text-brand-red font-medium" : ""}`}>
      {length} / 4000
    </span>
  );
}
