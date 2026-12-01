import { Check, Layers, Lock } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { permissionsApi } from "../../api/permissions";
import { ApiError } from "../../api/client";
import { HeaderCounts } from "../../components/app/HeaderCounts";
import { ModuleHeader } from "../../components/app/ModuleHeader";
import { useReceipts } from "../../context/useReceipts";
import {
  useConfigNoticeReceipt,
  useLoadErrorReceipt,
} from "../../hooks/useNoticeReceipts";
import { Button } from "../../components/ui/Button";
import { ColumnPicker } from "../../components/ui/ColumnPicker";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { Modal } from "../../components/ui/Modal";
import { EmptyResult } from "../../components/ui/EmptyResult";
import { ClearFiltersButton, FilterDropdown } from "../../components/ui/FilterDropdown";
import { HeaderTag } from "../../components/ui/HeaderTag";
import { SearchInput } from "../../components/ui/SearchInput";
import { Spinner } from "../../components/ui/Spinner";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useIsMobile } from "../../hooks/useIsMobile";
import { usePermissions } from "../../hooks/usePermissions";
import { useUrlState } from "../../hooks/useUrlState";
import { DEFAULT_PERMISSION_GROUPS, flattenPermissions } from "../../lib/permissionCatalog";
import type { PermissionKey, PermissionMatrixResponse } from "../../types/permissions";
import { PermissionMatrix } from "./PermissionMatrix";

type ChipKey = "todos" | "sinAsignar" | "conCambios";

/*
 * Parametros propios de la matriz. Vive dentro de /roles?tab=permisos, cuyo
 * listado ya ocupa `q` y `estado`: compartirlos haria que una pestaña filtrara
 * con la busqueda de la otra. «Con cambios» no se restaura desde la URL: los
 * cambios sin guardar no sobreviven a una recarga.
 */
const CHIPS_FROM_URL: readonly ChipKey[] = ["todos", "sinAsignar"];

const TICKETS_READ_ALL_LABEL =
  DEFAULT_PERMISSION_GROUPS.flatMap((group) => group.permissions).find((p) => p.key === "tickets.read_all")
    ?.label ?? "Ver los tickets de todos los departamentos";

const PERMISSION_SCOPE_NOTE = `Un permiso concede la acción, pero solo sobre los recursos de los departamentos donde esa persona tiene el rol que lo otorga. La única excepción es «${TICKETS_READ_ALL_LABEL}», pensada para supervisión: amplía la lectura de tickets y tareas a todos los departamentos sin conceder escritura. Dentro de la matriz se navega con las flechas del teclado.`;

/** Concesiones de un rol, siempre como lista nueva: nunca se muta el estado. */
function withPermission(current: PermissionKey[], key: PermissionKey) {
  return current.includes(key) ? current : [...current, key];
}

function withoutPermission(current: PermissionKey[], key: PermissionKey) {
  return current.filter((value) => value !== key);
}

export interface PermissionsViewProps {
  headerExtra?: React.ReactNode;
  /** Rendered right under the header, e.g. the host page's phone tab rail. */
  belowHeader?: React.ReactNode;
  title?: string;
  onMatrixLoaded?: (matrix: PermissionMatrixResponse) => void;
}

export function PermissionsView({
  headerExtra,
  belowHeader,
  title,
  onMatrixLoaded,
}: PermissionsViewProps = {}) {
  const [matrix, setMatrix] = useState<PermissionMatrixResponse | null>(null);
  const [grants, setGrants] = useState<Record<number, PermissionKey[]>>({});
  const [original, setOriginal] = useState<Record<number, PermissionKey[]>>({});
  const [visibleRoles, setVisibleRoles] = useState<string[]>([]);

  const [search, setSearch] = useUrlState<string>("permiso", "");
  const [module, setModule] = useUrlState<string>("modulo", "todos");
  const [chip, setChip] = useUrlState<ChipKey>("filtro", "todos", CHIPS_FROM_URL);

  const [isSaving, setIsSaving] = useState(false);
  /** Relectura de la matriz sobre una pagina ya pintada: se atenua, no se vacia. */
  const [isRefetching, setIsRefetching] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);
  const [scopeNoteOpen, setScopeNoteOpen] = useState(false);

  const debouncedSearch = useDebouncedValue(search).trim().toLowerCase();
  const phone = useIsMobile(639);

  // Sin roles.write la matriz sigue siendo util para consultar la politica: se
  // muestra entera, pero las celdas no se tocan y no hay nada que guardar.
  const { canShared, rolesManagedByParent } = usePermissions();
  const canWrite = canShared("roles.write") && !rolesManagedByParent;
  const receipts = useReceipts();

  /**
   * Carga inicial y reintento comparten camino. Si falla no queda nada pintado,
   * asi que el aviso tiene que traer la salida: sin reintento la unica forma de
   * recuperarse era recargar la pagina entera.
   */
  // No fija estado de forma sincrona: al montar eso era un render extra antes
  // de la primera pintura. `isRefetching` arranca en true y lo apaga el efecto
  // que recibe la carga (éxito o error); quien reintenta lo vuelve a encender
  // desde su propio manejador.
  const queryClient = useQueryClient();
  const matrixQuery = useQuery({
    queryKey: ["permissions", "matrix"],
    queryFn: () => permissionsApi.matrix(),
  });

  /*
   * La matriz se edita en local (grants/original), asi que la respuesta solo se
   * copia al terminar una carga pedida --el montaje o un reintento--, nunca en
   * una relectura cualquiera: asi no se pisan cambios sin guardar. Tampoco se
   * pinta lo que hubiera en cache: se espera la lectura fresca, como antes.
   */
  const loadPending = useRef(true);
  const { refetch: refetchMatrix } = matrixQuery;
  const load = useCallback(() => {
    loadPending.current = true;
    void refetchMatrix();
  }, [refetchMatrix]);

  useEffect(() => {
    if (!loadPending.current || matrixQuery.isFetching) return;
    if (matrixQuery.isError) {
      loadPending.current = false;
      setError("No se pudo cargar el catálogo de permisos. Vuelve a intentarlo.");
      setIsRefetching(false);
      return;
    }
    const data = matrixQuery.data;
    if (!matrixQuery.isSuccess || !data) return;
    loadPending.current = false;
    setMatrix(data);
    setGrants(data.grants);
    setOriginal(data.grants);
    setVisibleRoles(data.roles.map((role) => String(role.id)));
    onMatrixLoaded?.(data);
    setIsRefetching(false);
  }, [matrixQuery.isFetching, matrixQuery.isError, matrixQuery.isSuccess, matrixQuery.data, onMatrixLoaded]);

  useLoadErrorReceipt(error, "permissions-matrix", load);
  useConfigNoticeReceipt(
    matrix !== null && !canWrite,
    "permissions-read-only",
    rolesManagedByParent ? "Administrado por RD" : "Modo consulta",
    rolesManagedByParent
      ? "Los roles y permisos los administra República Dominicana; aquí puedes consultarlos."
      : "Para cambiar los permisos de un rol necesitas el permiso roles.write.",
  );

  const catalog = useMemo(() => (matrix ? flattenPermissions(matrix.groups) : []), [matrix]);
  const editableRoles = useMemo(
    // Editable = no es del sistema. `grantsAll` solo dice que su lista cubre el
    // catalogo entero, que es un hecho distinto y no impide editarla.
    () => (matrix?.roles ?? []).filter((role) => !role.isSystem),
    [matrix],
  );

  /** Permisos que hoy no concede ningún rol editable. */
  const unassigned = useMemo(() => {
    const assigned = new Set(editableRoles.flatMap((role) => grants[role.id] ?? []));
    return new Set(catalog.map(({ permission }) => permission.key).filter((key) => !assigned.has(key)));
  }, [catalog, editableRoles, grants]);

  /**
   * Un solo recorrido para las dos lecturas del mismo hecho: qué permisos
   * cambiaron (`keys`, para el filtro «Con cambios») y cuántas celdas lo
   * hicieron (`cells`, para el contador del botón). Antes eran dos memos con
   * el bucle repetido palabra por palabra.
   */
  const { dirtyKeys, dirtyCells } = useMemo(() => {
    const keys = new Set<PermissionKey>();
    let cells = 0;
    for (const role of editableRoles) {
      const before = new Set(original[role.id] ?? []);
      const after = new Set(grants[role.id] ?? []);
      for (const key of new Set([...before, ...after])) {
        if (before.has(key) !== after.has(key)) {
          keys.add(key);
          cells += 1;
        }
      }
    }
    return { dirtyKeys: keys, dirtyCells: cells };
  }, [editableRoles, grants, original]);

  const counts = {
    todos: catalog.length,
    sinAsignar: unassigned.size,
    conCambios: dirtyKeys.size,
  };

  /**
   * Conceder escritura arrastra su lectura, y quitar la lectura se lleva todo lo
   * que depende de ella: un rol que puede crear clientes y no puede verlos no es
   * una política, es un descuido que el servidor rechazaría después.
   */
  function toggle(roleId: number, key: PermissionKey) {
    if (!matrix) return;

    setGrants((previous) => {
      const current = previous[roleId] ?? [];
      const permission = catalog.find((entry) => entry.permission.key === key)?.permission;
      const granting = !current.includes(key);

      let next = granting ? withPermission(current, key) : withoutPermission(current, key);

      if (granting && permission?.requires) {
        next = withPermission(next, permission.requires);
      }

      if (!granting) {
        const dependents = catalog
          .filter((entry) => entry.permission.requires === key)
          .map((entry) => entry.permission.key);
        next = next.filter((value) => !dependents.includes(value));
      }

      return { ...previous, [roleId]: next };
    });
  }

  /**
   * La matriz se guarda entera en una sola peticion: POST /api/permissions/matrix
   * aplica todos los roles cambiados dentro de la misma transaccion. Antes se
   * mandaba un PUT por rol y un fallo a mitad dejaba media politica aplicada,
   * que es justo lo que una matriz de permisos no puede permitirse.
   *
   * Al ser todo o nada ya no hay fallo parcial que enumerar: si la peticion
   * falla no se guardo nada y basta un unico aviso con el motivo del servidor.
   */
  async function save() {
    setIsSaving(true);
    setError(null);
    try {
      const changedRoles = editableRoles.filter((role) => {
        const before = new Set(original[role.id] ?? []);
        const after = new Set(grants[role.id] ?? []);
        return before.size !== after.size || [...before].some((key) => !after.has(key));
      });

      if (changedRoles.length === 0) return;

      await permissionsApi.save({
        roles: changedRoles.map((role) => ({
          roleId: role.id,
          permissions: grants[role.id] ?? [],
        })),
      });

      // La relectura ya no forma parte del guardado: si falla, los permisos
      // estan guardados igual y decir «no se pudieron guardar» seria mentir.
      try {
        await refreshAfterSave();
      } catch {
        setError("Se guardaron los permisos, pero no se pudo releer la matriz. Recarga la página.");
      }

      // Con el filtro «Con cambios» puesto, guardar vacia el listado: ya no hay
      // ningun permiso cambiado que mostrar. Se vuelve a «Todos» para que el
      // acuse de guardado no llegue junto a una pagina en blanco.
      if (chip === "conCambios") setChip("todos");
      receipts.done({ action: "permissions-save", title: "Cambios guardados" });
    } catch (err) {
      setError(
        err instanceof ApiError
          ? `${err.message} Vuelve a intentarlo.`
          : "No se pudieron guardar los permisos. Vuelve a intentarlo.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  /**
   * Relee la matriz y reconcilia lo que depende de la lista de roles: un rol
   * creado o borrado en el servidor dejaba la columna fuera de la vista o un id
   * fantasma en el selector de columnas.
   */
  async function refreshAfterSave() {
    setIsRefetching(true);
    try {
      // Lectura directa: si falla, lo dice el guardado, y la consulta no queda en error.
      const fresh = await permissionsApi.matrix();
      queryClient.setQueryData(["permissions", "matrix"], fresh);
      const freshIds = fresh.roles.map((role) => String(role.id));
      setMatrix(fresh);
      setGrants(fresh.grants);
      setOriginal(fresh.grants);
      onMatrixLoaded?.(fresh);
      setVisibleRoles((previous) => {
        const kept = freshIds.filter((id) => previous.includes(id));
        const added = freshIds.filter((id) => !previous.includes(id));
        // Un rol nuevo entra visible; uno que ya no existe se cae.
        return kept.length + added.length === 0 ? freshIds : [...kept, ...added];
      });
    } finally {
      setIsRefetching(false);
    }
  }

  function discard() {
    setGrants(original);
  }

  const groups = useMemo(() => {
    if (!matrix) return [];

    return matrix.groups
      .filter((group) => module === "todos" || group.module === module)
      .map((group) => ({
        ...group,
        permissions: group.permissions.filter((permission) => {
          const matchesSearch =
            debouncedSearch === "" ||
            permission.label.toLowerCase().includes(debouncedSearch) ||
            permission.key.toLowerCase().includes(debouncedSearch);

          const matchesChip =
            chip === "todos" ||
            (chip === "sinAsignar" && unassigned.has(permission.key)) ||
            (chip === "conCambios" && dirtyKeys.has(permission.key));

          return matchesSearch && matchesChip;
        }),
      }))
      .filter((group) => group.permissions.length > 0);
  }, [matrix, module, debouncedSearch, chip, unassigned, dirtyKeys]);

  const roles = useMemo(
    () => (matrix?.roles ?? []).filter((role) => visibleRoles.includes(String(role.id))),
    [matrix, visibleRoles],
  );

  /** Roles que la matriz puede comparar de verdad: los que se pueden editar. */
  const comparableRoles = editableRoles.length;

  const isEmpty = matrix !== null && groups.length === 0;
  /** Catalogo vacio y filtro vacio no son el mismo vacio y no se dicen igual. */
  const catalogIsEmpty = catalog.length === 0;
  const unfiltered = chip === "todos" && module === "todos" && debouncedSearch === "";

  const moduleOptions = [
    { value: "todos", label: "Todos los módulos" },
    ...(matrix?.groups ?? []).map((group) => ({ value: group.module, label: group.module })),
  ];
  const roleColumns = (matrix?.roles ?? []).map((role) => ({ id: String(role.id), label: role.name }));

  // Una columna de permisos sin ningun rol enfrente no cruza nada: se
  // conserva siempre al menos un rol a la vista.
  function pickRoles(next: string[]) {
    if (next.length === 0) return;
    setVisibleRoles(next);
  }

  function clearFilters() {
    setSearch("");
    setModule("todos");
    setChip("todos");
  }

  /*
   * The count tags. On phones they leave the title row --a 56 px row cannot
   * hold a title and three tags at 390 px-- and drop below it finger-sized,
   * the way the Roles tab shows its own.
   */
  function renderTags(touch: boolean) {
    const touchClass = touch ? "!h-8 !px-3 !text-[12.5px]" : undefined;
    return (
      <>
        <HeaderTag
          label={catalog.length === 1 ? "permiso" : "permisos"}
          count={counts.todos}
          active={chip === "todos"}
          onClick={() => setChip("todos")}
          tone="neutral"
          title="Mostrar todos los permisos"
          className={touchClass}
        />
        <HeaderTag
          label="sin asignar"
          count={counts.sinAsignar}
          active={chip === "sinAsignar"}
          onClick={() => setChip("sinAsignar")}
          tone={counts.sinAsignar > 0 ? "amber" : "neutral"}
          dot={counts.sinAsignar > 0}
          title="Filtrar por permisos no asignados a ningún rol"
          className={touchClass}
        />
        <HeaderTag
          label="con cambios"
          count={counts.conCambios}
          active={chip === "conCambios"}
          onClick={() => setChip("conCambios")}
          tone={counts.conCambios > 0 ? "blue" : "neutral"}
          dot={counts.conCambios > 0}
          title="Filtrar por permisos modificados sin guardar"
          className={touchClass}
        />
      </>
    );
  }

  const isDirty = canWrite && dirtyCells > 0;
  const saveLabel = `Guardar ${dirtyCells} ${dirtyCells === 1 ? "cambio" : "cambios"}`;

  return (
    /* On phones the whole view scrolls vertically and the matrix keeps its own
       two-axis window; the bottom bar sticks to this scroller. */
    <div className={`flex min-h-0 flex-1 flex-col ${phone ? "-mx-3 overflow-y-auto px-3" : ""}`}>
      <ModuleHeader
        title={title ?? "Permisos"}
        // Phones: the page claims the menu toggle like the Roles tab does, so the global strip goes away.
        navToggle={phone}
        summary={
          phone ? undefined : (
            <HeaderCounts counts={matrix} loadingLabel="Cargando el catálogo de permisos…">
              {() => renderTags(false)}
            </HeaderCounts>
          )
        }
        action={
          <div className="flex items-center gap-2">
            {headerExtra}
            {isDirty && !phone && (
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setConfirmingDiscard(true)}
                  disabled={isSaving}
                >
                  Descartar
                </Button>
                <Button size="sm" onClick={save} isLoading={isSaving}>
                  {saveLabel}
                </Button>
              </div>
            )}
          </div>
        }
      />

      {belowHeader}

      {phone && (
        <div className="mb-3">
          {matrix === null ? (
            <span className="inline-flex items-center gap-1.5 text-[12px] text-faint">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-zinc-300" />
              Cargando el catálogo de permisos…
            </span>
          ) : (
            <div className="flex flex-wrap items-center gap-2 tabular-nums">{renderTags(true)}</div>
          )}
        </div>
      )}

      {phone ? (
        <div className="mb-3 flex flex-col gap-2">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Buscar permiso…"
            className="w-full"
            inputClassName="max-sm:h-10 max-sm:text-base"
          />
          <div className="grid grid-cols-2 gap-2">
            <FilterDropdown
              triggerLabel={module === "todos" ? "Módulo" : undefined}
              title="Seleccionar módulo"
              aria-label="Filtrar por módulo"
              value={module}
              onChange={setModule}
              searchable
              searchPlaceholder="Buscar módulo…"
              block
              defaultIcon={<Layers className="h-3.5 w-3.5 text-zinc-500" />}
              options={moduleOptions}
            />
            {/* ColumnPicker has no width prop: its trigger is stretched from here. */}
            <div className="flex min-w-0 [&>button]:h-10 [&>button]:w-full [&>button]:justify-center">
              <ColumnPicker
                columns={roleColumns}
                visible={visibleRoles}
                onChange={pickRoles}
                label="Mostrar roles"
              />
            </div>
          </div>
          {(search || module !== "todos") && (
            <div className="flex [&>button]:h-10 [&>button]:w-full [&>button]:justify-center">
              <ClearFiltersButton
                onClick={() => {
                  setSearch("");
                  setModule("todos");
                }}
              />
            </div>
          )}
        </div>
      ) : (
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Buscar permiso…"
            className="w-full sm:w-[240px]"
          />

          <FilterDropdown
            triggerLabel={module === "todos" ? "Módulo" : undefined}
            title="Seleccionar módulo"
            aria-label="Filtrar por módulo"
            value={module}
            onChange={setModule}
            searchable
            searchPlaceholder="Buscar módulo…"
            defaultIcon={<Layers className="h-3.5 w-3.5 text-zinc-500" />}
            options={moduleOptions}
          />

          {(search || module !== "todos") && (
            <ClearFiltersButton
              onClick={() => {
                setSearch("");
                setModule("todos");
              }}
            />
          )}
        </div>

        <ColumnPicker
          columns={roleColumns}
          visible={visibleRoles}
          onChange={pickRoles}
          label="Mostrar roles"
        />
      </div>
      )}

      {/* La matriz es la unica pantalla del panel que vivia a la intemperie: la
          cabecera blanca, las bandas de modulo grises y las filas blancas se
          apilaban sin nada que las contuviera, asi que se leian como tres capas
          sueltas en vez de como una tabla. Aca va la misma superficie que usa
          cada listado —borde, radio y sombra— construida a mano y no con
          `ListPanel`, porque la rejilla trae su propio desbordamiento en dos ejes
          con cabecera y columna congeladas, y meterla dentro de otro contenedor
          con scroll despega justamente eso. */}
      <section
        className={`flex flex-col overflow-hidden rounded-card border border-line bg-white shadow-card ${
          phone ? "flex-none" : "min-h-0 flex-1"
        }`}
      >
      <div className={`flex min-h-0 flex-1 flex-col pt-3 ${phone ? "px-3" : "px-4"}`}>
      <p className="mb-3 shrink-0 text-[12.5px] leading-relaxed text-subtle">
        Las capacidades de tickets, tareas y formularios se configuran <span className="font-medium text-zinc-800">solo aquí</span>.
        Los cambios se aplican a cada rol y al personal cuando renueva sesión; no hace falta desplegar código.
      </p>

      {matrix === null ? (
        // Con un error de carga no queda nada que esperar: el aviso de arriba ya
        // trae el reintento, y una rueda eterna bajo el aviso mentia.
        error === null && (
          <div className="flex justify-center py-16">
            <Spinner />
          </div>
        )
      ) : isEmpty ? (
        catalogIsEmpty || unfiltered ? (
          <p className="py-14 text-center text-[13.5px] text-faint">
            Todavía no hay permisos en el catálogo.
          </p>
        ) : (
          <EmptyResult
            message="Ningún permiso coincide con este filtro o búsqueda."
            onClear={clearFilters}
          />
        )
      ) : (
        <div
          className={`flex flex-col transition-opacity ${
            // Phones: a window close to the screen height, reached by scrolling the page past the chrome.
            phone ? "h-[max(320px,calc(100dvh-15rem))] flex-none" : "min-h-[min(420px,calc(100vh-18rem))] flex-1"
          } ${isRefetching ? "opacity-60" : ""}`}
        >
          {/* Con una sola columna esto no es una tabulacion cruzada, y la
              pantalla se lee como si estuviera rota: media hoja en blanco al
              lado de una columna sola. Decirlo es mas honesto que dejar que
              la persona lo interprete —y es donde de verdad esta la salida. */}
          {comparableRoles < 2 && (
            <p className="mb-3 border-l-2 border-line-strong bg-canvas px-3.5 py-2.5 text-[12.5px] leading-relaxed text-subtle">
              {comparableRoles === 0
                ? "No hay ningún rol editable todavía. La matriz compara lo que concede cada rol, así que necesita al menos uno."
                : "Solo hay un rol editable. La matriz sirve para comparar lo que concede cada uno, y con una sola columna no hay nada contra qué comparar."}{" "}
              <Link to="/roles" className="font-medium text-brand-red-dark underline">
                Crear otro rol
              </Link>
              .
            </p>
          )}

          <PermissionMatrix
            groups={groups}
            roles={roles}
            grants={grants}
            original={original}
            onToggle={toggle}
            readOnly={!canWrite}
          />
        </div>
      )}
      </div>

      {/* Leyenda: hasta ahora el punto ambar, el candado y el anillo de cambio
          no se explicaban en ninguna parte visible de la pantalla. Un simbolo
          que hay que adivinar no informa, decora. */}
      <div className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-2 border-t border-line px-4 py-2.5">
        <span className="flex items-center gap-1.5 text-[11.5px] text-faint">
          <span aria-hidden className="inline-flex h-4 w-4 items-center justify-center rounded-edge bg-brand-red/10 text-brand-red">
            <Check className="h-3 w-3" strokeWidth={3} />
          </span>
          Concede
        </span>
        <span className="flex items-center gap-1.5 text-[11.5px] text-faint">
          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-warn" />
          Ningún rol lo concede
        </span>
        <span className="flex items-center gap-1.5 text-[11.5px] text-faint">
          <span aria-hidden className="inline-flex h-4 w-4 items-center justify-center rounded-edge ring-2 ring-inset ring-warn/45" />
          Sin guardar
        </span>
        <span className="flex items-center gap-1.5 text-[11.5px] text-faint">
          <Lock aria-hidden className="h-3 w-3" />
          Rol del sistema
        </span>

        {/* El guardado vivia arriba del todo y apagado: ocupaba el mejor sitio de
            la pantalla para no decir nada durante el 95 % del tiempo. Aparece
            cuando hay algo que guardar, al pie de lo que se estuvo tocando. */}
        {isDirty && !phone && (
          <span className="ml-auto flex items-center gap-2">
            <span className="text-[12px] font-medium tabular-nums text-ink">
              {dirtyCells} sin guardar
            </span>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setConfirmingDiscard(true)}
              disabled={isSaving}
            >
              Descartar
            </Button>
            <Button size="sm" onClick={save} isLoading={isSaving}>
              Guardar
            </Button>
          </span>
        )}
      </div>
      </section>

      <button
        type="button"
        onClick={() => setScopeNoteOpen(true)}
        className="mt-3 block w-full min-w-0 truncate text-left text-[12px] text-faint underline-offset-2 transition-colors hover:text-subtle hover:underline"
        title="Ver alcance de los permisos"
      >
        {PERMISSION_SCOPE_NOTE}
      </button>

      {/* Phones: the save pair leaves the cramped header for a bar pinned to
          the bottom of the scroller, at thumb reach, only while something is dirty. */}
      {phone && isDirty && (
        <div className="sticky bottom-0 z-50 -mx-3 mt-auto flex shrink-0 items-center gap-2 border-t border-line bg-white/95 px-3 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] backdrop-blur-sm">
          <Button
            variant="secondary"
            onClick={() => setConfirmingDiscard(true)}
            disabled={isSaving}
            className="!h-11 flex-1"
          >
            Descartar
          </Button>
          <Button onClick={save} isLoading={isSaving} className="!h-11 flex-[2]">
            {saveLabel}
          </Button>
        </div>
      )}

      {scopeNoteOpen && (
        <Modal
          title="Alcance de los permisos"
          size="md"
          onClose={() => setScopeNoteOpen(false)}
          footer={
            <Button size="sm" onClick={() => setScopeNoteOpen(false)}>
              Entendido
            </Button>
          }
        >
          <p className="text-[13px] leading-relaxed text-subtle">
            Un permiso concede la acción, pero solo sobre los recursos de los departamentos donde esa
            persona tiene el rol que lo otorga. La única excepción es{" "}
            <span className="font-medium text-ink">«{TICKETS_READ_ALL_LABEL}»</span>, pensada para
            supervisión: amplía la lectura de tickets y tareas a todos los departamentos sin conceder escritura.
          </p>
          <p className="mt-3 text-[13px] leading-relaxed text-subtle">
            Dentro de la matriz se navega con las flechas del teclado.
          </p>
        </Modal>
      )}

      {confirmingDiscard && (
        <ConfirmDialog
          tone="warn"
          title="Descartar los cambios sin guardar"
          description={
            <>
              Se perderán {dirtyCells} {dirtyCells === 1 ? "cambio" : "cambios"} de la matriz y las
              celdas vuelven a como llegaron del servidor.
            </>
          }
          confirmLabel="Descartar cambios"
          cancelLabel="Seguir editando"
          onConfirm={discard}
          onClose={() => setConfirmingDiscard(false)}
        />
      )}
    </div>
  );
}

