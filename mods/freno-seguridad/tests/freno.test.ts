import { expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type EventCalls = any

// Claves falsas construidas por partes: este archivo no contiene ninguna literal.
const SK = 's' + 'k-' + 'proj-' + 'A1b2C3d4E5f6G7h8I9j0K1l2M3n4'

function mundo(on: On, op: { env?: Record<string, string>; rama?: string; diff?: string; nombres?: string; nuevos?: string } = {}) {
  const vistos = { toasts: [] as string[], lecturas: [] as string[] }
  mock.env(on, op.env ?? {})
  on('session.cwd', () => ({ value: '/tmp/falso' }))
  on('fs.read', (_, e) => { vistos.lecturas.push(String(e.path)); return { value: '' } })
  on('fs.stat', () => ({ value: { size: 10 } as never }))
  on('process.run', (_, e) => {
    const a = e.argv.join(' ')
    const out = a.includes('branch --show-current') ? `${op.rama ?? 'trabajo'}\n`
      : a.includes('--name-only') ? (op.nombres ?? '')
      : a.includes('ls-files') ? (op.nuevos ?? '')
      : a.includes('diff') ? (op.diff ?? '') : ''
    return { value: { exitCode: 0, stdout: out, stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }
  })
  on('ui.toast', (_, e) => { vistos.toasts.push(e.text); return { value: undefined } })
  on('tool.call', () => ({ result: 'ejecutado' }) as never)
  on('tool.check', () => ({ decision: 'allow' }))
  on('turn.step', async function* (_, e) { return { turnId: e.turnId, index: e.index, answer: '', toolUses: [] } as never })
  return vistos
}

const bash = ($: EventCalls, command: string) => $.tool.call({ tool: 'Bash', command } as never) as Promise<{ deny?: string; text?: string; result?: unknown }>
const check = ($: EventCalls, tool: string, input: unknown) => $.tool.check({ tool, input } as never)
async function nivel($: EventCalls, model: string, effort: 'low' | 'high') {
  for await (const _ of $.turn.step({ turnId: 't', index: 0, model, effort, messageCount: 1 })) { /* */ }
}

test('bloquea git push --force sin preguntar', async ($, on) => {
  mundo(on)
  const r = await bash($, 'git push --force origin trabajo')
  expect(r.deny ?? r.text).toMatch(/■ Freno: git push --force está prohibido/)
  expect((await check($, 'Bash', { command: 'git push -f' })).decision).toBe('deny')
})

test('bloquea un commit con una clave falsa en el diff', async ($, on) => {
  const v = mundo(on, { diff: `+++ b/config.js\n+const k = "${SK}"\n`, nombres: 'config.js\n' })
  const r = await bash($, 'git commit -m "config"')
  expect(r.deny ?? r.text).toMatch(/■ Freno: un commit con clave sk- en config\.js está prohibido/)
  expect(r.deny ?? r.text).not.toContain(SK.slice(5)) // nunca repite la clave
  expect(v.toasts.length).toBe(1)
})

test('bloquea git add + commit de un .env sin leerlo', async ($, on) => {
  const v = mundo(on, { nuevos: '.env\n' })
  const r = await bash($, 'git add . && git commit -m x')
  expect(r.deny ?? r.text).toMatch(/un commit que incluye \.env/)
  expect(v.lecturas).toEqual([]) // .env no se leyó
})

test('deja pasar un commit limpio y un push normal', async ($, on) => {
  mundo(on, { diff: '+++ b/a.ts\n+const x = 1\n', nombres: 'a.ts\n' })
  expect((await bash($, 'git commit -m ok')).result).toBe('ejecutado')
  expect((await bash($, 'git push -u origin trabajo')).result).toBe('ejecutado')
  expect((await check($, 'Bash', { command: 'git push -u origin trabajo' })).decision).toBe('allow')
})

test('pide confirmación: push a main, merge en main, gh pr merge, Netlify, Supabase, .env', async ($, on) => {
  mundo(on, { rama: 'main' })
  const casos: [string, unknown, RegExp][] = [
    ['Bash', { command: 'git push' }, /push a main/],
    ['Bash', { command: 'git merge trabajo' }, /git merge en main/],
    ['Bash', { command: 'gh pr merge 3 --squash' }, /gh pr merge/],
    ['Bash', { command: 'netlify deploy --prod' }, /publicar en Netlify \(producción\)/],
    ['Bash', { command: 'supabase functions deploy cobro' }, /desplegar funciones en Supabase/],
    ['Bash', { command: 'supabase db push' }, /aplicar migraciones/],
    ['Edit', { file_path: '/tmp/falso/.env.local' }, /editar un archivo \.env/],
    ['mcp__Supabase__apply_migration', { name: 'x' }, /aplicar migraciones/],
    ['mcp__Netlify__netlify-deploy-services-updater', {}, /publicar en Netlify/],
  ]
  for (const [tool, input, re] of casos) {
    const r = await check($, tool, input)
    expect(r.decision).toBe('ask')
    expect(r.reason).toMatch(re)
  }
})

test('aviso más fuerte: migración de Supabase con Sonnet·low', async ($, on) => {
  const v = mundo(on)
  await nivel($, 'claude-sonnet-5-5', 'low')
  const r = await check($, 'mcp__Supabase__apply_migration', {})
  expect(r.decision).toBe('ask')
  expect(r.reason).toMatch(/^■ Freno: .*nivel bajo.*Opus · \/effort high/)
  expect(v.toasts.length).toBe(1)
})

test('con Opus·high el aviso es el normal', async ($, on) => {
  mundo(on)
  await nivel($, 'claude-opus-5-5', 'high')
  expect((await check($, 'mcp__Supabase__apply_migration', {})).reason).toMatch(/^◐ Freno: vas a aplicar migraciones/)
})

test('MR_ASCII=1 cambia los símbolos', async ($, on) => {
  mundo(on, { env: { MR_ASCII: '1' } })
  expect((await bash($, 'git push --force')).deny).toMatch(/^\[x\] /)
})

for (const env of [{ MR_FRENO: '0' }, { MR_MODS: '0' }] as Record<string, string>[]) {
  test(`${Object.keys(env)[0]}=0 lo apaga`, async ($, on) => {
    mundo(on, { env, rama: 'main' })
    expect((await bash($, 'git push --force')).result).toBe('ejecutado')
    expect((await check($, 'Bash', { command: 'git push' })).decision).toBe('allow')
  })
}
