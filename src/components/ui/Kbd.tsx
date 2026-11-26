import { displayKey } from "../../lib/hotkeys";

const KBD_CLASS =
  "inline-flex min-w-[1.375rem] items-center justify-center rounded border border-zinc-200 bg-zinc-100 px-1 py-0.5 font-mono text-[10px] text-zinc-500";

/** Una tecla pintada; «Mod» sale como Ctrl o ⌘ según la plataforma. */
export function Kbd({ children, className = "" }: { children: string; className?: string }) {
  return <kbd className={`${KBD_CLASS} ${className}`}>{displayKey(children)}</kbd>;
}

/** Combinación (`Ctrl + Enter`) o secuencia (`G luego T`). */
export function KbdCombo({ keys, sequence = false }: { keys: readonly string[]; sequence?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1">
      {keys.map((key, index) => (
        <span key={`${key}-${index}`} className="inline-flex items-center gap-1">
          {index > 0 && <span className="text-[10px] text-zinc-400">{sequence ? "luego" : "+"}</span>}
          <Kbd>{key}</Kbd>
        </span>
      ))}
    </span>
  );
}
