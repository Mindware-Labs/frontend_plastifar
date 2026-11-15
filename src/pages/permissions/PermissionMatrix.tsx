import { Check, Lock, Minus } from "lucide-react";
import { Fragment, useId, useMemo, useRef, useState } from "react";
import { Badge } from "../../components/ui/Badge";
import { Tooltip } from "../../components/ui/Tooltip";
import type { PermissionGroup, PermissionKey, RoleSummary } from "../../types/permissions";

/** RF-O5: lo que se le dice a quien pasa por una clave reservada. */
const RESERVED_EXPLANATION =
  "Esta función todavía no existe en el sistema. Puedes conceder el permiso por adelantado: no tendrá efecto hasta que se construya.";

interface PermissionMatrixProps {
  groups: PermissionGroup[];
  roles: RoleSummary[];
  /** Concesiones vigentes en pantalla, por id de rol. */
  grants: Record<number, PermissionKey[]>;
  /** Concesiones tal como llegaron del servidor, para senalar lo que cambio. */
  original: Record<number, PermissionKey[]>;
  onToggle: (roleId: number, key: PermissionKey) => void;
  readOnly?: boolean;
}

/**
 * Matriz de permisos: los permisos bajan por el eje vertical agrupados por
 * modulo, los roles cruzan por el horizontal. Se lee la politica entera de la
 * instalacion de una vez, que es lo que un listado por rol no permite.
 *
 * La primera columna y la cabecera quedan fijas: sin ellas, a la sexta columna
 * ya no se sabe que fila se esta marcando ni que rol es cada columna.
 */
export function PermissionMatrix({
  groups,
  roles,
  grants,
  original,
  onToggle,
  readOnly = false,
}: PermissionMatrixProps) {
  // Cruz de lectura: la fila y la columna del cursor se tinen a la vez.
  const [crosshair, setCrosshair] = useState<{ row: string | null; column: number | null }>({
    row: null,
    column: null,
  });

  /** Explicacion de la celda que se esta mirando; se lee bajo la rejilla. */
  const [hint, setHint] = useState<string | null>(null);
  const hintId = useId();

  // Orden plano de las filas visibles, para moverse con las flechas.
  const flat = useMemo(
    () => groups.flatMap((group) => group.permissions.map((permission) => permission.key)),
    [groups],
  );

  /**
   * Tabulador roving: la rejilla entera es una sola parada de tabulacion y por
   * dentro se navega con las flechas. Con una parada por celda, 16 permisos por
   * 6 roles obligan a 96 pulsaciones para cruzar la tabla.
   */
  const rowOf = useMemo(() => new Map(flat.map((key, index) => [key, index])), [flat]);

  const [cursor, setCursor] = useState({ row: 0, column: 0 });
  const cellRefs = useRef(new Map<string, HTMLButtonElement | null>());

  /**
   * Columnas por las que pasa el cursor de la rejilla. Solo queda fuera la del
   * rol que concede el catalogo entero y ademas no se edita: su celda es un
   * candado sin valor que leer. Un rol del sistema con lista parcial si es
   * alcanzable —sus celdas dicen algo, aunque no se puedan cambiar—, y el modo
   * consulta no quita ninguna: dejar de ser accionable no es dejar de ser
   * contenido, y sin paradas la matriz entera queda fuera del alcance del
   * teclado. Si todas quedaran fuera, se conserva la primera columna para que
   * la rejilla siga siendo legible.
   */
  const reachable = useMemo(() => {
    const columns = roles.reduce<number[]>((acc, role, index) => {
      if (!showsLock(role)) acc.push(index);
      return acc;
    }, []);
    if (columns.length > 0) return columns;
    return roles.length > 0 ? [0] : [];
  }, [roles]);

  const activeRow = Math.min(cursor.row, Math.max(flat.length - 1, 0));
  const activeColumn = reachable.includes(cursor.column) ? cursor.column : (reachable[0] ?? 0);

  function focusCell(row: number, column: number) {
    const nextRow = Math.min(Math.max(row, 0), flat.length - 1);
    setCursor({ row: nextRow, column });
    cellRefs.current.get(`${nextRow}:${column}`)?.focus();
  }

  /** Siguiente columna alcanzable en la direccion dada; la actual si no hay. */
  function nextColumn(from: number, step: number) {
    const position = reachable.indexOf(from);
    return reachable[position + step] ?? from;
  }

  function handleKeyDown(event: React.KeyboardEvent, row: number, column: number) {
    const moves: Record<string, [number, number]> = {
      ArrowDown: [row + 1, column],
      ArrowUp: [row - 1, column],
      ArrowRight: [row, nextColumn(column, 1)],
      ArrowLeft: [row, nextColumn(column, -1)],
      Home: [row, reachable[0] ?? column],
      End: [row, reachable[reachable.length - 1] ?? column],
    };

    const next = moves[event.key];
    if (!next) return;

    event.preventDefault();
    focusCell(next[0], next[1]);
  }

  /**
   * Dos hechos distintos que la matriz llego a colapsar en uno solo:
   *
   * - `isSystem` dice que la lista del rol no se edita (seccion 6.3 regla 4).
   * - `grantsAll` dice que el rol concede el catalogo completo, y lo calcula el
   *   servidor a partir de su lista, no de si es del sistema.
   *
   * Pintarlos juntos hacia que todo rol del sistema anunciara «todo el catalogo»
   * y escondiera detras de un candado los permisos que de verdad concede.
   */
  function isLocked(role: RoleSummary) {
    return role.isSystem;
  }

  /**
   * El candado sustituye al valor solo cuando no hay valor que leer: el rol lo
   * concede todo y ademas no se edita. Un rol del sistema con lista parcial
   * pinta su check o su guion como cualquier otro; que no sea editable se dice
   * con el cursor, el `aria-disabled` y la explicacion bajo la rejilla.
   */
  function showsLock(role: RoleSummary) {
    return role.grantsAll && isLocked(role);
  }

  function isGranted(role: RoleSummary, key: PermissionKey) {
    return (grants[role.id] ?? []).includes(key);
  }

  function hasChanged(role: RoleSummary, key: PermissionKey) {
    if (isLocked(role)) return false;
    return (grants[role.id] ?? []).includes(key) !== (original[role.id] ?? []).includes(key);
  }

  /** Que hace —o por que no hace nada— la celda que se esta mirando. */
  function explain(role: RoleSummary, granted: boolean, reserved: boolean) {
    if (showsLock(role)) return "Concede el catálogo completo y no se edita: es un rol del sistema";
    if (isLocked(role)) return "Es un rol del sistema: su lista de permisos no se edita";
    if (readOnly) return "Modo consulta: para cambiar esta celda necesitas el permiso roles.write";
    if (reserved) {
      return granted
        ? "Quitar este permiso. Su función todavía no existe"
        : "Conceder por adelantado: su función todavía no existe y no tendrá efecto hasta entonces";
    }
    return granted ? "Quitar este permiso" : "Conceder este permiso";
  }

  // La columna del permiso se congela a la izquierda y la cabecera arriba; para
  // que la cabecera se pegue de verdad, el scroll vertical vive en este bloque.
  const roleCount = roles.length;
  /** Pocos roles: reparten el ancho de la tarjeta; muchos: ancho fijo y scroll horizontal. */
  const fluidRoles = roleCount > 0 && roleCount <= 10;
  const permissionColWidth = roleCount <= 4 ? 248 : roleCount <= 8 ? 272 : 256;
  const permissionCol = fluidRoles
    ? "sticky left-0 pr-4 sm:pr-5"
    : roleCount <= 4
      ? "sticky left-0 w-[220px] min-w-[220px] pr-4 sm:w-[260px] sm:min-w-[260px] sm:pr-5"
      : roleCount <= 8
        ? "sticky left-0 w-[210px] min-w-[210px] pr-4 sm:w-[300px] sm:min-w-[300px] sm:pr-5"
        : "sticky left-0 w-[200px] min-w-[200px] pr-3 sm:w-[260px] sm:min-w-[260px] sm:pr-4";
  const roleCol =
    roleCount <= 3
      ? "w-[118px] min-w-[118px]"
      : roleCount <= 6
        ? "w-[104px] min-w-[104px]"
        : roleCount <= 10
          ? "w-[92px] min-w-[92px]"
          : "w-[84px] min-w-[84px]";
  const roleHeaderClass = fluidRoles
    ? "sticky top-0 z-20 border-b border-line px-2 py-2.5 align-bottom transition-colors"
    : `sticky top-0 z-20 ${roleCol} border-b border-line px-1.5 py-2.5 align-bottom transition-colors`;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        /* La ventana con alto tope y cabecera fija solo a partir de sm: en 390 px
           la fila de criterios ocupa cuatro lineas, el tope dejaba el borde
           inferior del bloque fuera de pantalla y obligaba a desplazar la pagina
           para llegar a una caja que a su vez se desplaza en dos ejes. Ademas ahi
           solo se ve una columna de roles, asi que congelar la cabecera no paga.

           La caja es enfocable: quien no navega con las flechas de la rejilla
           necesita poder desplazar su propio desbordamiento con el teclado. */
        role="group"
        aria-label="Matriz de permisos por rol"
        tabIndex={0}
        className={`min-h-0 flex-1 outline-none focus-visible:ring-3 focus-visible:ring-brand-red/20 ${
          fluidRoles ? "overflow-x-hidden overflow-y-auto" : "overflow-auto"
        }`}
        onBlur={(event) => {
          // Al salir de la rejilla con el teclado, la cruz no puede quedarse encendida.
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setCrosshair({ row: null, column: null });
            setHint(null);
          }
        }}
        onMouseLeave={() => setHint(null)}
      >
        <table
          className={`border-collapse text-left ${fluidRoles ? "w-full table-fixed" : "w-max max-w-full"}`}
        >
          {fluidRoles && (
            <colgroup>
              <col style={{ width: permissionColWidth }} />
              {roles.map((role) => (
                <col key={role.id} />
              ))}
            </colgroup>
          )}
          <thead>
            <tr>
              <th
                scope="col"
                className={`${permissionCol} sticky top-0 z-30 border-b border-line bg-white py-2.5
                  text-left font-heading text-[11px] font-semibold uppercase tracking-[0.08em] text-faint`}
              >
                Permiso
              </th>

              {roles.map((role) => {
                const isColumnActive = crosshair.column === role.id;

                return (
                  <th
                    key={role.id}
                    scope="col"
                    onMouseEnter={() => setCrosshair((state) => ({ ...state, column: role.id }))}
                    className={`${roleHeaderClass} ${isColumnActive ? "bg-canvas" : "bg-white"}`}
                  >
                    <span className="flex flex-col items-center gap-1 text-center">
                      {/* Regla de la versalita: toda cabecera de columna del panel
                          va en «faint». Un rol inactivo lo dice con su subtitulo,
                          no con un segundo color de cabecera. */}
                      <span className="font-heading text-[11px] font-semibold uppercase leading-tight tracking-[0.08em] text-faint">
                        {role.name}
                      </span>
                      <span className="text-[11px] font-normal normal-case tracking-normal text-faint">
                        {/* Lo que se anuncia aqui es el alcance real del rol
                            (`grantsAll`), no si se puede editar: un rol del
                            sistema con lista parcial decia «todo el catálogo»
                            y concedia tres permisos. */}
                        {role.grantsAll
                          ? "todo el catálogo"
                          : role.isActive
                            ? `${role.assignedStaff} ${role.assignedStaff === 1 ? "persona" : "personas"}${
                                role.assignedStaffElsewhere ? ` · ${role.assignedStaffElsewhere} de otras regiones` : ""
                              }`
                            : "inactivo"}
                      </span>
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody onMouseLeave={() => setCrosshair({ row: null, column: null })}>
            {groups.map((group) => (
              <Fragment key={group.module}>
                <tr>
                  {/* La celda ocupa todo el ancho y quien se congela es el rotulo
                      de dentro: una celda fija que abarca la tabla entera no fija
                      nada, y al desplazar en horizontal el nombre del modulo se
                      iba mientras sus permisos se quedaban. */}
                  <th
                    scope="colgroup"
                    colSpan={roles.length + 1}
                    className="scroll-mt-3 bg-canvas px-0 py-1.5 text-left"
                  >
                    <span className="sticky left-0 inline-block font-heading text-[11px] font-semibold uppercase tracking-[0.08em] text-faint">
                      {group.module}
                    </span>
                  </th>
                </tr>

                {group.permissions.map((permission) => {
                  const row = rowOf.get(permission.key) ?? 0;
                  const isRowActive = crosshair.row === permission.key;
                  // Quien concede el catalogo entero no cuenta: si contara, ningun
                  // permiso quedaria nunca «sin asignar» y el aviso no diria nada.
                  // Los demas roles del sistema si cuentan —conceden de verdad—, y
                  // excluirlos marcaba «sin asignar» un permiso ya otorgado.
                  const grantedBy = roles.filter(
                    (role) => !role.grantsAll && isGranted(role, permission.key),
                  ).length;

                  return (
                    <tr
                      key={permission.key}
                      onMouseEnter={() =>
                        setCrosshair((state) => ({ ...state, row: permission.key }))
                      }
                      className="border-b border-line-soft last:border-0"
                    >
                      <th
                        scope="row"
                        className={`${permissionCol} z-10 py-2 text-left align-middle font-normal transition-colors
                          ${isRowActive ? "bg-canvas" : "bg-white"}`}
                      >
                        <span className="flex flex-col gap-0.5">
                          <span className="flex items-center gap-2">
                            <span className="text-[13px] font-medium leading-tight text-ink">
                              {permission.label}
                            </span>
                            {/* Un punto, no una pastilla. En una instalacion
                                recien montada casi todo esta sin asignar, y
                                dieciseis pastillas ambar seguidas dejan de
                                senalar la excepcion para volverse el fondo
                                —compitiendo ademas con el nombre del permiso,
                                que es lo que se viene a leer—. El punto se ve
                                al recorrer la columna y desaparece cuando ya
                                no aplica; el nombre accesible lo dice entero. */}
                            {grantedBy === 0 && (
                              <span
                                title="Ningún rol concede este permiso"
                                className="h-1.5 w-1.5 shrink-0 rounded-full bg-warn"
                              >
                                <span className="sr-only">Sin asignar</span>
                              </span>
                            )}
                            {/* RF-O5: la clave existe para cargar la matriz de la
                                fuente, pero ningún endpoint la comprueba. Se puede
                                conceder; la pastilla avisa de que aún no hace nada. */}
                            {permission.reserved && (
                              <Tooltip content={RESERVED_EXPLANATION}>
                                <Badge tone="slate">Función no disponible</Badge>
                              </Tooltip>
                            )}
                          </span>
                        </span>
                      </th>

                      {roles.map((role, column) => {
                        const granted = isGranted(role, permission.key);
                        const changed = hasChanged(role, permission.key);
                        const locked = isLocked(role) || readOnly;
                        const isColumnActive = crosshair.column === role.id;
                        const explanation = explain(role, granted, permission.reserved);
                        const describedBy = locked
                          ? `${hintId}-${role.id}-${permission.key}`
                          : undefined;

                        return (
                          <td
                            key={role.id}
                            onMouseEnter={() => {
                              setCrosshair({ row: permission.key, column: role.id });
                              setHint(explanation);
                            }}
                            className={`px-2 py-1 text-center transition-colors
                              ${isRowActive || isColumnActive ? "bg-canvas" : ""}`}
                          >
                            <button
                              ref={(node) => {
                                cellRefs.current.set(`${row}:${column}`, node);
                              }}
                              type="button"
                              role="switch"
                              aria-checked={granted}
                              aria-label={`${permission.label} · ${role.name}`}
                              aria-describedby={describedBy}
                              /* Sin `disabled`: un boton deshabilitado no se
                                 enfoca, y en modo consulta eso dejaba la rejilla
                                 —que es toda la pagina— fuera del teclado. */
                              aria-disabled={locked || undefined}
                              tabIndex={row === activeRow && column === activeColumn ? 0 : -1}
                              onKeyDown={(event) => handleKeyDown(event, row, column)}
                              onFocus={() => {
                                setCursor({ row, column });
                                setCrosshair({ row: permission.key, column: role.id });
                                setHint(explanation);
                              }}
                              onClick={() => {
                                if (locked) return;
                                onToggle(role.id, permission.key);
                              }}
                              /* EL «NO» NO ES UN OBJETO.
                                 Antes el guion vivia dentro de un cuadro con
                                 borde, igual que el check: dieciseis permisos
                                 por cinco roles son ochenta cajas identicas y
                                 unas setenta estaban vacias, asi que el ojo veia
                                 ochenta objetos y ninguna jerarquia. No habia
                                 forma de barrer la rejilla y ver DONDE se
                                 concede, que es lo unico que se viene a leer.
                                 Ahora solo el «si» lleva tinta y caja; el «no»
                                 es un guion sin caja en `text-faint`. Antes era
                                 un punto en `line-strong` (~1,2:1) que no se
                                 distinguia de una celda vacia. El patron de
                                 concesiones sigue saltando solo. */
                              className={`group inline-flex h-6 w-6 items-center justify-center rounded-edge
                                outline-none transition-[background-color,border-color,color]
                                focus-visible:ring-3 focus-visible:ring-brand-red/25
                                ${locked ? "cursor-not-allowed" : ""}
                                ${
                                  granted
                                    ? "border border-brand-red/35 bg-brand-red/8 text-brand-red"
                                    : `text-faint ${locked ? "" : "hover:bg-fill hover:text-subtle"}`
                                }
                                ${changed ? "ring-2 ring-inset ring-warn/45" : ""}`}
                            >
                              {showsLock(role) ? (
                                <Lock aria-hidden className="h-3 w-3" />
                              ) : granted ? (
                                <Check aria-hidden className="h-3.5 w-3.5" strokeWidth={2.75} />
                              ) : (
                                <Minus aria-hidden className="h-3 w-3" strokeWidth={2.25} />
                              )}
                            </button>

                            {describedBy && (
                              <span id={describedBy} className="sr-only">
                                {explanation}
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>

      {/* El motivo de cada celda vivia en un `title` nativo, que el teclado no
          alcanza. Aqui se lee al pasar el mouse y al enfocar, y quien usa lector
          de pantalla lo recibe por `aria-describedby` en las celdas bloqueadas. */}
      <p aria-hidden className="mt-2 min-h-[18px] text-[11.5px] leading-tight text-faint">
        {hint}
      </p>
    </div>
  );
}
