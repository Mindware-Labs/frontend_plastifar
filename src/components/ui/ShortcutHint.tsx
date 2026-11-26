import { Kbd } from "./Kbd";

/** Pista «Ctrl + Enter para …» del pie de los diálogos (⌘ en Mac); se oculta en pantallas pequeñas. */
export function ShortcutHint({ action }: { action: string }) {
  return (
    <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-zinc-400 select-none">
      <Kbd>Mod</Kbd>
      <span>+</span>
      <Kbd>Enter</Kbd>
      <span className="ml-0.5">{action}</span>
    </span>
  );
}
