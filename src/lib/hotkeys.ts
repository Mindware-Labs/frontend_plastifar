import { hasOpenOverlay } from "../hooks/overlayStack";
import type { PermissionKey } from "./permissions";

/**
 * Catálogo de atajos de teclado del panel (react-hotkeys-hook).
 *
 * Es la única fuente: los hooks registran estas combinaciones y el modal de
 * ayuda («?») pinta esta misma lista, así lo que se anuncia no puede quedar
 * desalineado con lo que responde.
 *
 * Las letras se comparan por tecla física (`KeyboardEvent.code`), igual en
 * teclado US y latinoamericano. Los signos («?», «/») cambian de lugar según
 * la distribución, así que esos se comparan por el carácter producido.
 */

export type HotkeyGroup = "General" | "Navegación" | "Formularios" | "Listados" | "Bandeja" | "Ticket";

export interface HotkeyDef {
  /** Combinación en sintaxis de react-hotkeys-hook: `mod+enter`, `g>t`, `j`. */
  keys: string;
  /** Teclas tal como se pintan en la ayuda; `Mod` se muestra como Ctrl o ⌘. */
  display: string[];
  description: string;
  group: HotkeyGroup;
  /** Si es una secuencia (pulsar una tecla y luego otra), no una combinación. */
  sequence?: boolean;
}

export const HOTKEYS = {
  help: { keys: "?", display: ["?"], description: "Ver los atajos de teclado", group: "General" },
  search: { keys: "/", display: ["/"], description: "Buscar en el listado actual", group: "General" },
  toggleSidebar: { keys: "mod+b", display: ["Mod", "B"], description: "Contraer o expandir la barra lateral", group: "General" },

  submit: { keys: "mod+enter", display: ["Mod", "Enter"], description: "Guardar o enviar el formulario abierto", group: "Formularios" },
  saveDraft: { keys: "mod+s", display: ["Mod", "S"], description: "Guardar borrador del formulario", group: "Formularios" },
  close: { keys: "escape", display: ["Esc"], description: "Cerrar el diálogo o panel abierto", group: "Formularios" },

  create: { keys: "n", display: ["N"], description: "Crear un registro nuevo en el listado actual", group: "Listados" },
  clearSelection: { keys: "escape", display: ["Esc"], description: "Quitar la selección de filas", group: "Listados" },

  nextConversation: { keys: "j", display: ["J"], description: "Conversación siguiente", group: "Bandeja" },
  prevConversation: { keys: "k", display: ["K"], description: "Conversación anterior", group: "Bandeja" },
  reply: { keys: "r", display: ["R"], description: "Responder", group: "Bandeja" },
  composeEmail: { keys: "c", display: ["C"], description: "Redactar un correo nuevo", group: "Bandeja" },

  ticketReply: { keys: "r", display: ["R"], description: "Responder al cliente", group: "Ticket" },
  ticketNote: { keys: "shift+n", display: ["Shift", "N"], description: "Agregar nota interna", group: "Ticket" },
  ticketStatus: { keys: "s", display: ["S"], description: "Cambiar el estado", group: "Ticket" },
  ticketEdit: { keys: "e", display: ["E"], description: "Editar el ticket", group: "Ticket" },
} as const satisfies Record<string, HotkeyDef>;

export interface NavHotkey extends HotkeyDef {
  to: string;
  permission?: PermissionKey;
}

/** «g» y luego una letra: ir a un módulo. Respetan el mismo permiso que la barra lateral. */
export const NAV_HOTKEYS: NavHotkey[] = [
  nav("d", "Dashboard", "/dashboard"),
  nav("t", "Tickets", "/tickets", "tickets.read"),
  nav("a", "Tareas", "/tareas", "tasks.read"),
  nav("b", "Bandeja", "/bandeja", "mail.read"),
  nav("c", "Clientes", "/clientes", "clients.read"),
  nav("r", "Reclamaciones", "/reclamaciones", "claims.read"),
  nav("i", "Discrepancias", "/discrepancias", "discrepancies.read"),
  nav("m", "Retiros de mercancía", "/retiros", "withdrawals.read"),
  nav("h", "HCA", "/calidad/hca", "quality.read"),
  nav("p", "Colaboradores", "/staff", "staff.read"),
  nav("e", "Reportes", "/reportes", "reports.read"),
  nav("s", "Configuración (SLA)", "/configuracion/sla"),
];

function nav(letter: string, label: string, to: string, permission?: PermissionKey): NavHotkey {
  return {
    keys: `g>${letter}`,
    display: ["G", letter.toUpperCase()],
    description: `Ir a ${label}`,
    group: "Navegación",
    sequence: true,
    to,
    permission,
  };
}

export const HOTKEY_GROUP_ORDER: HotkeyGroup[] = ["General", "Navegación", "Formularios", "Listados", "Bandeja", "Ticket"];

export function isMacPlatform(): boolean {
  if (typeof navigator === "undefined") return false;
  return /mac/i.test(navigator.userAgent) && !/iphone|ipad|ipod/i.test(navigator.userAgent);
}

/** «Mod» es Ctrl en Windows y Linux, ⌘ en Mac. */
export function displayKey(key: string): string {
  if (key === "Mod") return isMacPlatform() ? "⌘" : "Ctrl";
  return key;
}

/** Ninguna tecla con Ctrl, Alt o ⌘ dispara un atajo de una sola letra o signo. */
export function hasCommandModifier(event: KeyboardEvent): boolean {
  return event.ctrlKey || event.metaKey || event.altKey;
}

/** Cualquier diálogo del DOM, modal o no. `useSubmitHotkey` lo usa para saber cuál quedó arriba. */
export const DIALOG_SELECTOR = '[role="dialog"], [role="alertdialog"]';

const MODAL_SELECTOR = '[role="dialog"][aria-modal="true"], [role="alertdialog"]';

/**
 * Hay una capa encima de la pantalla: los atajos de página no actúan sobre lo que queda detrás.
 *
 * La fuente es la pila de `overlayStack` (diálogos, cajón móvil, paneles laterales, compositor),
 * la misma que decide qué capa cierra Escape. El selector cubre los diálogos modales que no
 * pasan por esa pila.
 */
export function isLayerOpen(): boolean {
  return hasOpenOverlay() || document.querySelector(MODAL_SELECTOR) !== null;
}

/**
 * Acciones de pantalla que un atajo dispara haciendo clic en su botón, marcado
 * con `data-hotkey="<nombre>"`. El atajo hereda así lo que ya decide la
 * pantalla: si la persona no tiene permiso el botón no se pinta, y si está
 * deshabilitado tampoco se pulsa.
 */
export type HotkeyTarget = "create" | "reply" | "note" | "status" | "edit";

export function findHotkeyTarget(name: HotkeyTarget): HTMLElement | undefined {
  // getClientRects y no offsetParent: un botón dentro de `position: fixed` no tiene offsetParent pero sí se ve.
  // Las vistas ocultas por KeepAlive (display: none) no tienen cajas y quedan fuera igual.
  return [...document.querySelectorAll<HTMLElement>(`main [data-hotkey="${name}"]`)].find(
    (element) =>
      element.getClientRects().length > 0 &&
      !(element as HTMLButtonElement).disabled &&
      element.getAttribute("aria-disabled") !== "true",
  );
}

export function clickHotkeyTarget(name: HotkeyTarget): void {
  findHotkeyTarget(name)?.click();
}

const OPEN_HELP_EVENT = "plf:open-shortcuts-help";

/** Abre la ayuda de atajos desde cualquier botón (el menú de la cuenta), igual que la tecla «?». */
export function openShortcutsHelp(): void {
  window.dispatchEvent(new Event(OPEN_HELP_EVENT));
}

export function onOpenShortcutsHelp(handler: () => void): () => void {
  window.addEventListener(OPEN_HELP_EVENT, handler);
  return () => window.removeEventListener(OPEN_HELP_EVENT, handler);
}

/** Ventana de la secuencia «g» + letra; igual al tiempo de espera por defecto de react-hotkeys-hook. */
export const SEQUENCE_TIMEOUT_MS = 1000;

let goPrefixAt = -Infinity;

/** Se llama al pulsar «g»: la letra que siga es navegación, no el atajo suelto de la página. */
export function markGoPrefix(): void {
  goPrefixAt = performance.now();
}

const NAV_CODES = new Set(NAV_HOTKEYS.map((def) => `Key${def.display[1]}`));

/**
 * La tecla es la segunda de «g» + letra: solo las letras de navegación, dentro de la ventana de la
 * secuencia. Otra tecla tras una «g» suelta sigue disparando su atajo de página.
 */
export function continuesGoSequence(event: KeyboardEvent): boolean {
  return performance.now() - goPrefixAt < SEQUENCE_TIMEOUT_MS && NAV_CODES.has(event.code);
}

/** Etiqueta de Ctrl/⌘ + Enter en los botones de enviar (⌘ en Mac). */
export function submitShortcutLabel(): string {
  return `${displayKey("Mod")} + ↵`;
}
