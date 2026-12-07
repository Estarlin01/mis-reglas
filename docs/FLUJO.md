# Flujo de trabajo y roles

## Roles
- **Claude (jefe técnico).** Define alcance y prioridad, decide el nivel de la tarea, verifica cada hallazgo y responde ante el propietario. Hace por sí mismo los cambios pequeños.
- **Codex (ChatGPT Plus).** Implementa cambios con peso y hace la revisión independiente. Trabaja para Claude Code mediante el plugin oficial `codex@openai-codex`. Lee `AGENTS.md`, **no** `CLAUDE.md`: en cada encargo hay que copiarle las reglas del proyecto que afecten a la tarea.
- **ChatGPT.** Análisis, planificación y seguimiento (finanzas, prioridades, coherencia de documentación), y verificación de lo implementado. Se le encarga trabajo por la Bitácora de Notion (campo «Para la otra IA»).
- **El propietario** decide. Los roles no son exclusivos: cualquiera puede revisar y proponer. Si una IA no está de acuerdo, deja una entrada tipo *Propuesta* con su argumento; decide el propietario.
- Gemini quedó fuera (26 nov 2026): su CLI ya no se puede usar con el plan del propietario y no quiere pagar clave aparte.

## Al empezar una tarea
1. Lee `AGENTS.md` y `CONTINUE.md` del proyecto y las últimas entradas de la Bitácora de ese proyecto.
2. Comprueba rama, cambios existentes y último commit; contrasta lo publicado con `main`. No toques trabajo de otra IA.
3. Si la sesión es de Claude Code en un proyecto con Codex: `node scripts/comprobar-sesion.mjs` (si el proyecto lo tiene) y `codex login status`.
4. Define alcance, qué no se toca y cómo se verificará; elige el nivel (ver `ECONOMIA.md`).

## Durante
- Una sesión por tarea; trabaja en rama propia (`claude/…`, `feature/<herramienta>-<mejora>`). Commit y push solo a esa rama.
- Cambios con peso → Codex; cambios pequeños → Claude. Si Codex trabaja en segundo plano, espera a que termine antes de mirar el diff.
- **Commit antes de cada revisión**: la revisión contra una base solo ve lo que está en commits. Compara contra `origin/<rama-base>`, no contra un `main` local desactualizado.
- Revisión independiente en sesión nueva; verifica cada hallazgo antes de aceptarlo; una ronda completa y verificación de las correcciones.
- Tareas de dinero o datos: encargos pequeños, una tarea del plan por encargo.

## Al cerrar
1. `npm test` (o la prueba del proyecto) completo; si cambia la pantalla, probar en los equipos del propietario; si cambia lo publicado, construir y comparar con lo publicado.
2. Actualizar `CONTINUE.md` (estado, pendientes, siguiente tarea), commit y push a la rama.
3. Si el cambio es importante, una entrada en la Bitácora (ver plantilla). Decir con precisión hasta dónde llegó: propuesta, en rama, unido, publicado o verificado en producción; con PR y commit.
4. Archivar las sesiones auxiliares que abriste. Decir «ya puedes escribir /compact».

## Traspaso entre IAs
El repositorio es la memoria compartida, no el chat. Quien retoma debe poder trabajar sin el chat original: estado en `CONTINUE.md`, decisiones y evidencia en la Bitácora, y marcado claro de qué está **confirmado**, **pendiente** o **desactualizado**.

## Lo que siempre pide autorización
Unir a `main`, publicar (Netlify, funciones de Supabase), tocar datos o servicios reales, borrar información, subir un nivel de razonamiento al máximo y cualquier cambio de acuerdos existentes.
