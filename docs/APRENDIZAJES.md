# Aprendizajes generales (de todos los proyectos)

Formato: una línea, con fecha y de dónde salió. Solo lo que sirve en otros proyectos; lo específico de una app va en su `CONTINUE.md`. Poda lo que deje de ser cierto.

## Sesiones, contexto y continuidad
- (28 nov 2026) Un chat por proyecto y una sesión por tarea; al terminar, archivar las auxiliares. Dejar sesiones abiertas «por si acaso» solo acumula coste y trabajo a medias.
- (28 nov 2026) El repositorio es la memoria compartida, no el chat: quien retoma debe poder trabajar sin el chat original.
- (28 nov 2026) El contenedor de la nube y `~/.claude` se borran. Todo lo que deba sobrevivir va en Git o en Notion; lo que vive en Settings (p. ej. el script del entorno) está en riesgo.
- (26 nov 2026) Codex no lee `CLAUDE.md`, solo `AGENTS.md`: las reglas comunes viven en `AGENTS.md` y `CLAUDE.md` remite a él; en cada encargo se copian a Codex las reglas del proyecto que afecten a la tarea.
- (26 nov 2026) La sesión de Codex se pierde al cerrarse un contenedor nuevo: comprobar `codex login status` al empezar, antes de pedir un código.

- (29 nov 2026) El flujo de Codex por niveles se copió entero de Mi Finanzas a Finca Plátano. Duplicar tablas en cada repo hace que un cambio de reglas llegue a un sitio y no a otro: lo común vive en `docs/ECONOMIA.md` y cada proyecto conserva solo lo propio.
- (7 dic 2026) Un mod puede leer el modelo y el `/effort` reales de cada petición (`turn.step`) y el costo estimado (`$.session.usage`), y puede cambiar el effort o el modelo de una petición; en `claude -p` los mods de usuario cargan al empezar el primer turno, no con `/context` suelto.
- (7 dic 2026) En expresiones regulares de JS, `\b` no reconoce letras con tilde («qué», «migración»): usar límites Unicode `(?<![\p{L}\p{N}_])…(?![\p{L}\p{N}_])` con la bandera `u`.

## Revisiones y calidad
- (26 nov 2026) La revisión contra una base solo ve lo que está en commits: commit antes de revisar, y comparar contra `origin/<rama-base>`, no contra un `main` local viejo.
- (26 nov 2026) Comprobar cada hallazgo antes de aceptarlo. Un hallazgo se puede descartar con motivo (p. ej. un límite propuesto que dañaba el rendimiento) y se anota como descartado en el informe.
- (25 nov 2026) Un control que «da éxito sin resultados» es peor que no tenerlo: si el servicio de análisis falla o la respuesta es inválida, el control debe **fallar cerrado** y bloquear la publicación. Probar: informe válido, alerta, error de servicio y respuesta inválida.
- (25 nov 2026) Anunciar «guardado» solo después de confirmar la persistencia (almacenamiento lleno o bloqueado); distinguir «guardado en el dispositivo» de «recibido por el servidor».
- (25 nov 2026) Reintentos y duplicados legítimos se distinguen con una identidad persistente por operación: dos gastos iguales y distintos crean dos IDs; reintentar la misma operación crea uno.
- (25 nov 2026) Una importación y su vista previa deben compartir la misma regla; si no, la vista previa acepta lo que el importador rechaza. Probar importar dos veces el mismo respaldo y verificar cero duplicados.
- (25 nov 2026) Un filtro de la interfaz no debe dar cifras aparentes: indicar el alcance (ciclo completo o filtrado) en pantalla y en las exportaciones.
- Probar con datos ficticios para reproducir errores; anotar por separado qué se observó con datos ficticios, en la pantalla real o en un estado bancario real.
- Lo automático que toca dinero o identidad debe ser 100 % seguro: solo con evidencia inequívoca; sin reglas «por parecido» sin preguntar. La decisión más reciente del propietario gana a una anterior que choque.

## Publicación
- (28 nov 2026) Subir código a un repositorio no actualiza la app publicada si el despliegue es manual. Antes de publicar, construir desde `main` y comparar con lo publicado; después, registrar deploy y versiones en la Bitácora.
- (28 nov 2026) Al publicar con el conector de Netlify, usar el **ID** del sitio y no su nombre.
- Distinguir siempre propuesta → en rama → unido → publicado → verificado en producción, con PR y commit.
- Las funciones de base de datos se publican por la API con un token del entorno; no copiar código a mano.

## Seguridad
- No guardar claves, tokens, snapshots reales ni archivos de entorno en Git, evidencias o mensajes. Una rama de Git no aísla una base de datos.
- Con una CSP estricta (sin `'unsafe-inline'`), los manejadores de eventos van en JS, no en atributos `on…=`.
- Los plugins de terceros pueden guardar copias del trabajo o cargar hooks: revisar `hooks/` y `.mcp.json` y fijar el SHA antes de instalar.

## Trabajo con varias IAs
- (16 nov 2026) Claude y ChatGPT no comparten conversaciones; sin un registro común, una IA trabaja con información vieja o rehace lo de la otra. La Bitácora de Notion es ese registro.
- Cada entrada debe poder leerse sola: qué cambió, por qué, qué se verificó, qué queda y qué debe saber la otra IA. Marcar **Confirmado** solo con evidencia.
- Ambas IAs deben cuestionar decisiones cuando vean una alternativa mejor, no solo ejecutar.
- (13 dic 2026) Revisar «hasta que no queden hallazgos» con un revisor adversario no termina nunca: siempre encuentra otra rareza. En Finca Plátano se fueron 12 tandas y gran parte de la cuota semanal en la red de transacciones. Límite: 3 rondas y cerrar cuando los hallazgos solo salgan con código rebuscado.
