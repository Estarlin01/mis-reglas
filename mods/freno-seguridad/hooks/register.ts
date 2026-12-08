import type { Register, EngineInterface } from 'claude-code'
import {
  analizarBash, analizarHerramienta, buscarSecretos, directorio, effortBajo, esEnvReal,
  textoBloqueo, textoPregunta,
} from './logica'

// Freno de seguridad: pregunta antes de push/merge a main, unir PR, publicar, Supabase y .env;
// bloquea push --force y commits con claves. Nunca lee .env ni guarda nada.

let modelo: string | undefined
let effort: string | undefined

async function apagado($: EngineInterface): Promise<boolean> {
  return (await $.env.get('MR_MODS')) === '0' || (await $.env.get('MR_FRENO')) === '0'
}

async function ascii($: EngineInterface): Promise<boolean> {
  return (await $.env.get('MR_ASCII')) === '1'
}

async function carpeta($: EngineInterface, cmd: string): Promise<string> {
  const base = await $.session.cwd()
  const d = directorio(cmd)
  if (!d) return base
  return d.startsWith('/') ? d : `${base}/${d}`
}

async function rama($: EngineInterface, cwd: string): Promise<string | undefined> {
  try {
    const r = await $.process.run(['git', 'branch', '--show-current'], { cwd, timeoutMs: 2000 })
    return r.exitCode === 0 ? r.stdout.trim() || undefined : undefined
  } catch { return undefined }
}

async function git($: EngineInterface, cwd: string, args: string[]): Promise<string> {
  const r = await $.process.run(['git', ...args], { cwd, timeoutMs: 3000 })
  return r.exitCode === 0 ? r.stdout : ''
}

/** Lo que entraría en el commit: diff de lo preparado (y de lo modificado y lo nuevo si hay -a o git add). */
async function revisarCommit($: EngineInterface, cwd: string, todo: boolean): Promise<string | undefined> {
  const nombres = (await git($, cwd, ['diff', todo ? 'HEAD' : '--cached', '--name-only'])).split('\n').filter(Boolean)
  let diff = await git($, cwd, ['diff', todo ? 'HEAD' : '--cached', '-U0', '--no-color', '--no-ext-diff'])
  if (todo) {
    const nuevos = (await git($, cwd, ['ls-files', '-o', '--exclude-standard'])).split('\n').filter(Boolean).slice(0, 30)
    nombres.push(...nuevos)
    for (const n of nuevos) {
      if (esEnvReal(n)) continue // .env no se lee nunca: basta con su nombre
      try {
        const st = await $.fs.stat(`${cwd}/${n}`)
        if (st.size > 200_000) continue
        const texto = await $.fs.read(`${cwd}/${n}`)
        diff += `\n+++ b/${n}\n${texto.split('\n').map(l => `+${l}`).join('\n')}`
      } catch { /* binario o ilegible */ }
    }
  }
  const env = nombres.find(esEnvReal)
  if (env) return `un commit que incluye ${env}`
  const hallados = buscarSecretos(diff)
  if (hallados.length) return `un commit con ${hallados.map(h => `${h.tipo} en ${h.archivo}`).join(', ')}`
  return undefined
}

export const register: Register = on => {
  on('turn.step', async function* ($, e, next) {
    if (e.agentId === undefined) {
      modelo = e.model
      effort = typeof e.effort === 'string' ? e.effort : effort
    }
    return yield* next(e)
  })

  // Bloqueos: push --force y commits con claves. Si el freno falla, bloquea (no deja pasar a ciegas).
  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    if (await apagado($)) return next(e)
    const cmd = e.command
    if (!/\bgit\b/.test(cmd)) return next(e)
    const cwd = await carpeta($, cmd)
    const v = analizarBash(cmd, /\b(merge|push)\b/.test(cmd) ? await rama($, cwd) : undefined)
    if (v?.accion === 'bloquear') return { deny: textoBloqueo(v.que, await ascii($)) }
    if (v?.accion === 'escanear') {
      const motivo = await revisarCommit($, cwd, v.todo)
      if (motivo) {
        const t = textoBloqueo(motivo, await ascii($))
        $.ui.toast(t, { timeoutMs: 10000 })
        return { deny: `${t} Quita la clave (o el archivo) del commit; usa variables de entorno.` }
      }
    }
    return next(e)
  }).catch(($, e, next) => (next.called ? next(e) : { deny: 'Freno: no pude revisar este comando de git; lo bloqueo por prudencia.' }))

  // Confirmaciones: el diálogo de permiso de Claude Code, con el motivo.
  on('tool.check', async ($, e, next) => {
    if (await apagado($)) return next(e)
    const input = (e.input ?? {}) as { command?: unknown; file_path?: unknown; notebook_path?: unknown }
    let v
    if (e.tool === 'Bash' && typeof input.command === 'string') {
      const cmd = input.command
      const necesitaRama = /\bgit\b/.test(cmd) && /\b(merge|push)\b/.test(cmd)
      v = analizarBash(cmd, necesitaRama ? await rama($, await carpeta($, cmd)) : undefined)
    } else {
      v = analizarHerramienta(e.tool, input)
    }
    if (!v || v.accion === 'escanear') return next(e)
    const a = await ascii($)
    if (v.accion === 'bloquear') return { decision: 'deny', reason: textoBloqueo(v.que, a) }
    const bajo = effortBajo(v.tipo, modelo, effort)
    const reason = textoPregunta(v, bajo, a)
    if (bajo) $.ui.toast(reason, { timeoutMs: 10000 })
    const beneath = await next(e)
    if (beneath.decision === 'deny') return beneath
    return { decision: 'ask', reason }
  }).catch(($, e, next) => next(e)) // si falla, decide el sistema de permisos normal
}
