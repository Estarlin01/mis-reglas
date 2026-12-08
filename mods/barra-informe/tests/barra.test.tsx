import { expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type EventCalls = any

type Git = { status: string; log?: string; continueMd?: boolean }

function mundo(on: On, op: { env?: Record<string, string>; tokens?: number; surfaces?: ('terminal' | 'desktop')[]; git: () => Git }) {
  const vistos = { status: [] as (string | undefined)[], logs: [] as string[], toasts: [] as string[], git: [] as string[] }
  mock.env(on, op.env ?? {})
  on('session.root', () => ({ value: '/tmp/falso' }))
  on('session.model', () => ({ value: 'claude-opus-5-5' }))
  on('session.surfaces', () => ({ value: op.surfaces ?? ['desktop'] }))
  on('session.usage', () => ({ value: { startedAt: 1_000_000, context: { tokens: op.tokens ?? 42_000, window: 400_000 }, rateLimits: [], cost: { usd: 0.5 } } }))
  on('fs.exists', () => ({ value: op.git().continueMd ?? true }))
  on('process.run', (_, e) => {
    const g = op.git()
    vistos.git.push(e.argv.slice(1, 2).join(''))
    const out = e.argv.includes('status') ? g.status : e.argv.includes('log') ? (g.log ?? '') : ''
    return { value: { exitCode: 0, stdout: out, stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }
  })
  on('ui.status', (_, e) => { vistos.status.push(e.text); return { value: undefined } })
  on('ui.log', (_, e) => { vistos.logs.push(e.text); return { value: undefined } })
  on('ui.toast', (_, e) => { vistos.toasts.push(e.text); return { value: undefined } })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.complete', () => ({ text: '' }))
  on('tool.call', () => ({ result: 'ok' }) as never)
  on('turn.step', async function* (_, e) { return { turnId: e.turnId, index: e.index, answer: '', toolUses: [] } as never })
  return vistos
}

const LIMPIO = '# branch.head trabajo\n# branch.upstream origin/trabajo\n# branch.ab +0 -0\n'
const SUCIO = '# branch.head trabajo\n# branch.upstream origin/trabajo\n# branch.ab +2 -0\n1 .M N... 100644 100644 100644 a a src/a.ts\n'

async function turno($: EventCalls, conTrabajo: boolean) {
  for await (const _ of $.turn.step({ turnId: 't', index: 0, model: 'claude-opus-5-5', effort: 'high', messageCount: 1 })) { /* */ }
  if (conTrabajo) await $.tool.call({ tool: 'Edit', file_path: '/tmp/falso/src/a.ts', old_string: 'a', new_string: 'b' } as never)
  await $.turn.complete({ turnId: 't', answer: '', durationMs: 10, isAborted: false } as never)
}

test('barra: modelo · effort, contexto, rama, estado y costo', async ($, on) => {
  const v = mundo(on, { git: () => ({ status: LIMPIO }) })
  await $.session.start({ cwd: '/tmp/falso', surface: 'desktop', isInteractive: true })
  expect(v.status.at(-1)).toBe('Opus · ✓ 42k/150k · trabajo · ✓ al día · ~$0.50')
  await turno($, false)
  expect(v.status.at(-1)).toBe('Opus · high · ✓ 42k/150k · trabajo · ✓ al día · ~$0.50')
})

test('barra: cerca de 150k cambia a ◐ y al pasarlo a ■ con aviso una vez', async ($, on) => {
  let tokens = 125_000
  const v = mundo(on, { get tokens() { return tokens }, git: () => ({ status: SUCIO }) } as never)
  await $.session.start({ cwd: '/tmp/falso', surface: 'desktop', isInteractive: true })
  expect(v.status.at(-1)).toMatch(/◐ 125k\/150k · trabajo · ◐ pendiente/)
  tokens = 152_000
  await turno($, false); await turno($, false)
  expect(v.status.at(-1)).toMatch(/■ 152k\/150k \/compact/)
  expect(v.toasts).toEqual(['■ Contexto en 152k (más de 150k): guarda el estado y escribe /compact.'])
})

test('barra en la terminal: StatusLine con color y símbolo; sin línea de texto duplicada', async ($, on) => {
  const v = mundo(on, { surfaces: ['terminal'], tokens: 130_000, git: () => ({ status: LIMPIO }) })
  on('ui.render', () => h('Box', {}) as never)
  await $.session.start({ cwd: '/tmp/falso', surface: 'terminal', isInteractive: true })
  expect(v.status.at(-1)).toBe(undefined)
  const ui = await $.ui.mount({ plugin: 'barra-informe', surface: 'terminal', component: 'StatusLine', props: { text: null, isManaged: false, isWorking: false, maxRows: 2, columns: 120 } })
  const ctx = await ui.find({ type: 'Text', text: /130k/ })
  expect(ctx?.text).toBe(' · ◐ 130k/150k')
  expect((ctx as { props?: { color?: string } } | undefined)?.props?.color).toBe('#b8955a')
  await ui.unmount()
})

test('cierre con pendientes: dice qué falta y no hace commits', async ($, on) => {
  const v = mundo(on, { git: () => ({ status: SUCIO, log: '' }) })
  await $.session.start({ cwd: '/tmp/falso', surface: 'desktop', isInteractive: true })
  await turno($, true)
  expect(v.logs).toEqual(['◐ Antes de /compact falta: actualizar CONTINUE.md, commit (1 archivo), push (2 commits). No hago commits: pídeselo a Claude.'])
  expect(v.git.filter(c => !['status', 'log'].includes(c))).toEqual([]) // solo lee: nunca add, commit ni push
})

test('cierre sin pendientes: «Ya puedes escribir /compact», una sola vez', async ($, on) => {
  const v = mundo(on, { git: () => ({ status: LIMPIO, log: 'abc123\n' }) })
  await $.session.start({ cwd: '/tmp/falso', surface: 'desktop', isInteractive: true })
  await turno($, true); await turno($, true)
  expect(v.logs).toEqual(['✓ Todo guardado y subido. Ya puedes escribir /compact.'])
})

test('sin trabajo en la sesión no hay aviso de cierre (silencio)', async ($, on) => {
  const v = mundo(on, { git: () => ({ status: SUCIO }) })
  await $.session.start({ cwd: '/tmp/falso', surface: 'desktop', isInteractive: true })
  await turno($, false)
  expect(v.logs).toEqual([])
})

test('MR_ASCII=1 cambia los símbolos', async ($, on) => {
  const v = mundo(on, { env: { MR_ASCII: '1' }, git: () => ({ status: LIMPIO }) })
  await $.session.start({ cwd: '/tmp/falso', surface: 'desktop', isInteractive: true })
  expect(v.status.at(-1)).toBe('Opus · [ok] 42k/150k · trabajo · [ok] al día · ~$0.50')
})

for (const env of [{ MR_BARRA: '0' }, { MR_MODS: '0' }] as Record<string, string>[]) {
  test(`${Object.keys(env)[0]}=0 la apaga`, async ($, on) => {
    const v = mundo(on, { env, git: () => ({ status: SUCIO }) })
    await $.session.start({ cwd: '/tmp/falso', surface: 'desktop', isInteractive: true })
    await turno($, true)
    expect(v.status).toEqual([]); expect(v.logs).toEqual([])
  })
}
