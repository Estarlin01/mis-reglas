# mis-reglas

Reglas generales de trabajo con Claude, válidas en todos los proyectos. Sin datos reales.

Uso: desde el `CLAUDE.md` de un proyecto, o en el script de preparación del entorno en la nube:

    git clone --depth 1 https://github.com/Estarlin01/mis-reglas /tmp/mis-reglas && mkdir -p ~/.claude && cp /tmp/mis-reglas/CLAUDE.md ~/.claude/CLAUDE.md

Para Codex, el mismo script copia `AGENTS.md` a su carpeta global:

    mkdir -p ~/.codex && cp /tmp/mis-reglas/AGENTS.md ~/.codex/AGENTS.md

`CLAUDE.md` es para Claude y `AGENTS.md` para Codex: mismas reglas generales, sin lo que es solo de una herramienta. Si cambias una regla común, cámbiala en los dos.

## Instalación general (una sola línea, la misma en todos los entornos)

Pégala en el script de preparación de cada entorno de la nube (Settings → Environments) y ejecútala una vez en cada Mac:

    git clone -q --depth 1 https://github.com/Estarlin01/mis-reglas /tmp/mis-reglas 2>/dev/null || git -C /tmp/mis-reglas pull -q; bash /tmp/mis-reglas/scripts/bootstrap.sh

`scripts/bootstrap.sh` copia `CLAUDE.md` a `~/.claude/` y `AGENTS.md` a `~/.codex/`, crea una configuración por defecto de Codex si no existe, instala los mods y las skills propias. Es idempotente y no toca ningún proyecto; si ya había un `CLAUDE.md` distinto, guarda una copia `.bak`. Opcional: `MR_CODEX=1` instala Codex; `MR_MODS=0` omite los mods. Como lo que cambia vive en este repositorio, mejorar una regla aquí la mejora en todos los entornos y proyectos, actuales y futuros, sin tocar los entornos otra vez.

Proyecto nuevo: `bash scripts/nuevo-proyecto.sh <carpeta> "<Nombre>"` crea `AGENTS.md`, `CONTINUE.md` y `CLAUDE.md` desde `plantillas/` sin sobrescribir nada.

## Mods (`mods/`)

- `control-contexto`: contexto usado en la barra de estado; aviso al pasar de 150 000 tokens.
- `aviso-modelo`: aviso si el mensaje parece código (Opus · medium) o dinero y datos (Opus · high). Solo avisa.

Instalar (el script del entorno lo hace solo):

    claude plugin marketplace add <carpeta de mis-reglas>
    claude plugin install control-contexto@mis-reglas --scope user
    claude plugin install aviso-modelo@mis-reglas --scope user

## Base de conocimiento

`docs/INDICE.md` organiza lo aprendido: flujo y roles, herramientas, economía de cuota, aprendizajes y proyectos. `plantillas/` trae los archivos base para un proyecto nuevo. Repositorio público: nunca datos reales ni privados.
