import type { Register, EngineInterface } from 'claude-code'
import {
  type Aprendizaje, type Aviso, type Effort, type Recomendacion,
  comparar, leerCodex, mayorEffort, mostrar, nombre, normalizarEffort, recomendar,
  leerStatusV2, registrar, resumenArranque, seSiguio, simbolos,
} from './logica'

// Director: recomienda modelo y /effort antes de cada mensaje. Sin red, sin tokens extra,
// sin guardar texto: el aprendizaje guarda solo la clave del aviso y si se siguió.

const CLAVE_APRENDIZAJE = 'aprendizaje'

async function apagado($: EngineInterface): Promise<boolean> {
  return (await $.env.get('MR_MODS')) === '0' || (await $.env.get('MR_DIRECTOR')) === '0'
}

async function sim($: EngineInterface) {
  return simbolos((await $.env.get('MR_ASCII')) === '1')
}

/** Rama y archivos con cambios sin commit en una sola llamada a git; undefined si no es un repositorio. */
async function estadoGit($: EngineInterface): Promise<{ rama: string; archivos: string[] } | undefined> {
  try {
    const r = await $.process.run(['git', 'status', '--porcelain=v2', '--branch'], { timeoutMs: 2000 })
    return r.exitCode === 0 ? leerStatusV2(r.stdout) : undefined
  } catch { return undefined }
}

export const register: Register = on => {
  let effort: Effort | undefined // el último que llevó una petición del hilo principal
  let modelo: string | undefined
  let archivosGit: string[] = []
  const tocados = new Set<string>()
  let arranque: string | undefined
  let codex: { nivel?: string; modo?: string } = {}
  let rec: Recomendacion | undefined
  let pendienteComparar = false
  let ultimoAviso: { aviso: Aviso; modelo?: string; effort?: Effort } | undefined
  let autoEffort: Effort | undefined

  on('session.start', async ($, e, next) => {
    const r = await next(e)
    if (await apagado($)) return r
    const raiz = await $.session.root()
    const [s, git, continueMd, conCodex] = await Promise.all([
      sim($),
      estadoGit($),
      $.fs.read(`${raiz}/CONTINUE.md`).catch(() => undefined),
      $.env.get('MR_CODEX_NIVEL').then(v => v !== '0' && $.fs.exists(`${raiz}/scripts/codex-nivel.mjs`)).catch(() => false),
    ])
    archivosGit = git?.archivos ?? []
    const rama = git?.rama
    arranque = resumenArranque({ continueMd, rama, cambios: archivosGit.length, simbolo: s.info })
    $.ui.log(arranque)

    // Nivel y modo de cuota de Codex, solo lectura y en segundo plano: si falla, se ignora.
    if (conCodex) {
      $.clock.after(0, () => {
        $.process.run(['node', 'scripts/codex-nivel.mjs'], { cwd: raiz, timeoutMs: 5000 })
          .then(x => { if (x.exitCode === 0) codex = leerCodex(x.stdout) })
          .catch(() => undefined)
      })
    }
    return r
  })

  on('tool.call', ($, e, next) => {
    const t = e as { tool: string; file_path?: string; notebook_path?: string }
    const ruta = t.file_path ?? t.notebook_path
    if (typeof ruta === 'string' && tocados.size < 500) tocados.add(ruta)
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const r = await next(e)
    if (e.agentId === undefined && !(await apagado($))) archivosGit = (await estadoGit($))?.archivos ?? archivosGit
    return r
  })

  on('prompt.submit', async ($, e, next) => {
    if (e.command || e.isMeta || (await apagado($))) return next(e)
    autoEffort = undefined
    rec = recomendar(e.text, [...archivosGit, ...tocados])
    pendienteComparar = true
    const actualModelo = await $.session.model().catch(() => modelo)
    const actualEffort = effort ?? normalizarEffort(await $.env.get('CLAUDE_CODE_EFFORT_LEVEL'))
    const partes = [
      `recomendado ${nombre(rec.modelo)}·${rec.effort}`,
      `razón: ${rec.razon}`,
      `actual: ${actualModelo ?? '?'}${actualEffort ? `·${actualEffort}` : ''}`,
    ]
    if (codex.modo || codex.nivel) partes.push(`cuota Codex: ${[codex.nivel, codex.modo].filter(Boolean).join(', ')}`)
    const linea = `[mis-reglas/director] ${partes.join('; ')}`
    const context = [...(e.context ?? []), ...(arranque ? [arranque] : []), linea]
    arranque = undefined
    return next({ ...e, context })
  })

  // La primera petición del mensaje trae el modelo y el effort reales: ahí se compara.
  on('turn.step', async function* ($, e, next) {
    if (e.agentId !== undefined) return yield* next(e)
    modelo = e.model
    effort = normalizarEffort(e.effort) ?? effort
    if (e.index === 0 && pendienteComparar && rec && !(await apagado($))) {
      pendienteComparar = false
      autoEffort = undefined
      let aprendizaje = ((await $.store.get(CLAVE_APRENDIZAJE)) ?? {}) as Aprendizaje
      if (ultimoAviso) {
        const seguido = seSiguio(ultimoAviso.aviso, ultimoAviso, { modelo, effort })
        aprendizaje = registrar(aprendizaje, ultimoAviso.aviso.clave, seguido ? 'seguido' : 'ignorado')
        ultimoAviso = undefined
      }
      const aviso = comparar(rec, modelo, effort)
      if (aviso) {
        const critica = rec.categoria !== 'simple' && rec.categoria !== 'razonar' && rec.categoria !== 'codigo'
        if (mostrar(aprendizaje, aviso.clave, critica)) {
          const s = await sim($)
          $.ui.toast(`${aviso.tipo === 'falta' ? s.atencion : s.info} ${aviso.texto}`, { timeoutMs: 9000 })
        }
        aprendizaje = registrar(aprendizaje, aviso.clave, 'visto')
        ultimoAviso = { aviso, modelo, effort }
        // Ajuste automático del effort: apagado salvo MR_DIRECTOR_AUTO=1. Solo sube, nunca cambia el modelo.
        if (aviso.tipo === 'falta' && effort && mayorEffort(rec.effort, effort) && (await $.env.get('MR_DIRECTOR_AUTO')) === '1') {
          autoEffort = rec.effort
        }
      }
      await $.store.set(CLAVE_APRENDIZAJE, aprendizaje).catch(() => undefined)
    }
    if (autoEffort) return yield* next({ ...e, effort: autoEffort })
    return yield* next(e)
  })
}
