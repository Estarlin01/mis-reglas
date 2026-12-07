# Base de conocimiento · índice

Repositorio **público**: aquí solo va lo general (reglas, herramientas, aprendizajes, plantillas). Nunca datos reales, saldos, claves, nombres de personas ni detalles privados de una app: eso va en el repositorio privado de cada proyecto o en Notion.

`CLAUDE.md` y `AGENTS.md` (raíz) se cargan en cada sesión, por eso son cortos. Este índice y los documentos de abajo **se leen solo cuando la tarea los necesita**, para no gastar contexto.

| Documento | Léelo cuando… |
|---|---|
| [FLUJO.md](FLUJO.md) | Empiezas o cierras una tarea, delegas en otra IA o dejas un traspaso |
| [HERRAMIENTAS.md](HERRAMIENTAS.md) | Vas a elegir un plugin, skill o conector, o te preguntas si instalar uno |
| [ECONOMIA.md](ECONOMIA.md) | Vas a delegar en Codex, lanzar subagentes o abrir una sesión larga |
| [APRENDIZAJES.md](APRENDIZAJES.md) | Vas a tocar publicación, revisiones, sesiones o un control de seguridad |
| [PROYECTOS.md](PROYECTOS.md) | Abres un proyecto o necesitas saber dónde está su estado |
| [../plantillas/](../plantillas/) | Creas un proyecto nuevo o una entrada de Notion |

## Dónde vive cada cosa

| Qué | Dónde | Quién lo lee |
|---|---|---|
| Reglas generales | `mis-reglas`: `CLAUDE.md` (Claude Code) y `AGENTS.md` (Codex) | Cada sesión, vía `~/.claude/` y `~/.codex/` |
| Reglas y estado de un proyecto | Su repo: `AGENTS.md`, `CONTINUE.md`, `CLAUDE.md` | Claude Code y Codex al abrirlo |
| Registro de cambios entre IAs | Notion · Bitácora del ecosistema | ChatGPT, Claude y Codex |
| Preferencias personales | Memoria de Claude | Claude |
| Procedimientos repetibles | Skills (`.claude/skills/`, `~/.agents/skills/`) | La herramienta que las descubre |

Solo sobrevive lo que está en Git o en Notion: el contenedor de la nube y `~/.claude` se borran.

## Cómo crece (el ciclo diario)
1. Al cerrar una tarea, si aprendiste algo que sirve en otros proyectos, añade 1–2 líneas con fecha a `APRENDIZAJES.md` (o a `HERRAMIENTAS.md` / `ECONOMIA.md` si toca) en una rama y abre un PR. Lo específico de un proyecto va en su `CONTINUE.md`.
2. La revisión semanal del lunes (en Notion) lee la Bitácora, poda lo obsoleto aquí y sube a `CLAUDE.md`/`AGENTS.md` solo lo que se usa en casi toda sesión.
3. Cada línea que se carga en cada mensaje cuesta contexto: ante la duda, deja el detalle en un documento de este directorio y deja en la raíz solo un puntero.
