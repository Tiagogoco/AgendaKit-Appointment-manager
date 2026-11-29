# 11. Conclusiones

> Cierra la checklist de entrega de `PROYECTO.md` §13 ("Conclusiones: qué se automatizó, qué no, trabajo futuro"). Cada afirmación apunta al documento o archivo que la respalda. Si algo aquí difiere de `PROYECTO.md`, manda `PROYECTO.md`.

## 11.1 Qué se logró

AgendaKit es **una sola aplicación que produce una página de reservación distinta para cada negocio** a partir de un modelo. Con el mismo código, el modelo de la barbería (87 líneas de JSON) y el del consultorio (104) dan dos páginas con servicios, empleados, horarios, reglas y colores diferentes (`modelado/ejemplos/`). Cambiar el modelo desde el editor cambia la página pública sin volver a desplegar nada (RNF-04, PV-03).

La cadena que lo hace posible es la de `docs/07-interprete.md`:

```
modelo.json ──validarModelo──▶ ModeloNegocio válido ──aPIM──▶ PIM ──aPSM──▶ PSM Web | PSM Móvil ──Renderer──▶ pantalla
```

Estado de las pruebas sobre `main` (29 de noviembre de 2026, Node 20): **327 pruebas, todas pasan** (69 de `modelado`, 235 de `backend` y 23 de `frontend`). El detalle por requisito y por caso PV está en `docs/09-trazabilidad.md`.

---

## 11.2 Qué se automatizó

| Qué | Cómo se automatiza | Dónde |
|---|---|---|
| **Validar un modelo** | Un JSON Schema (149 líneas) más 10 invariantes de §4.2. La misma función corre en el servidor y en el navegador, y cada error trae ruta, regla y un mensaje que dice cómo corregirlo | `modelado/metamodelo/`, `modelado/validacion/`, `docs/04-dsl.md` |
| **Construir la interfaz de reservación** | `aPIM` genera el árbol abstracto desde el modelo y el contexto del usuario; `aPSM` aplica las reglas de la plataforma; el `Renderer` lo dibuja. No hay código por negocio (ver 11.4) | `modelado/transformaciones/`, `frontend/src/render/` |
| **Dos plataformas desde un mismo PIM** | El PSM Web y el Móvil salen del mismo árbol; se elige por ancho de pantalla (menos de 768 px es Móvil). Las reglas R1 a R12 deciden qué se conserva, qué se transforma y qué se reemplaza (R12, la vista semanal, se rediseña) | `docs/06-transformaciones.md` |
| **Variar entre negocios** | Todo lo que cambia entre negocios está en el modelo: el paso "Empleado" aparece o desaparece (`permitirElegirEmpleado`), las fechas y los horarios salen del horario general o del propio, el color de la marca sale de `presentacion` | `modelado/transformaciones/aPIM.js`, PV-02, PV-03, PV-10 |
| **Vista previa del editor** | Es la misma cadena con la plataforma forzada, dos veces; con el modelo inválido se muestra la última versión válida | `frontend/src/editor/VistaPrevia.jsx`, `docs/08-interaccion.md` |
| **Mostrar errores del modelo junto al campo** | El editor valida en cada cambio y enlaza cada error de `validarModelo` al campo que lo causó | `frontend/src/paginas/Editor.jsx`, `docs/07-interprete.md` §7.2 y `docs/08-interaccion.md` |
| **No empalmar citas** | La base de datos misma lo impide (restricción `EXCLUDE`), de modo que ni dos peticiones simultáneas pueden saltarse la regla (PV-05) | `backend/src/db/esquema.sql` |

---

## 11.3 Qué no se automatizó

Conviene decirlo con claridad, porque "basado en modelos" no significa que todo salga de un modelo:

- **No hay generación de código (M2T).** Es una decisión, no un olvido: se interpreta el modelo en ejecución. La comparación y la desventaja aceptada (la página de un negocio no existe sin AgendaKit en marcha) están en `docs/07-interprete.md` §7.3.
- **Las reglas de transformación y los componentes están escritos a mano.** R1 a R12 son funciones de JavaScript (unas 450 líneas en `modelado/transformaciones/`) y el catálogo de componentes son 25 archivos React (10 Web, 9 Móvil y 6 comunes). El modelo automatiza el **contenido** de la página, no las reglas que lo traducen.
- **El metamodelo no genera nada.** Es un JSON Schema, no un metamodelo de EMF/Ecore: de él no se genera el editor, ni los formularios, ni código. Los formularios del editor (`frontend/src/editor/Formularios.jsx`) están escritos a mano, así que si el metamodelo cambia hay que actualizarlos a mano.
- **El OCL no se ejecuta.** Las restricciones se documentan en OCL, pero se implementan a mano como 10 funciones de JavaScript, sin motor de OCL. Además hay una duplicación entre el esquema y esas funciones: `precioNoNegativo`, `intervaloValido`, `adelantoValido` y la parte `> 0` de `duracionValida` las rechaza antes el esquema, así que desde `validarModelo` nunca se disparan con su propio nombre (`docs/04-dsl.md` §2.1). Se dejaron por completitud y están probadas por separado.
- **El contrato C3 va por delante del código.** `CONTRATOS.md` ya dice que el `contexto` de `aPIM` incluye `inicio` y `cliente` (PR #45), pero `aPIM.js` y la página solo usan `servicioId`, `empleadoId` y `fecha`. Por eso el resumen del paso "Confirmar" todavía no muestra la hora elegida ni los datos del cliente, y `Paso.completo` siempre es `false` en "Horario", "Tus datos" y "Confirmar" (`docs/05-pim.md` §5.6).
- **La lógica de negocio del servidor es código tradicional.** El cálculo de disponibilidad, la API y el esquema de la base de datos no se derivan del modelo; solo se alimentan de sus datos.
- **Los diagramas y los documentos se dibujaron a mano.** Los árboles de tareas están en Mermaid, no en CTTE (issue #2), y la matriz de trazabilidad se escribió a mano y se verificó con scripts puntuales, sin una herramienta que la mantenga.
- **Parte de la validación fue manual.** Lighthouse, el rendimiento y el recorrido con teclado se corrieron a mano y con el mock (`docs/10-validacion.md` §10.7, problema 11). La prueba de usabilidad con compañeros **no se hizo** (§10.2).

---

## 11.4 Qué tan independiente del negocio quedó el código

La promesa central es "no se programa nada nuevo por negocio". Se comprobó buscando en el código fuente (sin pruebas, ejemplos, seed ni mock) cualquier nombre de un negocio concreto. Hay tres referencias:

| Archivo | Referencia | Valoración |
|---|---|---|
| `frontend/src/editor/Formularios.jsx` | Las etiquetas "Barbería" y "Consultorio" del selector `tipo` | Legítima: son los valores de la enumeración `TipoNegocio` del metamodelo |
| `frontend/src/App.jsx` | `/` redirige a `/n/barberia-el-filo` | **Defecto menor**: un valor por defecto de la demo escrito en el código |
| `frontend/src/panel/PanelLayout.jsx` | Si falta el negocio guardado, usa `barberia-el-filo` como respaldo | **Defecto menor**: igual, un valor de respaldo fijo |

El resto del código no sabe qué es una barbería. Los dos defectos no afectan a la ejecución normal (el negocio sale del login y de la URL), pero contradicen en el detalle la promesa; corregirlos es trabajo futuro (11.7).

---

## 11.5 Resultados frente a lo que se prometió

| Prometido | Resultado | Evidencia |
|---|---|---|
| PV-01 a PV-07 y PV-10 por la API | Pasan | `docs/09-trazabilidad.md` §3 |
| PV-08 y PV-09 en el editor y en la página | Pasan | `docs/10-validacion.md` §10.1 |
| Accesibilidad (meta: Lighthouse ≥ 90) | 100 en los 26 estados de T1 a T3, en Web y Móvil; T1 y T2 se completan solo con teclado | `docs/10-validacion.md` §10.3 (según ese documento; no se repitió) |
| Rendimiento (meta: carga en menos de 2 s en 4G simulado) | LCP de 0.75 a 1.74 s | `docs/10-validacion.md` §10.5 |
| Consistencia Web y Móvil | T1, T2 y T3 se completan en las dos; T1 con 5 pasos en las dos (4 sin el paso "Empleado") | `docs/10-validacion.md` §10.4 |
| Usabilidad con 3 a 5 compañeros | **No hecha**: el protocolo está listo | `docs/10-validacion.md` §10.2 |
| Reservar en 5 pasos o menos (RNF-02) | T1 tiene 5 pasos en Web y en Móvil (4 sin el paso "Empleado") | `docs/10-validacion.md` §10.4 |

---

## 11.6 Lo que dejó el proceso

- **Los contratos primero permitieron trabajar en paralelo.** El frontend se construyó contra un mock con la forma de `CONTRATOS.md` y, cuando existió la API, funcionó con ella: al juntar todo, el login, el panel, el editor y la reserva funcionaron contra el backend real sin cambiar ningún formato. Los cuatro ajustes de contrato del PR #45 (C1, C2, C3 y C6) documentan lo que el código ya hacía, salvo el de C3, que todavía no está implementado (ver 11.3).
- **Revisarse mutuamente encontró contradicciones entre documentos** que ningún compilador habría visto: `descripcion` estaba en `PROYECTO.md` §4.1 pero no en la tabla C1; el esquema y las restricciones OCL se duplicaban, y con el esquema primero el caso PV-07 habría reportado `schema` en vez de `duracionValida` (se resolvió quitando el múltiplo de 15 del esquema); y "horario propio del empleado" admitía dos lecturas (se implementó la misma en el backend y en `aPIM`: el empleado con horario propio solo atiende lo que lista). Esa última decisión no está en `PROYECTO.md` (RD-02 y §11.4 no la aclaran).
- **Apilar PR cobró un precio.** El trabajo se hizo en cadenas de ramas (cada tarea sobre la anterior), y juntarlo exigió 25 fusiones con tres conflictos manuales. Con ramas cortas desde `main` habría sido mucho más sencillo.
- **Las palabras clave de GitHub son en inglés.** "Cierra #N" no cerró ningún issue; hubo que cerrarlos a mano. En adelante, "Closes #N".

---

## 11.7 Trabajo futuro

**Cerrar lo que quedó a medias**
- Implementar el cambio de C3 (issue #54): que `aPIM` reciba `inicio` y `cliente` para que el resumen muestre la hora y los datos, y que `Paso.completo` se calcule en "Horario" y "Tus datos".
- Quitar el negocio por defecto de `App.jsx` y el respaldo de `PanelLayout.jsx` (11.4).

**Lo que `PROYECTO.md` declaró fuera del alcance** (§0): notificaciones (correo, SMS, WhatsApp), pagos o anticipos, varias sucursales por negocio, registro e historial de clientes, citas recurrentes, listas de espera y días festivos, app nativa (el PSM Móvil es la misma app React) y más de una zona horaria.

**Mejoras a la parte de MDD**
- **Un generador M2T** que exporte la página de un negocio como sitio estático, recorriendo el mismo PSM (`docs/07-interprete.md` §7.3): cambiaría solo el último eslabón de la cadena.
- **Generar los formularios del editor desde el metamodelo**, para que cambiar el esquema no obligue a editar a mano `Formularios.jsx`.
- **Un metamodelo y un motor de OCL formales** (Ecore/EMF), si el profesor lo exige, y resolver de una vez la duplicación entre esquema y restricciones (11.3).
- **Validar el contraste del `colorPrimario`.** El esquema acepta cualquier color hexadecimal; el tema oscuro lo ajusta para dibujarlo (`docs/10-validacion.md` §10.3), pero no se avisa al dueño si elige uno ilegible.

**Calidad y validación**
- **Aplicar la prueba de usabilidad** (issue #25).
- **Repetir Lighthouse y el rendimiento contra la API real** (hoy se midieron con el mock) y probar con un lector de pantalla real (`docs/10-validacion.md` §10.7, problemas 9 y 11).
- **Pruebas automáticas de los componentes de React** (hoy el frontend prueba solo lógica pura).

**Seguridad y operación** (las dos primeras quedaron anotadas en el PR #36, no en un documento del repositorio)
- Límite de intentos en el login y forma de revocar un token antes de que expire (hoy dura 8 horas).
- Migraciones de la base de datos (`npm run db:init` solo crea tablas).
- Despliegue público: se decidió demostrar el proyecto en local; el backend ya valida su configuración y sirve el frontend compilado (`README.md`, "Ejecución en modo producción").

---

## 11.8 Pendiente de la entrega

- **Cambio de C3 sin implementar** (Dev B, issue #54): `aPIM` y `FlujoReservacion.jsx` deben aceptar `inicio` y `cliente`, como ya dice `CONTRATOS.md`.
- **Issue #2:** redibujar los árboles de tareas en CTTE (o en la herramienta que pida el profesor) y la revisión del modelo de tareas por el Dev B.
- **Issue #25:** la prueba de usabilidad.
- **Decisiones abiertas de `PROYECTO.md` §14** que dependen del profesor: nombre definitivo del proyecto, formato de entrega de la documentación (PDF, Word o wiki) y herramienta de diagramas.
