# Proyectos: dónde está cada uno

Solo punteros, sin datos reales. El estado vive en el `CONTINUE.md` de cada repo y los cambios en la Bitácora de Notion. Si un dato aquí contradice el repo del proyecto, manda el repo.

| Proyecto | Qué es | Repo | Estado y reglas |
|---|---|---|---|
| Mi Finanzas 2.0 | App de finanzas personales (web publicada + app iOS mínima) | `Estarlin01/mi-finanzas` | `CONTINUE.md`, `AGENTS.md`, `CLAUDE.md` del repo; Bitácora |
| Finca Plátano | App de la finca (captura sin señal, reportes, respaldos) | `Estarlin01/finca-platano` | Ya tiene `AGENTS.md`, `CLAUDE.md` y `CONTINUE.md`, con el flujo de Codex por niveles y `scripts/codex-nivel.mjs`; Bitácora «Finca ·» |
| Mi Vida 360 | Centro de control personal (responsabilidades, proyectos, documentos, metas) | por completar | Sesión de revisión de `AGENTS.md` con pruebas de login pendientes (28 nov 2026) |
| Préstamos V2 | App hecha **para un tercero**, no son sus finanzas | por completar | No mezclar con los proyectos personales |

## Qué debe tener cada proyecto (ver `plantillas/`)
1. `AGENTS.md`: reglas propias, qué es real y qué es de prueba, cómo se publica y qué está protegido.
2. `CONTINUE.md`: estado actual, pendientes, siguiente tarea, orden de lectura de documentos.
3. `CLAUDE.md`: una línea que remite a los dos anteriores (más lo exclusivo de Claude Code).
4. Una entrada del proyecto en Notion enlazada a la Bitácora.

## Estado del despliegue de esta base de conocimiento (7 dic 2026)
- Mi Finanzas y Finca Plátano: ya tienen los tres archivos y el flujo de Codex por niveles. Las tablas de niveles, modos y herramientas están **duplicadas** en los dos `CLAUDE.md`; cuando se pruebe `mis-reglas`, dejar en cada proyecto solo lo propio y apuntar a `docs/ECONOMIA.md`.
- Mi Vida 360 y los demás: pendiente de añadir `AGENTS.md`/`CONTINUE.md` según la plantilla, y de completar su repo en esta tabla.
- Las reglas generales llegan a cada sesión solo si el script del entorno las copia (ver `HERRAMIENTAS.md`).
