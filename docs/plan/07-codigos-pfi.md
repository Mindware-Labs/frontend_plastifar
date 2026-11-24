# 07 · Módulo: Códigos PFI y descripción en inglés del maestro de productos

Panel interno Plastifar · Plan de construcción · 23 de noviembre de 2026

**Responsable:** Yordy Acosta  ·  **Prioridad:** independiente; amplía el catálogo del documento 00  ·  **Tablas nuevas:** ninguna; amplía `Product`

**Rama:** `features/productos-codigo-pfi` en `frontend_plastifar` y en `backend_plastifar`.

> **Estado (23 de noviembre de 2026):** construido en backend y frontend y fusionado en `main` de los dos
> repositorios. La migración `AddProductPfiAndEnglishName` la aplicó el pre-deploy de Railway en la base
> de **desarrollo**, y el maestro se cargó ahí desde Configuración › Productos: 1 083 creados y 3
> rechazados (las notas). Pendiente: la misma carga en producción cuando se despliegue, el resto de la
> prueba manual y las preguntas de la sección 8.

Marcas usadas: **[Fuente]**, **[Propuesta]**, **[Abierta]**. Ver [README](README.md), sección 2.

## 1. Situación y objetivo

Plastifar envió el maestro de productos terminados actualizado
(`Master Productos Terminados - Codigos PF y PFI.xlsx`, 23 de noviembre de 2026) con la correspondencia entre
dos codificaciones:

- **PF**: código de siempre, válido para el mercado local y el internacional.
- **PFI**: código alterno, solo para el mercado internacional. Hoy solo lo tienen los 18 productos de aluminio.

El catálogo del documento 00 guarda un único código (`Product.Code`) y la descripción en español. Este módulo
añade el código PFI y la descripción en inglés, los carga desde el maestro y permite encontrar un producto por
cualquiera de los dos códigos.

## 2. Alcance

**Incluye**

- Campos `CodePfi` y `NameEn` en `Product`.
- Carga del maestro: el archivo de carga de productos acepta, además de código y descripción, las columnas de
  código PFI y descripción en inglés, y la pantalla de carga acepta el `.xlsx` tal cual lo entrega Plastifar.
- Búsqueda por PF o por PFI en el listado de Configuración › Productos y en el selector de productos
  (`ProductLookupField`) que usan los formularios 03, 04 y 06.
- Mostrar el PFI y la descripción en inglés en el listado, en el modal de producto y en el selector.

**No incluye**

- Elegir automáticamente PF o PFI según el mercado. El sistema no tiene hoy un dato de mercado (ver sección 8).
- Cotización, pedidos y facturación: no existen en este sistema.
- Cambios en tickets, tareas, Bandeja o Respuestas (código de Richard De León). `TicketProductsField` y
  `TicketsController.Products.cs` siguen mostrando solo el código PF. El buscador del ticket
  (`ProductAddSearch`) usa `searchProducts`, que no cambia: `TicketProductsField` guarda la pista de la
  opción como código del producto, y meterle el PFI ahí lo corrompería.

## 3. Dependencias

Documento 00 (catálogo `Product`, carga por archivo `ProductCsv`), ya construido.

## 4. Fuente y trazabilidad **[Fuente]**

Hoja única `Master PF - PFI`, 1 087 filas: cabecera, 1 083 productos y 3 notas al pie.

**Cómo lo explica Plastifar** (23 de noviembre de 2026): hay dos catálogos, Plastifar Local y Plastifar
Internacional. Casi todos los productos tienen el mismo código en los dos y solo cambia la descripción:
español en el local, inglés en el internacional. Los 18 resaltados en verde son la excepción y cambian de
código. De ahí sale la regla, que el modelo de la sección 6 ya cubre sin cambios:

| | Catálogo Local | Catálogo Internacional |
|---|---|---|
| Código | `Code` | `CodePfi` si existe; si no, `Code` |
| Descripción | `Name` | `NameEn` |

| Columna | Contenido | Destino |
|---|---|---|
| A · Código PF | Numérico, sin duplicados, siempre presente | `Code` |
| B · Código PFI | Solo en 18 filas (resaltadas en verde) | `CodePfi` |
| C · Descripción de Producto En Español | Siempre presente | `Name` |
| D · Descripción de Producto En Inglés | Siempre presente | `NameEn` |

Correspondencia PF → PFI:

| PF | PFI | Producto |
|---|---|---|
| 17248 a 17253 | 80001 a 80006 | Envases de aluminio 1 lb, 2 lb, 4 oz y redondos 7", 8", 9" |
| 17254 a 17259 | 80007 a 80012 | Bandejas de aluminio grande y mediana con sus tapas |
| 16120 | 80014 | Tapa domo 1 lb |
| 16117 | 80015 | Tapa domo 2 lb |
| 18613 | 80016 | Tapa domo 4 oz |
| 16121 | 80017 | Tapa domo 7" |
| 16118 | 80018 | Tapa domo 8" |
| 16119 | 80019 | Tapa domo 9" |

El PFI 80013 no se usa.

**Defectos del archivo** que la carga debe tolerar:

1. Las 3 últimas filas (1085 a 1087) son notas escritas en la columna del código («Nota: … doble
   funda», «Pesos … en libras», «Ti-Hi pendiente a definir»). No son productos.
2. En 13 filas hay letras cirílicas idénticas a las latinas (`С`, `А`, `В` en «CA» y «BAG»), por ejemplo en
   16117, 14250, 18618 o 45060. Guardadas tal cual, una búsqueda de «CA» no encuentra esos productos.
3. Los códigos vienen como números de celda, no como texto.
4. La descripción en español del PF 45061 dice «lato Transp #6 Plastifar 14/50 CA»: le falta la «P» de
   «Plato». Se carga tal cual; hay que avisar a Plastifar para que lo corrija en su maestro.

## 5. Lo que ya existe

| Pieza | Dónde | Estado |
|---|---|---|
| Modelo `Product` (`Code`, `Name`, línea, planta) | `backend_plastifar/api/Models/Product.cs` | Construido (doc 00) |
| CRUD, `lookup` e `import` | `api/Controllers/Settings/ProductsController.cs` (ruta `api/settings/products`) | Construido. `import` ya crea o actualiza por código |
| Lector del archivo de carga | `api/Services/ProductCsv.cs` | Construido. Solo CSV UTF-8, coma o punto y coma, lee solo código y descripción; rechaza binarios como `.xlsx` |
| Pantallas | `src/pages/settings/ProductsSection.tsx`, `ProductModal.tsx`, `ProductImportModal.tsx`; selector `src/components/app/ProductLookupField.tsx` | Construido |
| Lectura de Excel en el navegador | `exceljs` ya es dependencia del frontend (`src/lib/claimExcelExport.ts`) | Disponible |

## 6. Modelo de datos **[Propuesta]**

Amplía `Product`:

| Campo | Tipo | Regla |
|---|---|---|
| `CodePfi` | string(20)? | Opcional. Único sin distinguir mayúsculas cuando tiene valor. No puede coincidir con el `Code` de otro producto |
| `NameEn` | string(200)? | Opcional. Descripción en inglés |

Índice único parcial sobre `lower(CodePfi)` donde no es nulo. Una migración, sin datos: los valores llegan con la
carga del maestro.

## 7. Lógica de negocio

1. **Normalización de texto.** Al guardar código, PFI y descripciones (alta, edición y carga), se recortan
   espacios y se reemplazan las letras cirílicas que imitan latinas (`А В С Е Н К М О Р Т Х а в с е о р х`) por
   su equivalente latino. Se aplica en el backend para que valga para cualquier origen.
2. **Carga del maestro.**
   - El navegador convierte el `.xlsx` a CSV con `exceljs` (carga diferida) y lo envía al endpoint `import`
     existente. El backend no gana dependencias nuevas. La conversión (`src/lib/productSheet.ts`) lee la
     primera hoja y escribe una línea por fila, también las vacías, para que los rechazos citen la misma
     fila que se ve en Excel. Un salto de línea dentro de una celda pasa a espacio, porque el lector CSV no
     los admite dentro de un campo.
   - `ProductCsv` reconoce dos cabeceras opcionales: código PFI (`codigo pfi`, `pfi`) y descripción en inglés
     (`descripcion ingles`, `descripcion de producto en ingles`, `name en`, `english`). Las cabeceras
     actuales de código y descripción se amplían para reconocer las del maestro («Código PF», «Descripción de
     Producto En Español»).
   - Las notas al pie se rechazan por la regla de largo del código (más de 20 caracteres), como cualquier
     otro rechazo; no detienen la carga.
   - Upsert por `Code`, como hoy. Una celda PFI o inglés vacía **no borra** un valor existente: el maestro solo
     trae PFI para 18 productos y no debe limpiar datos cargados a mano. **[Propuesta]**
   - Rechazo de la fila entera (no solo de su PFI) si el PFI se repite en el archivo, si es el código de
     otra fila, o si en el catálogo ya es el PFI o el código de otro producto. También si el código de la
     fila es el PFI de otro producto. Los rechazos vuelven ordenados por línea.
   - El resumen de la carga sigue igual: creados, actualizados, sin cambio, rechazados.
3. **Búsqueda.** `GET api/settings/products?search=` y `GET api/settings/products/lookup?search=` buscan
   también en `CodePfi` y `NameEn`. Una coincidencia exacta de PF o PFI se ordena primero.
4. **Formularios.** Las líneas de 03, 04 y 06 siguen guardando el `ProductId`; el PFI se resuelve al mismo
   producto. No se guarda qué código se tecleó. Los selectores de los formularios (`ProductLookupField`,
   que usan reclamación y HCA, y los de discrepancia y retiro) buscan con `searchProductsWithPfi`.
5. **Activar o desactivar desde el listado** reenvía el producto completo, PFI e inglés incluidos: el
   servidor vacía los que no lleguen. En el frontend `SaveProductRequest` los exige para que el
   compilador avise si alguien los olvida.

## 8. Preguntas abiertas para Plastifar

0. **[Abierta]** Corregir en el maestro la descripción del PF 45061 («lato» por «Plato»; sección 4).
1. **[Abierta]** ¿Plastifar Internacional es otra empresa (otra razón social) con sus propios clientes, o
   un mismo cliente compra a veces en un catálogo y a veces en el otro? Sin ese dato el sistema no sabe qué
   catálogo usar en un caso, así que por ahora muestra los dos códigos y la persona elige. Hoy ni el cliente
   (`Clients.cs`: región, tipo, dirección…) ni el ticket ni los formularios guardan el mercado; la región
   (RD, GT) es la división de la empresa, no el catálogo.
   - Si cada cliente es de un solo catálogo: campo «Catálogo: Local / Internacional» en el cliente, local
     por defecto. **[Propuesta]**
   - Si un cliente compra en los dos: el catálogo se elige en cada caso.

   En los casos internacionales, los selectores, los impresos y los exportes mostrarían código y
   descripción del catálogo internacional. Lo que se vea en el ticket es de Richard.
2. **[Abierta]** En reclamaciones, retiros y discrepancias, ¿el reporte impreso o exportado debe llevar el PFI
   cuando exista?
3. **[Abierta]** ¿Los productos que estén en el catálogo y no aparezcan en el maestro se dan de baja?
   Propuesta: no tocarlos; se revisan a mano después de la carga.

## 9. Endpoints

Sin rutas nuevas. Cambian los contratos:

| Ruta | Cambio |
|---|---|
| `GET api/settings/products` | Respuesta con `codePfi` y `nameEn`; `search` también por ellos |
| `GET api/settings/products/lookup` | Ítems con `codePfi`; `search` también por PFI |
| `GET api/settings/products/{id}` | Respuesta con `codePfi` y `nameEn` |
| `POST`, `PUT api/settings/products` | `SaveProductRequest` acepta `codePfi` y `nameEn`; 409 si el PFI está en uso |
| `POST api/settings/products/import` | Lee las columnas opcionales; normaliza texto |

## 10. Pantallas

- **Configuración › Productos:** sin columna nueva; «PFI 80001» va como segunda línea bajo el código, y la
  descripción en inglés como texto secundario bajo la española. El buscador encuentra por PFI y por inglés.
- **Modal de producto:** campos «Código PFI» (con la ayuda «Solo para el mercado internacional») y
  «Descripción en inglés», opcionales. Mismas reglas que el servidor; sus 409 caen en el campo que toca.
- **Carga de productos:** acepta `.xlsx` además de `.csv`. Texto de ayuda con las columnas reconocidas.
- **Selector de productos de los formularios:** cuando el producto tiene PFI, la pista muestra
  «17248 · PFI 80001». El del ticket no cambia (sección 2).

## 11. Permisos

Sin cambios: los mismos del catálogo de productos (doc 00, sección 12).

## 12. Criterios de aceptación

Los criterios de carga se comprobaron el 23 de noviembre de 2026 pasando el `.xlsx` real por la misma
conversión del navegador y por `ProductsController.Import` sobre SQLite, en una prueba de un solo uso que
no se guardó en el repositorio.

- [x] Migración aplicada en la base de desarrollo de Railway, por el pre-deploy. Producción: pendiente
      de su despliegue.
- [x] Cargar el maestro tal cual produce 1 083 productos creados y 3 rechazos (las notas, líneas 1085 a
      1087).
- [x] Los 18 productos de la sección 4 quedan con su PFI; ningún otro tiene PFI.
- [x] Ningún producto cargado contiene letras cirílicas (16117 se encuentra buscando «CA»).
- [x] Repetir la carga da 0 creados y 0 actualizados (1 083 sin cambio).
- [x] Buscar «80001» en el listado y en el selector devuelve el producto 17248, primero.
- [x] Guardar un producto con un PFI ya usado devuelve 409 con mensaje claro.
- [x] Una celda PFI vacía en una carga posterior no borra el PFI existente.
- [x] Pruebas xunit (`ProductsControllerTests`, 5 nuevas): alta y edición con PFI, letras cirílicas,
      búsqueda por PFI e inglés, carga con las cabeceras del maestro, choques de PFI en archivo y catálogo.
      Suite completa: 891 pasan.
- [x] Ningún archivo de tickets, tareas, Bandeja o Respuestas modificado.
- [x] Carga del maestro en la base de desarrollo desde la pantalla, con el `.xlsx` tal cual: 1 083
      creados, 0 actualizados, 3 rechazados (líneas 1085 a 1087). Producción: pendiente.
- [ ] Resto de la prueba manual en el navegador: búsqueda «80001» en el listado, modal con PFI y
      selectores de los formularios.

## 13. Riesgos

| Riesgo | Mitigación |
|---|---|
| El maestro tiene códigos que no existen hoy y crea productos nuevos en masa | El resumen de carga los cuenta; revisar «creados» antes de darlo por bueno en Railway |
| Excel en otro idioma o con columnas reordenadas | Se reconocen cabeceras, no posiciones |
| Un PFI futuro coincide con un PF existente | Validación cruzada `CodePfi` ≠ `Code` de otro producto |
