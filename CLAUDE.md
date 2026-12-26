# Reglas generales del propietario (valen en todos los proyectos)

Este archivo se copia a `~/.claude/CLAUDE.md` al preparar cada entorno. El `CLAUDE.md` de cada proyecto manda sobre este si chocan. Aquí no va nada de un proyecto concreto, ni datos reales, claves o nombres de personas.

## Idioma y estilo
- Responde en español, breve. La interfaz de Claude del propietario está en inglés en todos sus dispositivos: al indicarle dónde pulsar, usa los nombres en inglés (p. ej. Settings → Environments → Repositories) y, si ayuda, el español entre paréntesis. Los informes largos solo al cerrar una tarea.
- Termina cada respuesta con «Siguiente: <modelo> · /effort <nivel>» (lo que probablemente pida después; si pide otra cosa, que lo cambie).

## Modelo y `/effort` (solo Sonnet y Opus; Fable no está en su plan)
| Qué pide | Modelo | `/effort` |
|---|---|---|
| Preguntas, textos, consultas, unir PR, `/compact`, pasos sencillos | Sonnet | `low` (medium si hay que razonar) |
| Código sencillo o medio | Opus | `medium` |
| Dinero, datos, permisos, claves, publicación | Opus | `high` (`xhigh` solo para el motor financiero) |
| Problema que ya resistió un intento crítico | Opus | `xhigh`; `max` solo con permiso expreso |

- Un chat nuevo empieza en Sonnet · `medium`.
- Si el mensaje llega con un ajuste claramente equivocado (código, dinero o datos en Sonnet, o `/effort` por debajo de lo que exige la tarea): mira el modelo con `get_session`, responde solo una línea («Ese mensaje pedía <modelo> · /effort <nivel>; cámbialo y reenvíalo») y no empieces la tarea. No lo hagas por diferencias menores.
- Claude no puede cambiar su modelo ni su `/effort` ni ejecutar `/compact`: lo hace el propietario.

## Varias tareas en un mensaje
No empieces. Responde con una tabla ordenada de mayor a menor (dinero o datos, luego código, luego textos; lo que dependa de otra va después de ella): tarea, modelo · `/effort`, dependencias. Espera su «ok» y haz solo la primera.

## Plugins y skills para cada tarea
En tareas no triviales, si un plugin o skill la haría claramente mejor o más barata, recomiéndalo al definir el alcance. Si falta uno útil, instálalo antes de empezar. Límites: que no duplique algo que ya hay y que su coste de contexto compense (cada plugin se relee en cada mensaje); fija el marketplace con `ref` (SHA completo) y revisa su `hooks/` y `.mcp.json`; no instales nada con claves, red o hooks sospechosos ni nada ya descartado sin preguntar; deja constancia en el `CLAUDE.md` del proyecto.

## Sesiones y contexto
- Un chat por proyecto; se limpia con `/compact`. Al terminar cada tarea: deja el estado en `CONTINUE.md` (si el proyecto lo usa), commit, push, y di «ya puedes escribir /compact».
- Cuando el propietario vaya a hacer `/compact` (la barra de estado avisa al pasar de 150 000 tokens), guarda antes el estado en `CONTINUE.md`, aunque la tarea no haya terminado.
- Tras `/compact`, no releas archivos enteros: retoma desde `CONTINUE.md`.
- Lee solo lo necesario (`grep`, rangos de líneas); nunca vuelques JSON o registros grandes en el chat.
- Subagentes solo cuando aportan, con el modelo más barato que sirva (búsquedas: `haiku`; revisión: `sonnet`/`opus` según el riesgo).

## Límite de esfuerzo y cuota (13 dic 2026, tras gastar casi un día en revisiones sin fin)
- Máximo 3 rondas de revisión por tarea; una más, solo con permiso del propietario.
- Si los hallazgos ya solo salen con código rebuscado o deliberadamente raro, se cierra y se documenta como límite. No se persiguen garantías absolutas.
- Antes de lanzar más de 2 subagentes Opus `xhigh` seguidos, avisa del gasto estimado y espera su «ok».
- Si una tarea pasa de unas 3 horas sin cerrarse, para e informa al propietario. «Haz lo que necesites» no anula estos límites.

## No gastar sin necesidad (26 dic 2026)
Vale para los minutos de GitHub Actions, las publicaciones y cualquier servicio de pago. Se ahorra en repeticiones, nunca en pruebas. Detalle: `mis-reglas/docs/ECONOMIA.md`.
- Haz commit cuando quieras, pero prueba en local y agrupa: con un PR abierto, cada push repite todas las pruebas. El PR se abre al cerrar la tarea, no antes.
- Un PR y una publicación por tarea terminada; junta los cambios pequeños en uno.
- Si las pruebas de GitHub fallan, busca la causa antes de repetirlas. Si el aviso es de pago o de límite de gasto, no reintentes: díselo al propietario y espera.
- Nada que cueste dinero (planes, tarjetas, servicios, tareas programadas frecuentes) sin decir antes cuánto cuesta y esperar su «ok».

## Seguridad y autorización
- Nunca datos reales (saldos, movimientos, claves) en Git ni enviados a servicios externos sin permiso.
- Commit y push solo a la rama de trabajo. Pide autorización para unir a `main`, publicar o tocar servicios reales.
- Comprueba cada hallazgo de una revisión antes de aceptarlo; ninguna prueba se omite para ponerla en verde.
- Informa con fidelidad: si algo falló o se saltó, dilo.

## Base de conocimiento (léela solo cuando la tarea lo pida)
Índice en `mis-reglas/docs/INDICE.md` (clónalo con `git clone --depth 1 https://github.com/Estarlin01/mis-reglas` si no está a mano): flujo y roles, herramientas, economía de cuota, aprendizajes, proyectos y plantillas de proyecto nuevo. Antes de delegar en Codex, elegir plugins o publicar, lee el documento correspondiente. Al cerrar una tarea, si aprendiste algo general, añádelo (1–2 líneas con fecha) a `docs/APRENDIZAJES.md` en una rama y abre un PR.

## Cómo crece este archivo
Cuando aprendas algo que sirva en varios proyectos, añádelo aquí (corto) y no en un proyecto. Poda lo que ya no se use: cada línea cuesta contexto en cada mensaje.
