import { useEffect } from "react";

interface UseStudioShortcutsParams {
  isExiting: boolean;
  createCategoryModalOpen: boolean;
  requestClose: () => void;
  handleSave: () => void;
}

/** Cerrar con Escape y guardar con Ctrl/Cmd + Enter. */
export function useStudioShortcuts({
  isExiting,
  createCategoryModalOpen,
  requestClose,
  handleSave,
}: UseStudioShortcutsParams) {
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isExiting && !createCategoryModalOpen) {
        requestClose();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && !createCategoryModalOpen) {
        e.preventDefault();
        handleSave();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isExiting, requestClose, handleSave, createCategoryModalOpen]);
}
