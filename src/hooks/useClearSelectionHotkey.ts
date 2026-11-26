import { useHotkeys } from "react-hotkeys-hook";
import { HOTKEYS, isDialogOpen } from "../lib/hotkeys";

/**
 * Escape suelta la selección de filas. Solo escucha mientras hay algo
 * marcado, y con un diálogo abierto Escape es del diálogo: la selección se
 * conserva. `blocked` cubre las confirmaciones propias de cada listado.
 */
export function useClearSelectionHotkey(hasSelection: boolean, onClear: () => void, blocked = false) {
  useHotkeys(HOTKEYS.clearSelection.keys, () => onClear(), {
    enabled: hasSelection && !blocked,
    enableOnFormTags: true,
    description: HOTKEYS.clearSelection.description,
    ignoreEventWhen: isDialogOpen,
  });
}
