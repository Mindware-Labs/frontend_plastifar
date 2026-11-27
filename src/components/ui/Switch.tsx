/** Interruptor táctil de alta definición: pista nítida, aro interior y resorte suave. */
export function Switch({
  checked,
  disabled,
  label,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={(event) => {
        event.stopPropagation();
        onChange(!checked);
      }}
      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-transparent p-0.5 transition-colors duration-200 ease-out outline-none focus-visible:ring-2 focus-visible:ring-brand-red/30 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none ${
        checked ? "bg-brand-red" : "bg-zinc-200 hover:bg-zinc-300"
      }`}
    >
      <span
        aria-hidden
        className={`pointer-events-none inline-block size-4 rounded-full bg-white shadow-xs ring-1 ring-black/5 transition-transform duration-200 ease-plf-spring motion-reduce:transition-none ${
          checked ? "translate-x-4" : "translate-x-0"
        }`}
      />
    </button>
  );
}
