# Cómo trabajamos

Estas reglas aplican a los dos desarrolladores, sean personas o agentes de IA.

## Antes de empezar cualquier tarea

1. Leer la sección de `docs/PROYECTO.md` que indica la tarea.
2. Revisar `docs/CONTRATOS.md` si la tarea produce o consume datos del otro desarrollador.
3. Confirmar que las tareas de las que depende ya están terminadas (columna "Depende de").
4. Mover la tarea (o su issue) a "En progreso".

## Ramas

- `main` siempre funciona. Nadie hace push directo a `main`.
- Una rama por tarea: `<id-tarea>-<descripcion-corta>`

```
a-03-metamodelo
b-05-reglas-movil
```

## Commits

Formato [Conventional Commits](https://www.conventionalcommits.org/es/) con el ID de la tarea:

```
feat(modelado): agrega restricción duracionValida [A-04]
fix(frontend): el resumen móvil no colapsaba [B-07]
docs: diagrama de estados de la cita [B-12]
```

Tipos: `feat`, `fix`, `docs`, `test`, `refactor`, `chore`.

## Pull requests

- Un PR por tarea.
- El título lleva el ID: `[A-03] Metamodelo en JSON Schema`.
- La descripción incluye:
  - Qué se hizo.
  - Cómo probarlo.
  - Checklist de criterios de aceptación de la tarea, marcados.
- **El otro desarrollador revisa y aprueba** antes de hacer merge. Si en 24 h no hay revisión, se puede hacer merge y avisar.
- Se usa *squash merge*.

## Cambios a los contratos

`docs/CONTRATOS.md` es un acuerdo entre los dos. Para cambiarlo:

1. Abrir un PR que solo modifique `CONTRATOS.md`, con la etiqueta `contrato`.
2. Explicar por qué y qué código se ve afectado.
3. Esperar la aprobación del otro desarrollador.
4. Solo después, cambiar el código.

## Documentación

- Cada tarea de código actualiza la sección de `docs/0X-*.md` que le corresponde, aunque sea con un párrafo.
- Los diagramas se guardan en `docs/diagramas/` como imagen **y** como fuente (`.mmd`, `.drawio`, `.cttx`, etc.).
- Ninguna sección se deja para el último día.

## Reglas de alcance

- Si algo no está en la tabla de alcance de `docs/PROYECTO.md` §0, no se implementa. Se anota en "Trabajo futuro".
- Si una tarea resulta más grande de lo previsto, se divide y se avisa al otro desarrollador antes de seguir.

## Estilo de código

- JavaScript moderno (ES modules), sin TypeScript para mantener el proyecto ligero.
- Prettier con la configuración del repo; ESLint sin errores antes del PR.
- Nombres de dominio en español (`servicio`, `empleado`, `cita`); términos técnicos en inglés cuando son estándar (`router`, `hook`, `props`).
- SQL sin comentarios.
- Nada de secretos en el repo: todo va en `.env`, y `.env.example` se mantiene al día.

## Tablero

Usen GitHub Projects con las columnas **Pendiente → En progreso → En revisión → Hecho**. Cada tarea de `docs/tareas/DEV-A.md` y `DEV-B.md` se convierte en un issue con su ID, asignado a su dueño y con el hito (H1, H2, H3) como *milestone*.
