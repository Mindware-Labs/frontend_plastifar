const KBD_CLASS = "rounded border border-zinc-200 bg-zinc-100 px-1 py-0.5 text-[10px] font-mono text-zinc-500";

/** Pista «Ctrl + Enter para …» del pie de los diálogos; se oculta en pantallas pequeñas. */
export function ShortcutHint({ action }: { action: string }) {
  return (
    <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-zinc-400 select-none">
      <kbd className={KBD_CLASS}>Ctrl</kbd>
      <span>+</span>
      <kbd className={KBD_CLASS}>Enter</kbd>
      <span className="ml-0.5">{action}</span>
    </span>
  );
}
