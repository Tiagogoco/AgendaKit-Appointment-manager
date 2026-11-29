# Bocetos del flujo de reservación (B-02)

Bocetos de baja fidelidad de los 5 pasos del flujo (`PROYECTO.md` §5.2) en las dos plataformas. Las etiquetas rojas marcan la regla de `PROYECTO.md` §6.1 que aplica a cada elemento.

| Archivo | Plataforma | Imagen | Fuente editable |
|---|---|---|---|
| Web | 1440 px (dibujado a escala 1:2) | [`web-1440.png`](web-1440.png) | [`web-1440.svg`](web-1440.svg) |
| Móvil | 360 px (dibujado a escala 2:3) | [`movil-360.png`](movil-360.png) | [`movil-360.svg`](movil-360.svg) |

## Mismas tareas, distinta representación

| Paso (T1) | Web | Móvil | Reglas |
|---|---|---|---|
| 1. Servicio | Stepper con los 5 pasos + rejilla de 3 tarjetas | "Paso 1 de 5" + barra de progreso + lista vertical | R1, R2 |
| 2. Empleado | Rejilla de tarjetas (Luis, "Cualquiera disponible") | Lista vertical con las mismas opciones + "‹ Atrás" | R1, R2 |
| 3. Horario | Calendario mensual (días no hábiles tachados) + rejilla de chips | Tira de días deslizable + chips en 2 columnas (≥ 44 px) | R3, R4 |
| 4. Tus datos | Formulario de 2 columnas | Formulario de 1 columna con teclado numérico y de correo | R5, R6 |
| 5. Confirmar | Botón al final del paso + panel lateral con el resumen | Hoja inferior colapsable + botón fijo abajo, a ancho completo | R7, R8 |

Los dos juegos tienen los mismos 5 pasos, las mismas opciones y los mismos datos. Solo cambia cómo se presentan, que es lo que dice la tabla R1–R8.

## Nota

Estos bocetos se dibujaron **después** de implementar B-04 y B-05, a partir de las reglas de §6.1. Documentan el diseño que se buscaba; no fueron el punto de partida de la implementación. Las capturas de la app real están en `docs/06-transformaciones.md`.
