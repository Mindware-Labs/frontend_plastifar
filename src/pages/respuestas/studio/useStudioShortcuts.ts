import { useHotkeys } from "react-hotkeys-hook";
import { HOTKEYS } from "../../../lib/hotkeys";

interface UseStudioShortcutsParams {
  isExiting: boolean;
  createCategoryModalOpen: boolean;
  requestClose: () => void;
  handleSave: () => void;
}

/** Valen también escribiendo en los campos y en el editor enriquecido del estudio. */
const IN_FIELDS = { enableOnFormTags: true, enableOnContentEditable: true } as const;

/** Cerrar con Escape y guardar con Ctrl/Cmd + Enter; callan mientras el diálogo de categoría está encima. */
export function useStudioShortcuts({
  isExiting,
  createCategoryModalOpen,
  requestClose,
  handleSave,
}: UseStudioShortcutsParams) {
  useHotkeys(HOTKEYS.close.keys, () => requestClose(), {
    ...IN_FIELDS,
    enabled: !isExiting && !createCategoryModalOpen,
    description: HOTKEYS.close.description,
  });

  useHotkeys(HOTKEYS.submit.keys, () => handleSave(), {
    ...IN_FIELDS,
    enabled: !createCategoryModalOpen,
    preventDefault: true,
    description: HOTKEYS.submit.description,
  });
}
