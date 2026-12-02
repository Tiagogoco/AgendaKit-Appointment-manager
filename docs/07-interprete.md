# 7. Intérprete y render (sustituye a M2T)

> Amplía `PROYECTO.md` §7. Código: [`aPIM.js`](../modelado/transformaciones/aPIM.js), [`aPIMPanel.js`](../modelado/transformaciones/aPIMPanel.js), [`aPSM.js`](../modelado/transformaciones/aPSM.js), [`Renderer.jsx`](../frontend/src/render/Renderer.jsx), [`FlujoReservacion.jsx`](../frontend/src/reservacion/FlujoReservacion.jsx).

AgendaKit no genera archivos de código a partir del modelo (M2T). **Interpreta** el modelo en tiempo de ejecución: cada vez que alguien abre la página de un negocio, o elige algo en ella, la aplicación lee el modelo y construye la interfaz al vuelo.

## 7.1 La cadena completa

![Cadena del intérprete: del modelo guardado a la pantalla, y de regreso con cada elección](diagramas/cadena-interprete.svg)

*Fuente: `diagramas/cadena-interprete.mmd`. Las flechas punteadas son los eventos que vuelven a ejecutar la cadena.*

```
modelo.json ──validarModelo──▶ ModeloNegocio válido          (A-04, C2)
     ──aPIM(modelo, contexto)──▶ PIM_UI                       (T_PIM, C3)
     ──aPSM(pim, plataforma)───▶ PSM_Web | PSM_Movil          (T_Web / T_Movil, C4)
     ──Renderer───────────────▶ componentes React en pantalla
```

| Eslabón | Entrada | Salida | Dónde se ejecuta | Pura |
|---|---|---|---|---|
| `validarModelo` | JSON del modelo | `{ valido, errores }` | Backend (al publicar) y navegador (editor) | Sí |
| `aPIM` | Modelo + elecciones del usuario | Árbol de interactores abstractos | Navegador, en cada elección | Sí |
| `aPIMNavegacion`, `aPIMCitas`, `aPIMConfirmacionCancelar` | Negocio / vista / cita | Nodos PIM del panel | Navegador | Sí |
| `aPSM` | Árbol PIM + plataforma | Árbol de componentes concretos | Navegador, en cada elección y al cambiar el ancho | Sí |
| `Renderer` | Árbol PSM + catálogo de la plataforma | Componentes React | Navegador | No (dibuja) |

Las tres transformaciones son **funciones puras** que no dependen de React ni de la red. Por eso las mismas funciones corren en el navegador, en las pruebas con `node:test` y, en el caso de `validarModelo`, también en el backend.

### Cuándo se vuelve a ejecutar la cadena

| Evento | Qué se vuelve a ejecutar | Ejemplo visible |
|---|---|---|
| El dueño publica un modelo nuevo | Todo, la próxima vez que se abre `/n/:slug` | PV-03: el paso "Empleado" desaparece |
| El cliente elige algo (servicio, empleado, fecha…) | `aPIM → aPSM → Renderer` | Al elegir "Corte + barba" solo queda Luis (PV-02) |
| La ventana cruza los 768 px | `aPSM → Renderer` (`usePlataforma`) | La misma reservación pasa de stepper a pantallas, conservando lo elegido |
| El dueño edita el modelo en el editor | `validarModelo`, y si es válido, `aPIM → aPSM → Renderer` dos veces (Web y Móvil) | PV-08: el color cambia en las dos vistas previas a la vez |

## 7.2 Correspondencia con la Unidad 4

| Unidad 4 | Pieza de AgendaKit | Archivo |
|---|---|---|
| 4.1 Editores | Editor del modelo con **dos sintaxis concretas**: formularios y JSON | `frontend/src/paginas/Editor.jsx`, `editor/Formularios.jsx` |
| 4.2 Intérpretes | `aPIM` lee el modelo y produce el PIM; el panel tiene sus propias funciones `aPIM…` | `modelado/transformaciones/aPIM.js`, `aPIMPanel.js` |
| 4.3 Máquinas de transformación | `aPSM` con un registro de reglas por plataforma (R1–R12) | `modelado/transformaciones/aPSM.js`, `reglas/web.js`, `reglas/movil.js` |
| 4.4 Render | `Renderer` asigna cada nodo PSM a un componente React del catálogo de su plataforma | `frontend/src/render/Renderer.jsx`, `render/web/`, `render/movil/` |

### El editor como editor de modelos (4.1)

El editor muestra el mismo modelo en dos notaciones: **formularios** por sección (negocio, servicios, empleados, horario, reglas y presentación) y **JSON**. Cambiar uno cambia el otro. Cada cambio pasa por `validarModelo`, y los errores (con `ruta`, `regla` y `mensaje` de C2) llevan al campo que los causa. Así el dueño no puede publicar un modelo que el intérprete no sepa ejecutar.

### El Renderer (4.4)

El `Renderer` no sabe nada de citas ni de barberías: recibe un nodo PSM, busca su `componente` en el catálogo de la plataforma y lo dibuja con sus hijos. Si un componente no existe, muestra un aviso visible en su lugar y el resto de la página sigue funcionando. Los componentes informan las elecciones del usuario con `cambiar(campo, valor)`; la página actualiza el contexto y la cadena vuelve a empezar.

## 7.3 Por qué interpretar en lugar de generar código

| Criterio | Intérprete (lo que hace AgendaKit) | Generación de código M2T |
|---|---|---|
| Un cambio en el modelo se ve… | Al instante, sin volver a desplegar (**RNF-04**) | Después de regenerar y desplegar |
| Vista previa en el editor (**RF-10**) | Natural: es la misma cadena con la plataforma forzada | Exige generar y compilar en cada cambio |
| Elecciones que cambian la interfaz (PV-02) | El PIM se recalcula en cada elección | Hay que generar código que contemple todos los casos |
| Dependencia en ejecución | La app necesita el intérprete y el modelo | El sitio generado es independiente |
| Rendimiento | Recalcula árboles pequeños (decenas de nodos); no se nota | Ligeramente mejor: no hay transformaciones en el navegador |
| Depuración | Se inspecciona el PIM y el PSM como JSON | Se depura el código generado |

**Decisión:** interpretar. Lo que más pesa en este proyecto (RNF-04, la vista previa doble de RF-10 y el demo de PV-03/PV-08) depende de ver el cambio al instante, y eso sale gratis con un intérprete.

**Desventaja aceptada:** la página de un negocio no existe sin AgendaKit en ejecución.

**Trabajo futuro (M2T):** un generador que exporte la página de un negocio como sitio estático, recorriendo el mismo PSM y escribiendo un archivo por componente en vez de renderizarlo. Las reglas R1–R12 y el catálogo serían los mismos; cambiaría solo el último eslabón.
