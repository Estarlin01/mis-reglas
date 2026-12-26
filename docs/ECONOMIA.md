# Economía de uso: no quedarse sin cuota, no pagar de más

## Principios
- La cuota de ChatGPT Plus (Codex) se renueva cada 5 h y cada 7 días; **lo que no se usa antes de la renovación se pierde**. Cerca de la renovación, gasta sin miedo; lejos de ella y con la ventana casi llena, reserva.
- El trabajo pesado de implementación va a Codex (gasta cuota de ChatGPT, no de Claude). Claude coordina, decide y verifica.
- Lo rutinario y repetible usa el modelo más barato que sirva (tareas programadas diarias: Sonnet).
- Sesiones largas cuestan mucho: una sesión de 600 000–800 000 tokens costó cientos de dólares y una agotó el límite semanal. Un chat por proyecto, `/compact` al terminar cada tarea o al pasar de ~150 000 tokens, y tras `/compact` retomar desde `CONTINUE.md`.
- Cambia de modelo justo después de `/compact`, no con el contexto lleno: la primera respuesta relee todo sin descuento.

## Modelo y `/effort` de Claude
| Qué pide | Modelo | `/effort` |
|---|---|---|
| Preguntas, textos, consultas, unir PR, pasos sencillos | Sonnet | `low` (`medium` si hay que razonar) |
| Código sencillo o medio | Opus | `medium` |
| Dinero, datos, permisos, claves, publicación | Opus | `high` (`xhigh` solo para el motor financiero) |
| Problema que ya resistió un intento crítico | Opus | `xhigh`; `max` solo con permiso expreso |

Subagentes: búsquedas y lecturas → `haiku`·`low`; revisores de nivel 3 → `sonnet`·`high`; revisores de nivel 4 o diseño de un plan crítico → `opus`·`high`/`xhigh`. No fijar `model` ni `effortLevel` en `settings.json` del repo (afectaría a todas las sesiones y tareas programadas).

## Niveles de Codex (se elige al definir el alcance; ante la duda, el más alto; nunca bajarlo)
| Nivel | Cuándo | Implementa | Revisa |
|---|---|---|---|
| 1 Ligero | Texto, documentación, CSS puntual | Claude | `review` con Sol |
| 2 Normal | Una función o pantalla acotada | Sol · `medium` | `review` con Sol |
| 3 Complejo | Varios archivos, lógica nueva | Sol · `high` | `review` con Sol; si cambia el diseño, también `adversarial-review` |
| 4 Crítico | Dinero o datos, permisos, claves, publicación | Sol · `high`, encargos pequeños | `review` y `adversarial-review` con Astra |

Por qué (medido el 29 nov 2026): Sol `high` rinde como Opus `high` o algo más y cuesta ~1/4 de Astra; Astra `medium` ≈ Opus `xhigh`; Astra `xhigh` casi no mejora y un solo encargo grande gastó el 60 % del cupo de 5 h. **Nunca Astra `xhigh`**, ni `max`/`ultra` sin permiso expreso tras fallar el nivel 4.

## Modos según el ritmo de gasto
- **Reserva**: una ventana ≥ 90 % y aún falta para renovarse (> 6 h la semanal, > 30 min la de 5 h). Niveles 1–3 sin Codex (implementa Claude, revisan los agentes de `pr-review-toolkit`); nivel 4 lo implementa Claude y solo `review`.
- **Ahorro**: una ventana pasa del 70 % y se gasta más rápido que el tiempo transcurrido (> 10 puntos), o no se pudo comprobar. Nivel 2 lo implementa Claude; nivel 3 sin revisión adversaria; nivel 4 solo `review`.
- **Normal**: en cualquier otro caso. Con un reinicio extra vigente no hay modo ahorro.
- Si Codex responde «usage limit»: no reintentes; revisa con los agentes de `pr-review-toolkit` y dilo en el informe.
- Herramienta: `node scripts/codex-nivel.mjs` (en los proyectos que la tienen) lee la cuota en `~/.codex/sessions`, sugiere nivel y modo.

## Minutos de GitHub Actions y publicaciones
- Los proyectos privados de una misma cuenta comparten lo incluido al mes: en GitHub Free, 12 USD, unos 2 000 minutos en Linux a 0,006 USD el minuto (documentación de GitHub, 25 dic 2026). Los repositorios públicos no gastan.
- Sin tarjeta, al acabarse se bloquean las pruebas de **todos** los proyectos privados hasta el siguiente ciclo, y con ellas la publicación si depende de ellas. El aviso habla de «payments have failed or your spending limit»: no significa que haya una deuda. Reintentar no sirve.
- Flujos de trabajo (`.github/workflows`), al crear o revisar uno: que se ejecute en el PR y en `main`, no en cada push de cada rama; `concurrency` con `cancel-in-progress` en los PR (nunca en el trabajo que publica); sin pruebas pesadas para cambios solo de documentación, salvo que la revisión sea obligatoria para unir; cachés de dependencias. Es un cambio de publicación (nivel 4): va en su propio PR.
- No se quitan pruebas para ahorrar: se quitan ejecuciones repetidas.

## Trampas medidas
- `review` y `adversarial-review` **gastan cuota sin dejar registro**: tras varias, la lectura se queda corta (la ventana de 5 h se agotó tras 4 revisiones con Astra).
- No encadenes rondas de revisión por detalles menores: una ronda completa, verificar las correcciones, y lo menor queda como pendiente.
- Después de la primera revisión con Astra, revisa las correcciones con Sol (salvo nivel 4).
- Una tarea programada diaria con el modelo grande costaba casi el doble por corrida que con Sonnet (≈0,90 frente a ≈0,49 USD del plan en una medición del 23 nov 2026); con control de copia, Sonnet basta.
- Por defecto en `~/.codex/config.toml`: Sol · `medium`. No pongas `review_model` ahí: mandaría sobre `--model`. `review` no acepta `--effort`.
- Distingue en el informe el modelo **pedido** del **comprobado** (el registro de la sesión de Codex da `model` y `effort` del turno; las revisiones no dejan registro).
