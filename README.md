# mis-reglas

Reglas generales de trabajo con Claude, válidas en todos los proyectos. Sin datos reales.

Uso: desde el `CLAUDE.md` de un proyecto, o en el script de preparación del entorno en la nube:

    git clone --depth 1 https://github.com/Estarlin01/mis-reglas /tmp/mis-reglas && mkdir -p ~/.claude && cp /tmp/mis-reglas/CLAUDE.md ~/.claude/CLAUDE.md

Para Codex, el mismo script copia `AGENTS.md` a su carpeta global:

    mkdir -p ~/.codex && cp /tmp/mis-reglas/AGENTS.md ~/.codex/AGENTS.md

`CLAUDE.md` es para Claude y `AGENTS.md` para Codex: mismas reglas generales, sin lo que es solo de una herramienta. Si cambias una regla común, cámbiala en los dos.

## Mods (`mods/`)

- `control-contexto`: contexto usado en la barra de estado; aviso al pasar de 150 000 tokens.
- `aviso-modelo`: aviso si el mensaje parece código (Opus · medium) o dinero y datos (Opus · high). Solo avisa.

Instalar (el script del entorno lo hace solo):

    claude plugin marketplace add <carpeta de mis-reglas>
    claude plugin install control-contexto@mis-reglas --scope user
    claude plugin install aviso-modelo@mis-reglas --scope user

## Base de conocimiento

`docs/INDICE.md` organiza lo aprendido: flujo y roles, herramientas, economía de cuota, aprendizajes y proyectos. `plantillas/` trae los archivos base para un proyecto nuevo. Repositorio público: nunca datos reales ni privados.
