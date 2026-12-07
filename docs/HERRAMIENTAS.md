# Herramientas: cuál usar y cuál no

Regla: **la mejor herramienta para cada tarea; si dos hacen lo mismo, se queda una.** En cada informe, di qué plugins, skills y agentes usaste (con su modelo). Cada plugin y skill instalado se relee en cada mensaje: solo compensa si ahorra más de lo que cuesta.

## Por tarea (decisión del 28 nov 2026, de Mi Finanzas, aplicable a otros proyectos de código)
| Tarea | La mejor | No usar (duplica) |
|---|---|---|
| Implementar con peso | Codex (`codex:codex-rescue` / `task --write`) según nivel | — |
| Revisar código | Codex `review` / `adversarial-review`; sin cuota o como segunda opinión: agentes de `pr-review-toolkit` | `superpowers:requesting-code-review` |
| Seguridad (claves, permisos, base de datos) | `/security-review` integrada | `security-guidance` |
| Depurar un fallo | `superpowers:systematic-debugging` | — |
| Pruebas nuevas | `superpowers:test-driven-development` (la prueba que reproduce el fallo, antes del arreglo) | — |
| Antes de decir «terminado» | `superpowers:verification-before-completion` + la prueba del proyecto | — |
| Diseño de pantallas | `frontend-design`, respetando el estilo ya decidido | — |
| Ver la app y capturas | Playwright instalado en el entorno | plugin `playwright` |
| Navegar código JS/TS | `typescript-lsp` (usa TypeScript 6; con la 7 no arranca) | — |
| Documentación de librerías | Conector Context7 | plugin `context7` |
| Buscar o leer páginas web | Conector Firecrawl | agente `web-fetch` (solo si falla) |
| Informes con varias fuentes | Skill `deep-research` | — |
| PDF, Excel, Word, PowerPoint | Skills `pdf`, `xlsx`, `docx`, `pptx` | — |
| Archivos enormes (JSON, registros) | `headroom` | — |
| Bitácora y notas | Conector Notion | plugin `Notion` |
| Publicar la web | Conector Netlify (con autorización) | plugin `vercel` si la app no usa Vercel |
| Tareas en bucle sin supervisión | No se usan | `ralph-loop` |
| Probar con la sesión real del propietario | `chrome-browser`, `built-in-browser`, `computer-use`: solo con su computadora conectada | — |

## Antes de instalar algo
1. ¿Duplica algo que ya hay? Entonces no.
2. ¿Su coste de contexto compensa?
3. Fija el marketplace con `ref` (SHA completo) y revisa sus `hooks/`, `scripts/hooks/` y `.mcp.json`.
4. Nada con claves, red o hooks sospechosos. Nada de lo ya descartado sin preguntar.
5. Deja constancia en el `CLAUDE.md` del proyecto y actualiza la tabla.

## Descartado (no reinstalar sin preguntar)
- **ECC** (`ecc@ecc`): su listado de skills y agentes, casi todo de lenguajes que no se usan, pesaba en cada mensaje y no sustituía nada. Se rescataron 4 skills sueltas útiles, sin su plugin ni hooks.
- **`security-guidance`**: guarda copias de los cambios sin commit dentro de `.git/objects`, lo que choca con «nunca datos reales en Git».
- **`netlify-skills`**: añade un segundo servidor de Netlify.
- **Gemini CLI**: ya no permitido con el plan del propietario.

## Piezas que viven fuera de Git (riesgo: se pierden)
- Script de preparación del entorno en la nube (Settings → Environments): instala Codex, TypeScript 6, plugins y copia las reglas. **No está en Git**; guarda una copia en el repo cuando se pueda.
- Plugins `@synced` de la cuenta de claude.ai: se cargan aunque el proyecto los marque en `false`.

## Mods propios (`mods/`)
- `control-contexto`: muestra el contexto usado y avisa al pasar de 150 000 tokens.
- `aviso-modelo`: avisa si el mensaje parece pedir otro modelo o `/effort`. Solo avisa; sin probar a fondo.

## Skills del propietario
- `cambio-seguro-apps`: flujo de cambio seguro para sus apps (código, base de datos, despliegue). Aplica a cualquier cambio en una de ellas.
- Para Codex, los procedimientos repetibles se guardan en `~/.agents/skills/<nombre>/SKILL.md`.
