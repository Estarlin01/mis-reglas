# Reglas de trabajo de <proyecto>

Estas instrucciones se aplican a todo el repositorio. `CLAUDE.md` remite aquí para que Claude, Codex y cualquier otra herramienta sigan las mismas reglas. Las reglas generales del propietario están en `~/.codex/AGENTS.md` y `~/.claude/CLAUDE.md` (repositorio `mis-reglas`); este archivo manda si chocan.

- Objetivo: <una frase: qué es la app y para quién>.
- Qué es real y qué es de prueba: <producción, ensayo, demo; qué datos son ficticios>.
- Cómo se publica: <manual/automático, dónde, quién autoriza>. Subir código no equivale a actualizar la app publicada.
- Protegido (no cambiar sin autorización): <archivos, motores, tablas, conexiones>.
- Pruebas: `<comando>`; deben pasar antes de dar algo por terminado.
- Nunca guardar claves, tokens, snapshots reales ni archivos de entorno en Git.
- Trabaja en rama propia, revisa el diff y actualiza `CONTINUE.md` al terminar. No sobrescribas ramas de otra IA.
