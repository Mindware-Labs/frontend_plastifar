import { useEffect, useState } from "react";
import { useHotkeys } from "react-hotkeys-hook";
import { useNavigate } from "react-router-dom";
import { usePageHotkey } from "../../hooks/usePageHotkey";
import { usePermissions } from "../../hooks/usePermissions";
import {
  HOTKEYS,
  NAV_HOTKEYS,
  SEQUENCE_TIMEOUT_MS,
  clickHotkeyTarget,
  hasCommandModifier,
  isLayerOpen,
  markGoPrefix,
  onOpenShortcutsHelp,
} from "../../lib/hotkeys";
import { ShortcutsHelpModal } from "./ShortcutsHelpModal";

/** El primer campo de búsqueda visible de la pantalla activa (las guardadas por KeepAlive están ocultas). */
function visibleSearchField(): HTMLInputElement | undefined {
  return [...document.querySelectorAll<HTMLInputElement>('main input[type="search"]')].find(
    (input) => input.offsetParent !== null && !input.disabled,
  );
}

/**
 * Atajos que valen en todo el panel. Se monta una vez en el layout.
 *
 * «?» y «/» se comparan por carácter y no por tecla física: en el teclado
 * latinoamericano viven en otras teclas que en el de EE. UU. y piden Shift.
 * Por eso se ignora Shift y se descarta cualquier otro modificador.
 */
export function GlobalHotkeys() {
  const [helpOpen, setHelpOpen] = useState(false);
  const navigate = useNavigate();
  const { can } = usePermissions();

  // El menú de la cuenta abre la misma ayuda, para quien no sabe que existe «?».
  useEffect(() => onOpenShortcutsHelp(() => setHelpOpen(true)), []);

  const bySymbol = {
    useKey: true,
    ignoreModifiers: true,
    preventDefault: true,
  } as const;

  useHotkeys(HOTKEYS.help.keys, () => setHelpOpen((open) => !open), {
    ...bySymbol,
    ignoreEventWhen: (event) => hasCommandModifier(event) || (!helpOpen && isLayerOpen()),
    description: HOTKEYS.help.description,
  });

  useHotkeys(HOTKEYS.search.keys, () => visibleSearchField()?.focus(), {
    ...bySymbol,
    ignoreEventWhen: (event) => hasCommandModifier(event) || isLayerOpen() || !visibleSearchField(),
    description: HOTKEYS.search.description,
  });

  // «N» pulsa el botón «Nuevo…» de la pantalla (marcado con data-hotkey="create").
  usePageHotkey(HOTKEYS.create, () => clickHotkeyTarget("create"));

  // Marca el inicio de «g» + letra para que la segunda tecla no dispare también el atajo suelto de la página.
  // Con o sin Shift: la secuencia de la librería no mira Shift, así que «Shift+G» también arranca la navegación.
  useHotkeys("g", markGoPrefix, {
    ignoreModifiers: true,
    ignoreEventWhen: (event) => hasCommandModifier(event) || isLayerOpen(),
  });

  useHotkeys(
    NAV_HOTKEYS.map((def) => def.keys).join(","),
    (event, hotkey) => {
      // En secuencias la librería no consulta `ignoreEventWhen`: se filtra aquí.
      if (hasCommandModifier(event) || isLayerOpen()) return;
      const target = NAV_HOTKEYS.find((def) => def.keys === hotkey.hotkey);
      if (!target || (target.permission && !can(target.permission))) return;
      navigate(target.to);
    },
    { sequenceTimeoutMs: SEQUENCE_TIMEOUT_MS },
  );

  return helpOpen ? <ShortcutsHelpModal onClose={() => setHelpOpen(false)} /> : null;
}
