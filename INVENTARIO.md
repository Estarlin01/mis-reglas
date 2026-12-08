# Inventario de lo que Claude usa para trabajar (28 nov 2026)

Regla: solo se conserva lo que está en Git o en Notion. `~/.claude` y todo el contenedor se borran.

## A salvo (en Git)
| Qué | Dónde |
|---|---|
| Reglas generales (modelo y `/effort`, varias tareas, plugins, sesiones, seguridad, interfaz en inglés) | `mis-reglas/CLAUDE.md` |
| Reglas de Mi Finanzas (Codex por niveles, herramientas, equipos, app real, iOS) | `mi-finanzas/CLAUDE.md`, `AGENTS.md` |
| Estado y traspasos | `mi-finanzas/CONTINUE.md` |
| Plugins del proyecto y permisos | `mi-finanzas/.claude/settings.json` |
| Skills sueltas (liquid-glass, database-migrations, postgres-patterns, web-perimeter) | `mi-finanzas/.claude/skills/` |
| Reinicios extra de Codex | `mi-finanzas/.claude/codex-reinicios.json` |
| Comprobación de sesión y nivel de Codex | `mi-finanzas/scripts/comprobar-sesion.mjs`, `scripts/codex-nivel.mjs` |
| Mods de Claude Code y sus pruebas | `mis-reglas/mods/`, `mis-reglas/pruebas/` |

## Fuera de Git (guardado en otro sitio)
| Qué | Dónde | Riesgo |
|---|---|---|
| Script de preparación «Mi finanzas» (instala Codex, TS 6, plugins, copia mis-reglas) | Settings → Environments | Sin copia en Git |
| Plugins `@synced` (vercel, ralph-loop, playwright, Notion, context7) | Cuenta claude.ai | Se cargan aunque el proyecto los marque `false` |
| Bitácora y decisiones | Notion «Bitácora del ecosistema» | Bajo |
| `~/.codex/config.toml` | Lo recrea el script | Bajo |

## Perdido o sin terminar
| Qué | Estado | Qué hacer |
|---|---|---|
| Mods `director`, `barra-informe`, `freno-seguridad` (sustituyen a `control-contexto` y `aviso-modelo`) | En la rama `claude/mods-copiloto` (7 dic), con PR | Unir a `main` con autorización; el script del entorno los instala y retira los viejos |
| `~/.claude/CLAUDE.md` del Mac | Tiene una versión improvisada de 11 líneas | Cambiarla por la de `mis-reglas` (41 líneas) |
| Commit `79e1950` (regla de recomendar e instalar plugins) | En la rama `claude/dazzling-goldberg-wjs3xv`, no en `main` | Unir a `main` con autorización |
| Prueba del script en sesión nueva sin `mis-reglas` adjunto | Sin resultado | Repetir la prueba |
| Script en Finca Plátano, Mi Vida 360, Default, ensayo Supabase | Pendiente | Después de la prueba |
| Recortar reglas duplicadas de `mi-finanzas/CLAUDE.md` | Pendiente | Después de la prueba |
