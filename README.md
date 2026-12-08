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

Scripts locales: sin red, sin tokens, sin código de terceros. Nunca leen el contenido de `.env` ni guardan texto de los mensajes.

- `director`: antes de cada mensaje compara el modelo y el `/effort` actuales con la tabla de `CLAUDE.md` y avisa si falta nivel o si sobra (ahorro). Sube el nivel de una tarea de código si toca `supabase/`, `.env*`, `netlify.toml`, scripts de publicación, el motor o pagos. Añade a Claude una línea corta (~30 tokens) con la recomendación y, al abrir sesión, un resumen de `CONTINUE.md`, la rama, los cambios sin commit y la siguiente tarea. Aprende qué avisos ignoras (solo cuenta claves y veces) y los muestra menos. Si el proyecto tiene `scripts/codex-nivel.mjs`, lo ejecuta sin argumentos al abrir sesión y solo lee su salida.
- `barra-informe`: barra de estado con modelo · effort, contexto usado de 150 000, rama, `✓ al día` / `◐ pendiente` y costo estimado; cambia de símbolo y color al acercarse a 150 000. Al terminar una tarea dice «Ya puedes escribir /compact» o qué falta (CONTINUE.md, commit, push). Solo avisa.
- `freno-seguridad`: pide confirmación antes de push o merge a `main`, `gh pr merge`, publicar en Netlify, desplegar funciones o aplicar migraciones en Supabase y editar `.env*`. Bloquea `git push --force` y los commits con claves o tokens (o con un `.env`). Aviso más fuerte si es de datos y el nivel es bajo.

Interruptores (variables de entorno): `MR_MODS=0` apaga todos; `MR_DIRECTOR=0`, `MR_BARRA=0`, `MR_FRENO=0` apagan uno; `MR_ASCII=1` usa `[ok]`, `[!]`, `[x]` en lugar de ✓ ◐ ■; `MR_DIRECTOR_AUTO=1` deja que el Director suba solo el `/effort` (apagado por defecto); `MR_CODEX_NIVEL=0` no ejecuta `codex-nivel.mjs`.

Instalar (el script del entorno lo hace solo, y retira los mods viejos `control-contexto` y `aviso-modelo`):

    claude plugin marketplace add <carpeta de mis-reglas>
    claude plugin install director@mis-reglas --scope user
    claude plugin install barra-informe@mis-reglas --scope user
    claude plugin install freno-seguridad@mis-reglas --scope user

Pruebas: `node --test pruebas/mods.test.ts` (lógica, contra un repo de mentira en `/tmp`) y `claude plugin test mods/<mod>` (los hooks dentro del motor).

## Base de conocimiento

`docs/INDICE.md` organiza lo aprendido: flujo y roles, herramientas, economía de cuota, aprendizajes y proyectos. `plantillas/` trae los archivos base para un proyecto nuevo. Repositorio público: nunca datos reales ni privados.
