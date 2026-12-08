import { expect, mock, test } from 'claude-code/testing'
import type { On, TurnStepInput } from 'claude-code'
// El $ de una prueba es el motor entero; las ayudas solo usan sus eventos.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type EngineInterface = any

// Mundo simulado bajo el mod: git, CONTINUE.md, modelo y entorno. Nada real.
function mundo(on: On, op: { env?: Record<string, string>; modelo?: string; status?: string }) {
  const vistos = { toasts: [] as string[], logs: [] as string[], contexto: [] as string[][], efforts: [] as unknown[], store: {} as Record<string, unknown> }
  mock.env(on, op.env ?? {})
  on('store.get', (_, e) => ({ value: vistos.store[e.key] }))
  on('store.set', (_, e) => { vistos.store[e.key] = e.value; return { value: undefined } })
  on('session.root', () => ({ value: '/tmp/falso' }))
  on('session.cwd', () => ({ value: '/tmp/falso' }))
  on('session.model', () => ({ value: op.modelo ?? 'claude-sonnet-5-5' }))
  on('fs.exists', () => ({ value: true }))
  on('fs.read', () => ({ value: '## Estado actual\n- Saldos listos.\n\n## Siguiente\n1. Publicar en Netlify.\n' }))
  on('clock.after', () => ({ value: (() => undefined) as never }))
  on('process.run', (_, e) => {
    const cambios = (op.status ?? '').split('\n').filter(Boolean).map(l => `1 .M N... 100644 100644 100644 a a ${l.slice(3)}`)
    const out = e.argv.includes('status') ? ['# branch.head trabajo', ...cambios, ''].join('\n') : ''
    return { value: { exitCode: 0, stdout: out, stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }
  })
  on('ui.toast', (_, e) => { vistos.toasts.push(e.text); return { value: undefined } })
  on('ui.log', (_, e) => { vistos.logs.push(e.text); return { value: undefined } })
  on('prompt.submit', (_, e) => { vistos.contexto.push([...(e.context ?? [])]); return { text: e.text } })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.step', async function* (_, e) { vistos.efforts.push(e.effort); return { turnId: e.turnId, index: e.index, answer: '', toolUses: [] } as never })
  return vistos
}

async function mensaje($: EngineInterface, texto: string, modelo: string, effort: TurnStepInput['effort']) {
  await $.prompt.submit({ text: texto, wait: false } as never)
  const s = $.turn.step({ turnId: 't', index: 0, model: modelo, effort, messageCount: 1 })
  for await (const _ of s) { /* consumir */ }
}

test('arranque: resume CONTINUE.md, rama, cambios y siguiente tarea con su nivel', async ($, on) => {
  const v = mundo(on, { status: ' M supabase/a.sql\n' })
  await $.session.start({ cwd: '/tmp/falso', surface: 'desktop', isInteractive: true })
  expect(v.logs[0]).toMatch(/^○ Estado actual: - Saldos listos/)
  expect(v.logs[0]).toMatch(/Rama: trabajo; cambios sin commit: 1/)
  expect(v.logs[0]).toMatch(/Siguiente: Publicar en Netlify\. → Opus · \/effort high/)
  await mensaje($, 'hola', 'claude-sonnet-5-5', 'low')
  expect(v.contexto[0]![0]).toMatch(/^○ Estado actual/) // el resumen va también a Claude, una sola vez
})

test('falta nivel: código que toca supabase/ en Sonnet·low → aviso y línea para Claude', async ($, on) => {
  const v = mundo(on, { status: ' M supabase/functions/x.ts\n' })
  await $.session.start({ cwd: '/tmp/falso', surface: 'desktop', isInteractive: true })
  await mensaje($, 'Arregla la función de guardar', 'claude-sonnet-5-5', 'low')
  expect(v.toasts[0]).toBe('◐ Esto pide Opus · /effort high (toca supabase/); estás en Sonnet · low. Cámbialo y reenvía.')
  const linea = v.contexto[0]!.at(-1)!
  expect(linea).toBe('[mis-reglas/director] recomendado Opus·high; razón: toca supabase/; actual: claude-sonnet-5-5')
})

test('sobra nivel: pregunta en Opus·high → aviso de ahorro', async ($, on) => {
  const v = mundo(on, { modelo: 'claude-opus-5-5' })
  await mensaje($, '¿qué significa RLS?', 'claude-opus-5-5', 'high')
  expect(v.toasts[0]).toMatch(/^○ Esto basta con Sonnet · \/effort low .*ahorrar cuota/)
})

test('todo coincide → silencio para ti (solo la línea para Claude)', async ($, on) => {
  const v = mundo(on, { modelo: 'claude-opus-5-5' })
  await mensaje($, 'Arregla el CSS del menú', 'claude-opus-5-5', 'medium')
  expect(v.toasts).toEqual([])
  expect(v.contexto[0]!.length).toBe(1)
})

test('aprendizaje: guarda solo claves y contadores, nunca el texto del mensaje', async ($, on) => {
  const v = mundo(on, { modelo: 'claude-opus-5-5' })
  await mensaje($, '¿qué significa XYZSECRETO?', 'claude-opus-5-5', 'high')
  await mensaje($, '¿y qué más?', 'claude-opus-5-5', 'high') // ignorado
  expect(JSON.stringify(v.store)).not.toContain('XYZSECRETO')
  expect(v.store.aprendizaje).toEqual({ 'sobra-modelo': { seguido: 0, ignorado: 1, vistos: 2 } })
})

for (const env of [{ MR_DIRECTOR: '0' }, { MR_MODS: '0' }] as Record<string, string>[]) {
  test(`${Object.keys(env)[0]}=0 lo apaga`, async ($, on) => {
    const v = mundo(on, { env })
    await $.session.start({ cwd: '/tmp/falso', surface: 'desktop', isInteractive: true })
    await mensaje($, 'Aplica la migración en supabase', 'claude-sonnet-5-5', 'low')
    expect(v.toasts).toEqual([]); expect(v.logs).toEqual([])
    expect(v.contexto.at(-1)).toEqual([])
  })
}

test('MR_ASCII=1 cambia los símbolos', async ($, on) => {
  const v = mundo(on, { env: { MR_ASCII: '1' } })
  await mensaje($, 'Implementa la exportación', 'claude-sonnet-5-5', 'low')
  expect(v.toasts[0]).toMatch(/^\[!\] /)
})

test('ajuste automático del effort: apagado por defecto; con MR_DIRECTOR_AUTO=1 sube el effort', async ($, on) => {
  const v = mundo(on, { modelo: 'claude-opus-5-5', env: { MR_DIRECTOR_AUTO: '1' } })
  await mensaje($, 'Aplica la migración en supabase', 'claude-opus-5-5', 'low')
  expect(v.efforts).toEqual(['high'])
})

test('sin MR_DIRECTOR_AUTO no toca el effort', async ($, on) => {
  const v = mundo(on, { modelo: 'claude-opus-5-5' })
  await mensaje($, 'Aplica la migración en supabase', 'claude-opus-5-5', 'low')
  expect(v.efforts).toEqual(['low'])
})
