import { useState } from "react";
import { useHotkeys } from "react-hotkeys-hook";
import { HOTKEYS, hasCommandModifier } from "../../lib/hotkeys";
import { ShortcutsHelpModal } from "./ShortcutsHelpModal";

/**
 * Atajos que valen en todo el panel. Se monta una vez en el layout.
 *
 * «?» se compara por carácter y no por tecla física: en el teclado
 * latinoamericano vive en otra tecla que en el de EE. UU. Por eso se ignora
 * Shift (hace falta para escribirlo) y se descarta cualquier otro modificador.
 */
export function GlobalHotkeys() {
  const [helpOpen, setHelpOpen] = useState(false);

  useHotkeys(HOTKEYS.help.keys, () => setHelpOpen((open) => !open), {
    useKey: true,
    ignoreModifiers: true,
    ignoreEventWhen: hasCommandModifier,
    preventDefault: true,
    description: HOTKEYS.help.description,
  });

  return helpOpen ? <ShortcutsHelpModal onClose={() => setHelpOpen(false)} /> : null;
}
