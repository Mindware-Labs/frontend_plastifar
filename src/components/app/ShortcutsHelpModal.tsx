import { Modal } from "../ui/Modal";
import { KbdCombo } from "../ui/Kbd";
import { usePermissions } from "../../hooks/usePermissions";
import { HOTKEYS, HOTKEY_GROUP_ORDER, NAV_HOTKEYS, type HotkeyDef, type HotkeyGroup } from "../../lib/hotkeys";
import type { PermissionKey } from "../../lib/permissions";

/** Escape aparece una sola vez: cerrar diálogos y quitar selección son la misma tecla. */
const HIDDEN_FROM_HELP = new Set<HotkeyDef>([HOTKEYS.clearSelection]);

/** La navegación sin permiso no responde, así que tampoco se anuncia. */
function groupedHotkeys(can: (permission: PermissionKey) => boolean): Array<[HotkeyGroup, HotkeyDef[]]> {
  const nav = NAV_HOTKEYS.filter((def) => !def.permission || can(def.permission));
  const all: HotkeyDef[] = [...Object.values(HOTKEYS).filter((def) => !HIDDEN_FROM_HELP.has(def)), ...nav];
  return HOTKEY_GROUP_ORDER.map((group) => [group, all.filter((def) => def.group === group)] as [HotkeyGroup, HotkeyDef[]]).filter(
    ([, defs]) => defs.length > 0,
  );
}

/** Lista de atajos del panel, abierta con «?». Sale del mismo catálogo que registran los hooks. */
export function ShortcutsHelpModal({ onClose }: { onClose: () => void }) {
  const { can } = usePermissions();

  return (
    <Modal
      title="Atajos de teclado"
      eyebrow="Ayuda"
      description="Los atajos de una letra no responden mientras escribes en un campo."
      onClose={onClose}
      size="lg"
    >
      <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
        {groupedHotkeys(can).map(([group, defs]) => (
          <section key={group} aria-label={group}>
            <h3 className="mb-2 font-heading text-[10px] font-bold uppercase tracking-[0.1em] text-faint">{group}</h3>
            <ul className="space-y-1.5">
              {defs.map((def) => (
                <li key={`${def.group}-${def.keys}`} className="flex items-center justify-between gap-3 text-[12.5px] text-ink">
                  <span>{def.description}</span>
                  <KbdCombo keys={def.display} sequence={def.sequence} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Modal>
  );
}
