# 10. Plan de validación y resultados

> Amplía `PROYECTO.md` §10. Evidencia cruda en [`docs/validacion/`](validacion/). Las mediciones se hicieron el 28 de noviembre de 2026 sobre el **build de producción** del frontend (`vite build` + `vite preview`), **con el mock de la API** (`VITE_USAR_MOCK=true`), porque al momento de medir los endpoints reales (A-08 a A-11) todavía no existían. Navegador: Chrome 156; Lighthouse 13.6.

"Compilar no es validar." Este documento junta la evidencia de las seis dimensiones de §10.2 y de los casos del Dev B (PV-08 y PV-09). Los resultados de PV-01 a PV-07 y PV-10 están en `docs/09-trazabilidad.md` §3.

## Resumen

| Dimensión | Resultado | Estado |
|---|---|---|
| Funcional (PV-08, PV-09) | Las dos pasan | ✓ |
| Usabilidad | Protocolo diseñado; **no se aplicó** con los 3–5 compañeros | No aplicado |
| Accesibilidad | Lighthouse **100** en los 26 estados de T1–T3 (Web y Móvil); T1 y T2 completos solo con teclado | ✓ |
| Consistencia | T1, T2 y T3 se completan en Web y en Móvil; T1 con el mismo número de pasos | ✓ |
| Rendimiento | LCP ≤ 1.74 s en 4G lento simulado (meta: < 2 s) | ✓ |
| Experiencia por plataforma | Revisión de R1–R12 con la lista de cambios de una migración | ✓ |

## 10.1 Casos funcionales del Dev B

| ID | Caso | Cómo se probó | Resultado |
|---|---|---|---|
| PV-08 | Cambiar el color primario | En el editor, el código del color cambia a `#0F766E`: `--color-primario` cambia en los dos marcos de la vista previa en el mismo cambio; tras publicar, también en `/n/barberia-el-filo` | **Pasa**. Captura: `editor-valido.png` (§8.3) |
| PV-09 | Completar T1 en 360 px y en 1440 px | Recorrido completo en las dos plataformas: con el ratón (PRs #40 y #41) y **solo con teclado** (abajo) | **Pasa**: 5 pasos en las dos (4 sin paso Empleado) |

## 10.2 Usabilidad (protocolo no aplicado)

No se puede automatizar: requiere a 3–5 compañeros reales. El protocolo está diseñado, pero no se aplicó antes de la entrega; por eso esta sección no tiene resultados.

**Protocolo**

1. Abrir `/n/barberia-el-filo` en un celular (Móvil) o en una laptop (Web). La mitad de los participantes empieza por cada plataforma.
2. Tarea: "Reserva un corte con Luis para el próximo sábado en la mañana". No se da ninguna otra instrucción.
3. Medir el tiempo desde que se abre la página hasta el mensaje "Tu cita quedó registrada", y anotar los errores: toques en el lugar equivocado, regresos con "Atrás" y mensajes de error vistos.
4. Al final, una pregunta: "¿Qué fue lo más confuso?".

**Resultados:** no hay; la prueba no se aplicó (ver §10.7, problema 10).

## 10.3 Accesibilidad

### Lighthouse en cada estado, no solo en la carga

Lighthouse en modo navegación solo revisa la página al cargar. Para cubrir el flujo completo se usó el modo **user flow**, que mide cada estado tras las interacciones reales. Resultado: [`validacion/lighthouse-accesibilidad-por-estado.json`](validacion/lighthouse-accesibilidad-por-estado.json).

| Estado (×2: Web 1280 px y Móvil 360 px) | Web | Móvil |
|---|---|---|
| T1: carga, Servicio, Empleado, Horario, Tus datos con error, Confirmar, cita registrada | 100 en los 7 | 100 en los 7 |
| T2: login, citas del día, confirmación de cancelar (R11), semana (R12) | 100 en los 4 | 100 en los 4 |
| T3: editor, editor con el error `duracionValida` | 100 en los 2 | 100 en los 2 |

La meta de §10.2 era ≥ 90. En la página de reservación, Lighthouse completo (navegación) da Accesibilidad 100, Rendimiento 100 y Buenas prácticas 100, en móvil y en escritorio ([`validacion/lighthouse-reservacion.json`](validacion/lighthouse-reservacion.json)).

**Problemas que encontró y que se corrigieron** (la primera corrida no dio 100):

| Problema | Dónde | Corrección |
|---|---|---|
| `label-content-name-mismatch` (WCAG 2.5.3): el nombre accesible "sábado 28 de noviembre" no contiene el texto visible "sáb 28 nov" | Tira de días (R3 Móvil) y selector de día (R12 Móvil) | El nombre accesible ahora es el texto visible; la fecha larga queda en `title`. El selector dice "3 citas" en texto |
| `landmark-one-main`: el panel no tenía `<main>` | Layout del panel (B-08) | El contenido del panel es un `<main>` |
| Buenas prácticas 96: error 404 en la consola por falta de favicon | `index.html` | Favicon SVG neutral |

### Recorrido completo solo con teclado

Un script presiona Tab, flechas, Espacio, Enter y Escape (sin ratón) y revisa en cada parada que el foco tenga un contorno visible. Resultado completo: [`validacion/recorrido-teclado.txt`](validacion/recorrido-teclado.txt).

| Tarea | Web | Móvil |
|---|---|---|
| T1 reservar | Completa: "Tu cita quedó registrada. Miércoles 2 de diciembre a las 10:00 con Luis." | Completa, con el mismo resultado |
| T2 atender una cita | Login con teclado, "Confirmar" con Enter y aviso de éxito. "Cancelar" abre el modal **con el foco dentro**, y **Escape lo cierra sin cancelar** | — (mismo código; no se automatizó) |
| Foco visible | En todas las paradas | En todas las paradas |

**Problema que encontró y que se corrigió:** en Móvil hacían falta **21 Tab** para pasar de la tira de días a los horarios, porque cada día era una parada de tabulación. En el calendario Web pasaba lo mismo con los días restantes del mes. Ahora los dos usan **foco itinerante** (*roving tabindex*): el grupo es una sola parada y las flechas mueven el foco entre días. En el calendario, ↑ y ↓ saltan una semana y, al salir del mes, se pasa al siguiente o al anterior, como el patrón de calendario de ARIA. Ahora es **1 Tab** en las dos plataformas.

### Contraste (tema neutral de B-08)

Medido con `frontend/src/estilos/color.js` (fórmula de WCAG), sobre el fondo y sobre las superficies:

| Elemento | Contraste | Mínimo WCAG |
|---|---|---|
| Texto principal | 15.5 : 1 | 4.5 : 1 |
| Texto secundario | 8.3 : 1 | 4.5 : 1 |
| Texto tenue (placeholders, ayudas) | 5.8 : 1 (4.9 sobre superficie) | 4.5 : 1 |
| Bordes de controles | 3.8 : 1 (3.2 sobre superficie) | 3 : 1 (1.4.11) |
| Color del negocio | Se aclara hasta ≥ 3 : 1, y el texto encima ≥ 4.5 : 1 (con prueba automática para 6 colores) | 3 : 1 y 4.5 : 1 |

**Lo que no cubre esta evidencia:** Lighthouse solo revisa reglas automatizables. Falta una prueba con un lector de pantalla real (VoiceOver o NVDA); queda como trabajo futuro.

## 10.4 Consistencia entre plataformas

¿Se completan las mismas tareas (`03-tareas.md`) en Web y en Móvil, y con cuántos pasos?

| Tarea | Subtarea | Web | Móvil | ¿Igual? |
|---|---|---|---|---|
| **T1** Reservar cita | Pasos del flujo | 5 (Servicio, Empleado, Horario, Tus datos, Confirmar) | 5, los mismos | ✓ |
| | Sin `permitirElegirEmpleado` | 4 | 4 | ✓ |
| | Se completa | Sí (ratón y teclado) | Sí (táctil emulado y teclado) | ✓ |
| | Manejo de 409 y 422 | Mismo código y mismos mensajes | Mismo código y mismos mensajes | ✓ |
| **T2** Gestionar citas | Iniciar sesión | 1 formulario | 1 formulario | ✓ |
| | Elegir vista (día [] semana) | Día y Semana | Día y Semana | ✓ |
| | Confirmar o completar una cita (vista día) | 1 clic en la tabla (R9) | 1 toque en la tarjeta (R9) | ✓ |
| | Atender desde la semana | Elegir la cita en la rejilla + 1 acción (R12) | Elegir el día + 1 acción (R12, rediseño) | ✓, misma cantidad |
| | Cancelar | Botón + confirmación en modal (R11) | Botón + confirmación en hoja completa (R11) | ✓ |
| **T3** Configurar negocio | Editar → Validar → Vista previa → Publicar | Sí; vista previa doble lado a lado | Sí; la vista previa queda debajo y sus marcos se desplazan de lado | ✓ |
| | Publicar a 360 px | — | Probado: publica la versión 2 y la página pública toma el color nuevo | ✓ |

**Problema que encontró y que se corrigió:** a 360 px el editor medía **603 px de ancho** (desplazamiento horizontal, contra RNF-01), porque la columna de la vista previa no podía quedar más angosta que sus marcos. Además, el mensaje de error del selector de color se encimaba sobre el campo de al lado, y el mismo error aparecía dos veces. Se corrigió con `minmax(0, 1fr)`, permitiendo cortar palabras largas en los mensajes y mostrando el error solo en el campo de código. Ahora mide 360 px. Captura: `msg-editor-color-movil.png`.

## 10.5 Rendimiento

Meta: la página de reservación carga en menos de 2 s en red 4G simulada. Lighthouse móvil usa 4G lento simulado: 150 ms de RTT y 1.6 Mb/s de bajada, con CPU 4× más lenta.

| Corrida | FCP | LCP | Listo para interactuar |
|---|---|---|---|
| 1 | 0.75 s | 1.74 s | 1.74 s |
| 2 | 0.75 s | 1.74 s | 1.74 s |
| 3 | 0.75 s | 0.75 s | 0.75 s |
| 4 (completa) | 0.8 s | 1.7 s | — |
| 5 (completa) | 0.8 s | 0.8 s | — |
| Escritorio | 0.2 s | 0.4 s | — |

**El peor caso, 1.74 s, cumple la meta.** TBT de 0 a 20 ms y CLS de 0 en todas. El paquete JS pesa 143 kB comprimido; incluye `ajv`, que solo usa el editor. Separar el editor en un *chunk* aparte (con `import()` dinámico) bajaría la carga de la página pública. Queda como mejora futura, porque la meta ya se cumple.

## 10.6 Experiencia por plataforma

Revisión con la lista de "qué cambia en una migración":

| Aspecto | Web | Móvil | Reglas |
|---|---|---|---|
| Layout | Todo el flujo a la vista (stepper), rejillas de varias columnas, panel lateral | Una cosa a la vez: un paso por pantalla, listas a una columna, hoja inferior | R1, R2, R5, R7 |
| Entrada | Ratón y teclado; calendario mensual | Táctil: áreas de ≥ 44 px (medidas), teclado numérico para el teléfono, tira de días deslizable | R3, R4, R5 |
| Navegación | Stepper con saltos a pasos completos; barra lateral | "‹ Atrás" + barra de progreso; pestañas inferiores | R1, R10 |
| Acciones | Botón al final del paso; modal | Botón fijo abajo, al alcance del pulgar; hoja a pantalla completa | R8, R11 |
| Rediseño | Rejilla semana × horas | Agenda por día con selector (**sin equivalencia directa**) | R12 |

## 10.7 Problemas encontrados

| # | Problema | Cómo se encontró | Estado |
|---|---|---|---|
| 1 | Nombre accesible ≠ texto visible en los selectores de día (Móvil) | Lighthouse user flow | Corregido |
| 2 | Panel sin `<main>` | Lighthouse user flow | Corregido |
| 3 | Error 404 del favicon en la consola | Lighthouse | Corregido |
| 4 | 21 Tab para cruzar la tira de días | Recorrido con teclado | Corregido (foco itinerante) |
| 5 | Editor de 603 px de ancho a 360 px | Prueba de T3 en Móvil | Corregido |
| 6 | Error de color encimado y duplicado en el editor | Captura de T3 en Móvil | Corregido |
| 7 | ESLint revisaba `frontend/dist` después de un build (cientos de errores falsos) | Al correr `npx eslint .` tras el build | Corregido (`**/dist/**`) |
| 8 | Los mensajes de error de esquema nombran el campo con su ruta técnica (`"presentacion.colorPrimario" debe ser…`) | Revisión de mensajes (RNF-05) | **Anotado**: es de A-04; comentado en #31 |
| 9 | Sin prueba con lector de pantalla real | — | **Trabajo futuro** |
| 10 | Prueba de usabilidad con compañeros | — | **No realizada** (protocolo en §10.2) |
| 11 | Todo se midió contra el mock; falta repetir contra la API real | — | **No repetida** (la API real ya existe) |
| 12 | El paquete JS incluye `ajv` también en la página pública | Revisión del build | **Trabajo futuro** (cumple la meta igual) |
