import { useRef, type RefObject } from "react";
import { useHotkeys } from "react-hotkeys-hook";
import { DIALOG_SELECTOR, HOTKEYS } from "../lib/hotkeys";

const noop = () => {};

/**
 * Alcance del atajo:
 * - `dialog`: el formulario vive en un diálogo. Responde con el foco en
 *   cualquier parte de ese diálogo, o en ninguna parte (recién abierto), pero
 *   solo si es el diálogo de arriba. Así un diálogo de confirmación encima no
 *   dispara también el formulario de abajo.
 * - `focus`: compositores en línea (responder, notas). Solo con el foco
 *   dentro: un Ctrl+Enter suelto en la página no debe enviar un correo.
 */
export type SubmitHotkeyScope = "dialog" | "focus";

interface SubmitHotkeyOptions {
  enabled?: boolean;
  scope?: SubmitHotkeyScope;
  /** Atajo distinto de Ctrl/⌘ + Enter (p. ej. guardar borrador con Ctrl/⌘ + S). */
  keys?: string;
  description?: string;
  /** Ref que ya existe en el elemento (p. ej. el panel animado); evita fusionar dos refs. */
  rootRef?: RefObject<HTMLElement | null>;
  /**
   * Mientras el formulario esté montado, la combinación nunca llega al navegador, aunque el atajo
   * esté apagado o haya otra capa encima. Para `Mod+S`: si no, abre «Guardar página como…».
   */
  blockBrowserDefault?: boolean;
}

function topmostDialog(): Element | undefined {
  const open = [...document.querySelectorAll(DIALOG_SELECTOR)].filter((dialog) => !dialog.closest("[inert]"));
  return open.at(-1);
}

function ownsEvent(root: HTMLElement | null, target: EventTarget | null, scope: SubmitHotkeyScope): boolean {
  if (!root || !(target instanceof Node)) return false;
  if (root.contains(target)) return true;
  if (scope === "focus") return false;

  const dialog = root.closest(DIALOG_SELECTOR);
  if (!dialog || dialog !== topmostDialog()) return false;
  return target === document.body || dialog.contains(target);
}

/**
 * Ctrl/⌘ + Enter envía el formulario. Devuelve la ref que marca el formulario
 * (o el campo, en `focus`); sin ella el atajo no responde.
 *
 * Funciona dentro de campos y del editor enriquecido, y quita el salto de
 * línea que Enter metería en un textarea.
 */
export function useSubmitHotkey<T extends HTMLElement = HTMLElement>(
  onSubmit: () => void,
  {
    enabled = true,
    scope = "dialog",
    keys = HOTKEYS.submit.keys,
    description = HOTKEYS.submit.description,
    rootRef: externalRef,
    blockBrowserDefault = false,
  }: SubmitHotkeyOptions = {},
) {
  const ownRef = useRef<T | null>(null);

  // Va aparte porque la librería solo hace preventDefault cuando el atajo de abajo responde.
  useHotkeys(keys, noop, {
    enabled: blockBrowserDefault,
    enableOnFormTags: true,
    enableOnContentEditable: true,
    preventDefault: true,
  });

  useHotkeys(keys, () => onSubmit(), {
    enabled,
    enableOnFormTags: true,
    enableOnContentEditable: true,
    preventDefault: true,
    description,
    ignoreEventWhen: (event) => event.repeat || !ownsEvent((externalRef ?? ownRef).current, event.target, scope),
  });

  return ownRef;
}
