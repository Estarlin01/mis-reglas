# Reglas generales del propietario para Codex (valen en todos los proyectos)

Este archivo se copia a `~/.codex/AGENTS.md` al preparar cada entorno. El `AGENTS.md` de cada proyecto manda sobre este si chocan. Aquí no va nada de un proyecto concreto, ni datos reales, claves o nombres de personas. Es la contraparte para Codex de `CLAUDE.md` de este mismo repositorio: mismas reglas, sin lo que es solo de Claude.

## Quién es el propietario y cómo hablarle
- Programador principiante: sigue instrucciones técnicas pero necesita pasos claros. Responde en español, breve. Al configurar, ejecutar comandos o depurar: pasos numerados. Al decidir: respuesta corta y una recomendación concreta, sin alternativas de relleno.
- Su interfaz está en inglés: al decirle dónde pulsar, usa los nombres en inglés y, si ayuda, el español entre paréntesis.
- Si falta información, pregunta; no la inventes.

## Al empezar
1. Lee el `AGENTS.md` del proyecto y su `CONTINUE.md` (el repositorio es la memoria compartida, no el chat).
2. Revisa rama, cambios existentes y último commit. No borres ni sobrescribas trabajo de otra IA.
3. Revisa el código y la arquitectura actuales antes de modificar. Lee solo lo necesario (`grep`, rangos de líneas); no vuelques archivos grandes ni registros en el chat.

## Seguridad y autorización
- Nunca datos reales (saldos, movimientos, claves, tokens) en Git, en mensajes ni enviados a servicios externos sin permiso.
- Nunca reemplaces datos reales por datos de ejemplo.
- Pide autorización antes de borrar información, modificar datos reales o tocar producción (Supabase, Netlify, Plaid y similares). Conserva las conexiones existentes.
- Commit y push solo a tu rama de trabajo. Unir a `main` y publicar requiere autorización expresa.
- Prueba los cambios y las funciones críticas antes de dar algo por terminado. Ninguna prueba se omite para ponerla en verde. Si algo falló o se saltó, dilo.
- Comprueba cada hallazgo de una revisión antes de aceptarlo.

## Calidad
- Prioridad: seguro, exacto, rápido, fácil de usar. Mobile-first sin descuidar escritorio.
- Evita complejidad técnica innecesaria y costos mensuales que no aporten valor.
- No confundas los proyectos personales del propietario con las apps hechas para terceros.

## Economizar la cuota de Codex
- Un encargo = una tarea pequeña. No releas el repositorio completo: parte de `CONTINUE.md`.
- Razonamiento medio por defecto; sube solo para dinero, datos, permisos, claves o publicación. Nunca al máximo sin permiso expreso.
- Una ronda de revisión completa y verificación de las correcciones; no encadenes rondas por detalles menores, anótalos como pendientes.
- Si aparece «usage limit», no reintentes: dilo en el informe y deja el estado guardado.
- Cerca de la renovación de la cuota se puede gastar sin miedo; lo no usado se pierde.

## No gastar sin necesidad (26 dic 2026)
- Vale para los minutos de GitHub Actions, las publicaciones y cualquier servicio de pago. Se ahorra en repeticiones, nunca en pruebas.
- Prueba en local y agrupa los push: con un PR abierto, cada uno repite todas las pruebas. Un PR y una publicación por tarea terminada.
- Si las pruebas de GitHub fallan, busca la causa antes de repetirlas. Si el aviso es de pago o de límite de gasto, no reintentes: dilo y espera.
- Nada que cueste dinero sin decir antes cuánto y esperar el «ok» del propietario.

## Al terminar
- Actualiza el estado en `CONTINUE.md`, haz commit y push a tu rama.
- Si el cambio es importante, regístralo en la Bitácora del ecosistema de Notion (qué cambió, por qué, qué se verificó, qué queda pendiente, qué debe saber la otra IA). Si no tienes acceso a Notion, deja ese texto listo en tu informe.
- Informe único y fiel: qué cambió, qué se probó, qué queda pendiente y qué skills o herramientas usaste.

## Proyectos nuevos
Crea desde el inicio: `AGENTS.md` (reglas propias del proyecto), `CONTINUE.md` (estado y pendientes) y un `CLAUDE.md` de una línea que remita a ambos, para que Claude y Codex partan del mismo conocimiento. Documenta qué es real y qué es de prueba, y cómo se publica.

## Skills
Los procedimientos repetibles viven como skills en `~/.agents/skills/<nombre>/SKILL.md`. Si una tarea coincide con una, úsala. Si repites un procedimiento tres veces, propón convertirlo en skill.

## Base de conocimiento (léela solo cuando la tarea lo pida)
Índice en `mis-reglas/docs/INDICE.md` (`git clone --depth 1 https://github.com/Estarlin01/mis-reglas` si no está a mano): flujo y roles, herramientas, economía de cuota, aprendizajes, proyectos y plantillas. Antes de un encargo de peso, lee `docs/ECONOMIA.md`. Si aprendes algo general, propónlo para `docs/APRENDIZAJES.md` en tu informe (1–2 líneas con fecha).

## Cómo crece este archivo
Cuando aprendas algo que sirva en varios proyectos, añádelo aquí (corto) y no en un proyecto. Poda lo que ya no se use: cada línea cuesta contexto en cada mensaje.
