import type { Register, EngineInterface } from 'claude-code'
import { type Barra, type Git, LIMITE, barra, cierre, leerStatus, simbolos } from './logica'

// Barra-informe: barra de estado (modelo · effort, contexto de 150 000, rama, al día/pendiente)
// y aviso de cierre al terminar una tarea. Solo avisa: nunca hace commits ni push.

async function apagado($: EngineInterface): Promise<boolean> {
  return (await $.env.get('MR_MODS')) === '0' || (await $.env.get('MR_BARRA')) === '0'
}

async function ascii($: EngineInterface): Promise<boolean> {
  return (await $.env.get('MR_ASCII')) === '1'
}

/** `conContinue`: mirar también si CONTINUE.md cambió en la sesión (solo hace falta para el cierre). */
async function leerGit($: EngineInterface, desde: number, conContinue: boolean): Promise<Git> {
  try {
    const st = await $.process.run(['git', 'status', '--porcelain=v2', '--branch'], { timeoutMs: 2000 })
    if (st.exitCode !== 0) return { sinCommit: 0, sinPush: 0, continueCambio: undefined }
    const s = leerStatus(st.stdout)
    if (!conContinue) return { rama: s.rama, sinCommit: s.sinCommit, sinPush: s.sinPush, continueCambio: undefined }
    const enArbol = s.archivos.some(a => /(^|\/)CONTINUE\.md$/.test(a))
    const [existe, lg] = await Promise.all([
      $.fs.exists(`${await $.session.root()}/CONTINUE.md`).catch(() => false),
      enArbol ? undefined : $.process.run(
        ['git', 'log', `--since=@${Math.floor(desde / 1000)}`, '--format=%h', '--', 'CONTINUE.md'], { timeoutMs: 2000 }),
    ])
    const continueCambio = existe ? enArbol || (lg !== undefined && lg.exitCode === 0 && lg.stdout.trim() !== '') : undefined
    return { rama: s.rama, sinCommit: s.sinCommit, sinPush: s.sinPush, continueCambio }
  } catch {
    return { sinCommit: 0, sinPush: 0, continueCambio: undefined }
  }
}

// Estado del módulo: se reinicia en cada recarga.
let modelo: string | undefined
let effort: string | undefined
let actual: Barra | undefined
let git: Git = { sinCommit: 0, sinPush: 0, continueCambio: undefined }
let inicio = 0
let trabajoTurno = false
let trabajoSesion = false
let ultimoCierre: string | undefined
let avisado150 = false

async function refrescar($: EngineInterface, conGit: boolean, conContinue = false) {
  const [g, uso, a, m, superficies] = await Promise.all([
    conGit ? leerGit($, inicio, conContinue) : git, $.session.usage(), ascii($), modelo ?? $.session.model(), $.session.surfaces(),
  ])
  git = g
  if (!inicio) inicio = uso.startedAt
  const tokens = uso.context.tokens ?? 0
  actual = barra({ modelo: m, effort, tokens, costo: uso.cost?.usd, git, ascii: a })
  // En la terminal la dibuja StatusLine con color; en la app de escritorio o el móvil, la línea de estado de texto.
  $.ui.status(superficies.some(x => x !== 'terminal') ? actual.texto : undefined)
  if (tokens >= LIMITE && !avisado150) {
    avisado150 = true
    $.ui.toast(`${simbolos(a).detener} Contexto en ${Math.round(tokens / 1000)}k (más de 150k): guarda el estado y escribe /compact.`)
  }
  if (tokens < LIMITE) avisado150 = false
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const r = await next(e)
    if (await apagado($)) return r
    await refrescar($, true)
    return r
  })

  on('tool.call', ($, e, next) => {
    const t = e as { tool: string; command?: string }
    if (['Edit', 'Write', 'NotebookEdit', 'MultiEdit'].includes(String(t.tool)) ||
        (String(t.tool) === 'Bash' && typeof t.command === 'string' && /\bgit\b/.test(t.command))) {
      trabajoTurno = true
      trabajoSesion = true
    }
    return next(e)
  })

  on('turn.step', async function* ($, e, next) {
    if (e.agentId === undefined) {
      modelo = e.model
      effort = typeof e.effort === 'string' ? e.effort : effort
    }
    return yield* next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const r = await next(e)
    if (e.agentId !== undefined || (await apagado($))) return r
    await refrescar($, true, trabajoSesion)
    // Cierre: solo tras un turno que trabajó (editó o usó git) y solo si el estado cambió.
    if (!e.isAborted && trabajoSesion && git.rama !== undefined && (trabajoTurno || ultimoCierre === undefined)) {
      const c = cierre(git, await ascii($))
      if (c.texto !== ultimoCierre) $.ui.log(c.texto)
      ultimoCierre = c.texto
    }
    trabajoTurno = false
    return r
  })

  on('ui.render', { component: 'StatusLine' }, async ($, e, next) => {
    if (!actual || (await apagado($))) return next(e)
    const { Box, Text } = $.ui.resolve(e)
    const propia = (
      <Box key="mr-barra">
        {actual.partes.map((p, i) => (
          <Text key={`p${i}`} color={p.color}>{i > 0 ? ' · ' : ''}{p.texto}</Text>
        ))}
      </Box>
    )
    if (e.props.text === null) return propia
    return (
      <Box key="mr-barra-col" flexDirection="column">
        {await next(e)}
        {propia}
      </Box>
    )
  })
}
