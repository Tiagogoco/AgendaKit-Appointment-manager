# 6. Transformación M2M: PIM → PSM Web / PSM Móvil

> Amplía `PROYECTO.md` §6. Contrato del nodo PSM: `CONTRATOS.md` C4. Implementación: [`aPSM.js`](../modelado/transformaciones/aPSM.js), [`reglas/web.js`](../modelado/transformaciones/reglas/web.js), [`reglas/movil.js`](../modelado/transformaciones/reglas/movil.js), [`reglas/comun.js`](../modelado/transformaciones/reglas/comun.js).

## 6.1 Formalización

AgendaKit encadena tres transformaciones modelo a modelo:

| Transformación | Dominio → Codominio | Función |
|---|---|---|
| T_PIM | `ModeloNegocio × Contexto → PIM_UI` | `aPIM(modelo, contexto)` (§5) |
| T_Web | `PIM_UI → PSM_Web` | `aPSM(pim, "web")` |
| T_Movil | `PIM_UI → PSM_Movil` | `aPSM(pim, "movil")` |

T_Web y T_Movil se definen **por casos sobre el tipo de interactor**: cada una es un registro con una regla por `tipo` PIM. La transformación recorre el árbol de arriba abajo y aplica a cada nodo la regla de su tipo:

```js
export function aPSM(nodoPIM, plataforma, reglas = REGISTRO[plataforma]) {
  if (!reglas) throw new Error(`Plataforma desconocida: ${plataforma}`);
  const transformar = (nodo) => {
    const regla = reglas[nodo.tipo];
    if (!regla) throw new Error(`Sin regla ${plataforma} para ${nodo.tipo}`);
    return regla(nodo, transformar);
  };
  return transformar(nodoPIM);
}
```

Cada regla produce un nodo C4 `{ componente, id, props, hijos }`: conserva el `id`, copia la `etiqueta` y todas las `props` del PIM y agrega las propias de la plataforma (por ejemplo, `columnas`). Si un tipo no tiene regla, la transformación **falla de forma explícita** con `Sin regla <plataforma> para <tipo>` (C4), en lugar de producir una interfaz incompleta.

**Contexto de uso.** La plataforma se elige por el ancho de la pantalla: menos de 768 px es Móvil (`frontend/src/hooks/usePlataforma.js`, que se actualiza al cambiar el tamaño de la ventana). El editor (B-10) fuerza las dos plataformas a la vez para la vista previa doble.

## 6.2 Reglas de transformación

![Reglas R1 a R12: cada interactor PIM y su componente en Web y en Móvil](diagramas/transformacion-psm.svg)

*Fuente: `docs/entrega/generar_diagramas.py`. Verde: transformar; gris: conservar; naranja punteado: reemplazar (rediseño).*

| # | Interactor PIM | PSM Web | PSM Móvil | Decisión | Estado |
|---|---|---|---|---|---|
| R1 | `Flujo` | `StepperHorizontal`: stepper horizontal con todos los pasos visibles | `FlujoPorPantallas`: un paso por pantalla + barra de progreso + "‹ Atrás" | Transformar | Implementada (B-04, B-05) |
| R2 | `SeleccionUnica` | `RejillaTarjetas`: rejilla de tarjetas, 3 columnas | `ListaVertical`: lista vertical a ancho completo | Transformar | Implementada |
| R3 | `SeleccionFecha` | `CalendarioMensual` | `TiraDias`: tira horizontal desplazable de días | Transformar | Implementada |
| R4 | `SeleccionHorario` | `RejillaChips` | `ChipsDosColumnas`: 2 columnas, área táctil ≥ 44 px | Transformar | Implementada |
| R5 | `Formulario` | `FormularioColumnas` con `columnas: 2` | `FormularioColumnas` con `columnas: 1`; `type="tel"` / `type="email"` | Transformar | Implementada |
| R6 | `Campo` | `Campo`: `<label>` + `<input>` | `Campo`: `<label>` + `<input>` | **Conservar** | Implementada |
| R7 | `Resumen` | `PanelResumenLateral`: panel lateral fijo | `HojaResumen`: hoja inferior colapsable | Transformar | Implementada |
| R8 | `Accion` primaria | `BotonFinalPaso`: botón al final del paso | `BotonFijoInferior`: botón fijo abajo, ancho completo | Transformar | Implementada |
| R9 | `ListaDatos` | `TablaDatos`: tabla con columnas | `TarjetasApiladas` | Transformar | Implementada (B-09) |
| R10 | `Navegacion` | `BarraLateral` | `PestanasInferiores` | Transformar | Implementada (B-08) |
| R11 | `Confirmacion` | `Modal` (`<dialog>`) | `HojaPantallaCompleta` | Transformar | Implementada (B-09) |
| R12 | Vista semanal del panel (`ListaDatos` con columna `dia`) | `RejillaSemana`: rejilla semana × horas | `AgendaPorDia`: **sin equivalencia directa**, agenda por día con selector de día | **Reemplazar** (rediseño) | Implementada (B-09) |

Reglas que **no** están en la tabla de `PROYECTO.md` §6.1 pero que necesita el PIM del flujo (`reglas/comun.js`, iguales en las dos plataformas):

| Interactor PIM | Componente | Decisión | Por qué |
|---|---|---|---|
| `Paso` | `Paso` (`<section>` con su título) | Conservar | La diferencia entre plataformas está en cómo el `Flujo` recorre los pasos (R1), no en el paso. |
| `Mensaje` | `Aviso` | Conservar | Un aviso de éxito o error se comunica igual: texto + ícono + borde, no solo color (RNF-03). |
| `Accion` secundaria | `BotonSecundario` | Conservar | R8 solo habla de la acción primaria. |

**R12 es el caso sin equivalencia directa:** una rejilla de 7 días × horas no cabe en 360 px, así que no se traduce componente a componente. Se rediseña conservando la tarea ("ver qué citas hay y atenderlas"): en Móvil hay un selector de los 7 días, con el número de citas de cada uno, y debajo las tarjetas del día elegido, con las mismas acciones.

**Cómo sabe la regla que es la vista semanal**: `aPIMCitas({ vista: 'semana' })` produce un `ListaDatos` cuyas columnas incluyen `dia`. Una lista que abarca varios días es la vista semanal, y así no hace falta agregar a C3 una prop que no existe.

## 6.3 Capturas por regla

Barbería El Filo con el mock de la API, a **1280 px** (Web) y **360 px** (Móvil), con el tema neutral oscuro de B-08. El mismo modelo y el mismo código de página: solo cambia el ancho de la ventana. Las capturas las toma un script de Puppeteer que recorre la app real.

| Regla | Web (1440 px) | Móvil (360 px) |
|---|---|---|
| **R1** `Flujo` | ![R1 Web: stepper horizontal](diagramas/capturas/r1-web.png) | ![R1 Móvil: un paso por pantalla](diagramas/capturas/r1-movil.png) |
| **R2** `SeleccionUnica` | ![R2 Web: rejilla de tarjetas](diagramas/capturas/r2-web.png) | ![R2 Móvil: lista vertical](diagramas/capturas/r2-movil.png) |
| **R3** `SeleccionFecha` | ![R3 Web: calendario mensual](diagramas/capturas/r3-web.png) | ![R3 Móvil: tira de días](diagramas/capturas/r3-movil.png) |
| **R4** `SeleccionHorario` | ![R4 Web: rejilla de chips](diagramas/capturas/r4-web.png) | ![R4 Móvil: chips en 2 columnas](diagramas/capturas/r4-movil.png) |
| **R5** `Formulario` | ![R5 Web: formulario de 2 columnas](diagramas/capturas/r5-web.png) | ![R5 Móvil: formulario de 1 columna](diagramas/capturas/r5-movil.png) |
| **R6** `Campo` (se conserva) | ![R6 Web: label + input](diagramas/capturas/r6-web.png) | ![R6 Móvil: label + input](diagramas/capturas/r6-movil.png) |
| **R7** `Resumen` | ![R7 Web: panel lateral](diagramas/capturas/r7-web.png) | ![R7 Móvil: hoja inferior](diagramas/capturas/r7-movil.png) |
| **R8** `Accion` primaria | ![R8 Web: botón al final del paso](diagramas/capturas/r8-web.png) | ![R8 Móvil: botón fijo inferior](diagramas/capturas/r8-movil.png) |
| **R9** `ListaDatos` (día) | ![R9 Web: tabla](diagramas/capturas/r9-web.png) | ![R9 Móvil: tarjetas apiladas](diagramas/capturas/r9-movil.png) |
| **R10** `Navegacion` | ![R10 Web: barra lateral](diagramas/capturas/r10-web.png) | ![R10 Móvil: pestañas inferiores](diagramas/capturas/r10-movil.png) |
| **R11** `Confirmacion` | ![R11 Web: modal](diagramas/capturas/r11-web.png) | ![R11 Móvil: hoja a pantalla completa](diagramas/capturas/r11-movil.png) |
| **R12** vista semanal (reemplazo) | ![R12 Web: rejilla semana por horas](diagramas/capturas/r12-web.png) | ![R12 Móvil: agenda por día con selector de día](diagramas/capturas/r12-movil.png) |

Qué hay que notar en cada par:

- **R1:** en Web se ven los 5 pasos a la vez y se puede volver a cualquiera ya completado; en Móvil solo el actual, con "Paso N de 5" y la barra de progreso.
- **R2:** mismas opciones y mismo `detalle`; Web las reparte en 3 columnas y Móvil las apila a todo el ancho.
- **R3:** Web muestra el mes con los días no permitidos tachados (lunes, domingos y fuera de rango); Móvil solo muestra en la tira los días que se pueden elegir. Las fechas permitidas son las mismas.
- **R4:** los chips de Móvil miden 44 px de alto (comprobado en el navegador).
- **R5:** en Móvil el teléfono es `type="tel"` y el correo `type="email"`, para que el celular muestre el teclado correcto.
- **R7:** el contenido del resumen es idéntico; cambia dónde vive y que en Móvil se puede plegar.
- **R8:** en Móvil el botón queda fijo abajo y al alcance del pulgar.
- **R9:** las mismas columnas y los mismos botones por cita; en Móvil cada fila es una tarjeta con los botones a ancho completo.
- **R10:** las mismas tres secciones; en Móvil la barra queda fija abajo con área táctil de 56 px.
- **R11:** el mismo texto y las mismas dos acciones. En Web es un modal centrado; en Móvil ocupa toda la pantalla, con los botones abajo.
- **R12:** en Web se ven los 7 días a la vez; en Móvil, uno a la vez, con el número de citas de cada día en el selector.

## 6.4 Qué se preserva (contra la pérdida semántica)

`PROYECTO.md` §6.2 pide que las dos plataformas conserven estructura, comportamiento, navegación y semántica. Así se garantiza cada una:

| Qué se preserva | Cómo se garantiza | Evidencia |
|---|---|---|
| **Estructura**: los mismos pasos, en el mismo orden | Las reglas conservan el `id` y transforman los hijos en orden; ninguna regla agrega ni quita nodos | Prueba "preserva la estructura" (Web) y "Web y Móvil preservan estructura, campos y acciones" en `aPSM.test.js` |
| **Comportamiento**: las mismas validaciones y la misma llamada a la API | Los dos flujos usan la misma lógica (`render/comun/useFlujo.js`, `render/validacion.js`) y la misma página (`FlujoReservacion.jsx`), que hace el `POST /citas` | Las validaciones salen de las `props` del PIM (`obligatorio`, `tipoDato`, `max`), que las dos plataformas reciben iguales |
| **Navegación**: avanzar, retroceder y cancelar | Web: stepper + "Atrás"/"Continuar". Móvil: "‹ Atrás" + "Continuar" fijo. Ninguno deja avanzar con un paso incompleto | Recorrido completo en 1440 y 360 px (PRs #38, #40, #41) |
| **Semántica**: "Confirmar cita" valida → registra → confirma | La acción `confirmar-cita` llama a la misma función en las dos plataformas; maneja `201`, `409` y `422` igual (§8.2) | PR #41: 409 probado en Web y 422 en Móvil, con los datos conservados |

Lo único que cambia entre plataformas es el `componente` (y props de presentación como `columnas`), que es justo lo que la tabla R1–R8 dice que debe cambiar.

## 6.5 Del PSM a la pantalla: el Renderer

El `Renderer` (`frontend/src/render/Renderer.jsx`) asigna cada nodo PSM al componente React del catálogo de su plataforma (`render/web/index.js` o `render/movil/index.js`). Si un `componente` no existe en el catálogo, muestra un aviso visible ("Sin componente "X" en el catálogo de esta plataforma") y el resto de la página sigue funcionando. Lo comprobé quitando `PanelResumenLateral` del catálogo.

Un nodo PSM real, el mismo `SeleccionUnica` de empleado de §5.3, ya transformado para Móvil (R2):

```json
{
  "componente": "ListaVertical",
  "id": "seleccion-empleado",
  "props": {
    "etiqueta": "¿Quién te atiende?",
    "campo": "empleadoId",
    "obligatorio": true,
    "opciones": [
      { "valor": "luis", "titulo": "Luis" },
      { "valor": null, "titulo": "Cualquiera disponible" }
    ]
  },
  "hijos": []
}
```

## 6.6 Pruebas

`modelado/transformaciones/pruebas/aPSM.test.js` (12 pruebas) y `aPIMPanel.test.js` (7 pruebas, R9–R12):

- La tabla R1–R8 en Web y en Móvil, componente por componente.
- Conformidad con C4 y que cada nodo PSM lleva la etiqueta y las `props` de su nodo PIM.
- Estructura, campos, obligatoriedad y acciones iguales en las dos plataformas (§6.4).
- `Sin regla web para ListaDatos` y `Sin regla movil para Navegacion`, y una plataforma desconocida.
- Pureza: `aPSM` no modifica el PIM.
