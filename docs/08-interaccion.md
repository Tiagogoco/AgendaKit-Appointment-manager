# 8. Modelo de interacción y estados

> Amplía `PROYECTO.md` §8. Fuentes de los diagramas: `docs/diagramas/estados-*.mmd`, con su imagen `.svg`. Todas las capturas son de la app real con el mock de la API (`VITE_USAR_MOCK=true`), tomadas con Chrome a 1280–1440 px y a 360 px.

Cada transición de los tres diagramas tiene un comportamiento visible en la app. Las tablas dicen cuál es, dónde está en el código y la captura del mensaje real.

## 8.1 Estados de una cita

![Diagrama de estados de la cita](diagramas/estados-cita.svg)

Solo `Pendiente` y `Confirmada` ocupan horario (RD-03): al cancelar, el horario se libera. Las transiciones permitidas están en una tabla (`TRANSICIONES` en `modelado/transformaciones/aPIMPanel.js`). El panel **solo muestra los botones de las transiciones permitidas**, y el backend (A-10) responde `409 TRANSICION_INVALIDA` a cualquier otra.

| Transición | Comportamiento visible | Dónde |
|---|---|---|
| `[*] → Pendiente` | El cliente confirma en `/n/:slug`; la cita aparece en el panel con "◷ Pendiente" | `FlujoReservacion.jsx` (`POST /citas`), `Panel.jsx` |
| `Pendiente → Confirmada` | Botón "Confirmar"; la cita pasa a "✓ Confirmada" con el aviso "La cita de … quedó confirmada." | `render/comun/Citas.jsx` |
| `Pendiente → Cancelada` y `Confirmada → Cancelada` | Botón "Cancelar" → confirmación (R11: modal en Web, hoja completa en Móvil) → "✕ Cancelada", sin más botones | `web/Modal.jsx`, `movil/HojaPantallaCompleta.jsx` |
| `Confirmada → Completada` | Botón "Marcar atendida" → "✔ Atendida", sin más botones | `render/comun/Citas.jsx` |
| Estados finales | `Completada` y `Cancelada` no tienen botones | `accionesPermitidas(estado)` |

El estado se comunica con **texto e ícono**, no solo con color (RNF-03).

| | Web | Móvil |
|---|---|---|
| Acciones por estado (vista Día, R9) | ![Tabla de citas con acciones por estado](diagramas/capturas/r9-web.png) | ![Tarjetas de citas con acciones](diagramas/capturas/r9-movil.png) |
| Aviso tras confirmar | ![Aviso: la cita quedó confirmada](diagramas/capturas/msg-transicion-web.png) | ![Aviso: la cita quedó confirmada](diagramas/capturas/msg-transicion-movil.png) |
| Confirmar antes de cancelar (R11) | ![Modal de cancelación](diagramas/capturas/r11-web.png) | ![Hoja a pantalla completa de cancelación](diagramas/capturas/r11-movil.png) |

## 8.2 Interacción al confirmar una reservación

![Diagrama de estados de la reservación](diagramas/estados-reservacion.svg)

Respecto al diseño inicial de esta interacción se agrega una transición: un dato inválido se detecta **en el navegador**, antes de enviar, con las mismas reglas que el backend (`render/validacion.js`). Así el `422` del servidor queda solo para lo que el navegador no puede saber.

| Situación | Respuesta del sistema | Estado resultante | Qué se conserva | Web | Móvil |
|---|---|---|---|---|---|
| Teléfono inválido (validación del navegador) | "El teléfono debe tener 10 dígitos." junto al campo; "Continuar" no avanza | Capturando | Todo lo capturado | ![Error de teléfono](diagramas/capturas/msg-telefono-web.png) | ![Error de teléfono](diagramas/capturas/msg-telefono-movil.png) |
| El servidor rechaza un dato (`422 DATOS_INVALIDOS`) | "Revisa los datos marcados." y el mensaje de C6 junto a cada campo; vuelve al paso "Tus datos" | Capturando | Todo lo capturado | — | ![Error 422 junto al correo](diagramas/capturas/msg-422-movil.png) |
| El horario se ocupó mientras se llenaban los datos (`409 HORARIO_OCUPADO`) | "Ese horario acaba de ocuparse. Elige otro; tus datos se guardaron." y vuelve a "Horario" con la disponibilidad recargada | EligiendoHorario | Servicio, empleado, fecha y datos del cliente | ![Horario ocupado](diagramas/capturas/msg-409-web.png) | ![Horario ocupado](diagramas/capturas/msg-409-movil.png) |
| El día elegido no tiene horarios libres (`200` con `horarios: []`) | "No hay horarios disponibles ese día. Prueba con otro."; "Continuar" queda deshabilitado | Capturando (paso Horario) | Servicio y empleado | — | ![Sin horarios ese día](diagramas/capturas/msg-sin-horarios-movil.png) |
| El cliente pulsa "Atrás" | Regresa al paso anterior | Paso anterior | Todas las elecciones | ver R1 en `06-transformaciones.md` | |
| Reservación exitosa (`201`) | "Tu cita quedó registrada." y la fecha, hora y empleado asignado | Registrada | — | ![Cita registrada](diagramas/capturas/msg-exito-web.png) | ![Cita registrada](diagramas/capturas/msg-exito-movil.png) |

El `422` solo se capturó en Móvil: el mock lo produce con un correo que termina en `.invalido`, que pasa la validación del navegador. El manejo es el mismo código en las dos plataformas (`FlujoReservacion.jsx`).

## 8.3 Estados del editor del modelo

![Diagrama de estados del editor](diagramas/estados-editor.svg)

Respecto a §8.3 se agregan dos estados que aparecen al conectar el editor con la API:

- **`Publicando`**: mientras responde `PUT /panel/modelo`, el botón dice "Publicando…".
- **`Conflicto`**: el servidor responde `409 VERSION_DESACTUALIZADA` cuando alguien publicó antes (bloqueo optimista de A-11).

| Transición | Comportamiento visible | Captura |
|---|---|---|
| `[*] → Publicado` | Al abrir el editor: "✓ Publicado · versión N" | ![Editor recién cargado](diagramas/capturas/editor-publicado.png) |
| `→ Validando → Invalido` | Cada cambio pasa por `validarModelo`. Con errores aparecen el estado "! Hay errores: corrígelos para publicar", la lista de errores (cada uno lleva a su campo), el campo marcado y "Publicar" deshabilitado. **La vista previa muestra la última versión válida.** PV-07: `duracionMin: 20` → `duracionValida` | ![Editor con el error duracionValida](diagramas/capturas/editor-invalido.png) |
| `→ Validando → Valido` | "● Modelo válido · sin publicar" y "Publicar" habilitado; las dos vistas previas cambian al instante (PV-08: color; PV-03: sin paso Empleado) | ![Editor con el modelo válido y la vista previa actualizada](diagramas/capturas/editor-valido.png) |
| `Valido → Publicando → Publicado` | "Publicado: tu página ya muestra la versión 2." | ![Editor después de publicar](diagramas/capturas/editor-publicado-v2.png) |
| `Publicando → Invalido` (`422`) | Los errores del servidor (C2) entran en la misma lista | Mismo aspecto que `Invalido` |
| `Publicando → Conflicto` (`409`) | El mensaje del servidor y "Recargar la última versión"; lo editado se conserva hasta recargar | ![Conflicto de versión](diagramas/capturas/editor-409.png) |
| `Conflicto → Publicado` | Al recargar se cargan el modelo y la versión del servidor, y el aviso desaparece | — |

## 8.4 Sesión del dueño

No está en `PROYECTO.md` §8, pero también tiene estados visibles (B-08):

| Situación | Respuesta | Web | Móvil |
|---|---|---|---|
| Credenciales incorrectas (`401 CREDENCIALES_INVALIDAS`) | "El correo o la contraseña no son correctos." | ![Login con error](diagramas/capturas/msg-login-web.png) | ![Login con error](diagramas/capturas/msg-login-movil.png) |
| La sesión vence (`401 NO_AUTORIZADO` en una ruta del panel) | Se borra el token y se manda al login con "Tu sesión terminó. Vuelve a entrar." | ![Sesión terminada](diagramas/capturas/msg-401-web.png) | ![Sesión terminada](diagramas/capturas/msg-401-movil.png) |
| Ruta del panel sin sesión | Redirige a `/panel/login` y, al entrar, vuelve a la ruta que se pidió | — | — |
