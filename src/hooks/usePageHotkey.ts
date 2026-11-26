import { useHotkeys } from "react-hotkeys-hook";
import { followsGoPrefix, hasCommandModifier, isDialogOpen, type HotkeyDef } from "../lib/hotkeys";

interface PageHotkeyOptions {
  enabled?: boolean;
  /** Para combinaciones con Ctrl/⌘ (p. ej. `mod+b`): no descarta el evento por traer modificador. */
  allowModifiers?: boolean;
}

/**
 * Atajo de pantalla (una letra o una combinación) registrado con react-hotkeys-hook.
 *
 * No responde mientras se escribe en un campo, con un diálogo abierto encima
 * ni como segunda tecla de «g» + letra, que es navegación. Las pantallas
 * guardadas por `KeepAliveOutlet` quedan dentro de `<Activity hidden>`, que
 * desmonta sus efectos: sus atajos se apagan solos al salir de ellas.
 */
export function usePageHotkey(def: HotkeyDef, callback: () => void, { enabled = true, allowModifiers = false }: PageHotkeyOptions = {}) {
  useHotkeys(def.keys, () => callback(), {
    enabled,
    preventDefault: true,
    description: def.description,
    ignoreEventWhen: (event) =>
      event.repeat || isDialogOpen() || followsGoPrefix() || (!allowModifiers && hasCommandModifier(event)),
  });
}
