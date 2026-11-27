# Atajos de teclado

Los atajos usan [react-hotkeys-hook](https://react-hotkeys-hook.vercel.app/) 5.4. Dentro del panel, la lista se abre con `?` o desde el menú de la cuenta (abajo en la barra lateral) → «Atajos de teclado», que solo aparece en escritorio.

`Mod` es Ctrl en Windows y Linux y ⌘ en Mac.

## Lista

| Grupo | Atajo | Acción | Dónde |
|---|---|---|---|
| General | `?` | Ver los atajos | Todo el panel |
| General | `/` | Enfocar la búsqueda del listado | Pantallas con buscador |
| General | `Mod+B` | Contraer o expandir la barra lateral | Escritorio |
| Navegación | `G` y luego `D` `T` `A` `B` `C` `R` `I` `M` `H` `P` `E` `S` | Dashboard, Tickets, Tareas, Bandeja, Clientes, Reclamaciones, Discrepancias, Retiros, HCA, Colaboradores, Reportes, Configuración | Todo el panel, con el permiso del módulo |
| Formularios | `Mod+Enter` | Guardar o enviar; en los asistentes, avanzar de paso y guardar en el último | Todos los diálogos de formulario |
| Formularios | `Mod+S` | Guardar borrador (con su confirmación) | Reclamación, Discrepancia, Retiro, HCA |
| Formularios | `Esc` | Cerrar el diálogo de arriba | Todos los diálogos |
| Listados | `N` | Abrir el formulario de creación | Tickets, Tareas, Clientes, Colaboradores, Roles, Sedes, Departamentos, Motivos, Veredictos, Plantillas y los seis catálogos de Configuración |
| Listados | `Esc` | Quitar la selección de filas | Listados con selección |
| Bandeja | `J` / `K` | Conversación siguiente / anterior | Escritorio |
| Bandeja | `C` | Redactar correo nuevo | Con permiso de envío |
| Bandeja | `R` | Responder la conversación abierta | Escritorio |
| Ticket | `R` | Responder al cliente (pasa a Conversación) | Ficha del ticket |
| Ticket | `Shift+N` | Agregar nota interna | Ficha del ticket |
| Ticket | `S` | Cambiar el estado | Ficha del ticket |
| Ticket | `E` | Editar el ticket | Ficha del ticket abierto |

En los compositores (responder un correo o un ticket, notas de la bandeja, respuestas en hilos de notas), `Mod+Enter` responde solo si el foco está dentro del compositor. Así un `Mod+Enter` suelto en la página no envía nada.

## Reglas

- Los atajos de una letra no responden mientras se escribe en un campo o en el editor enriquecido.
- Con una capa abierta (diálogo, cajón, panel lateral o compositor de la pila `overlayStack`), los atajos de página y la navegación se apagan. `Esc` cierra solo la capa de arriba.
- `Mod+S` nunca abre el «Guardar página» del navegador mientras hay un formulario con borrador montado, aunque el atajo esté apagado (guardando, sin borrador) o haya una confirmación encima.
- La letra de navegación que sigue a `G` (con o sin Shift) no dispara el atajo suelto de la página. Por ejemplo, `G` y luego `C` va a Clientes y no redacta un correo. Otras teclas tras una `G` suelta funcionan normal.
- Las letras se comparan por tecla física, así que funcionan igual en el teclado de EE. UU. y en el latinoamericano. `?` y `/` se comparan por el carácter que producen, porque cambian de lugar según la distribución.
- Las pantallas guardadas por `KeepAliveOutlet` quedan dentro de `<Activity hidden>`. Ahí sus efectos se desmontan, así que sus atajos se apagan solos.

## Cómo agregar uno

1. Decláralo en `src/lib/hotkeys.ts`, en `HOTKEYS` o en `NAV_HOTKEYS`. Esa entrada es también lo que muestra la ayuda.
2. Regístralo con el hook que corresponda:
   - `useSubmitHotkey(onSubmit)` para Ctrl/⌘+Enter en un formulario. Devuelve la `ref` que se pone en el `<form>`. Si el elemento ya tiene una `ref`, pásala como `rootRef`. Usa `scope: "focus"` para los compositores en línea.
   - `usePageHotkey(HOTKEYS.x, callback, { enabled })` para atajos de pantalla. Ya trae los filtros de campo, capa abierta y prefijo `G`.
   - Para un atajo que el navegador también usa (como `Mod+S`), pasa `blockBrowserDefault: true` a `useSubmitHotkey`.
   - `useClearSelectionHotkey` para soltar una selección.
3. Si el atajo equivale a pulsar un botón que ya existe, márcalo con `data-hotkey="<nombre>"` y llama a `clickHotkeyTarget("<nombre>")`. El atajo hereda así el permiso y el estado deshabilitado del botón.

Los `Esc` propios de menús, selectores y popovers siguen nativos. Son el teclado interno de cada control, no atajos de la aplicación. La trampa de `Tab` de los diálogos también sigue nativa.
