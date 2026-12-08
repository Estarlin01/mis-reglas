// Pruebas de la lógica de los mods contra un repositorio de mentira en /tmp.
// Ejecutar: node --test pruebas/mods.test.ts   (Node 22.18+; no usa red ni repositorios reales)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs'

import * as D from '../mods/director/hooks/logica.ts'
import * as B from '../mods/barra-informe/hooks/logica.ts'
import * as F from '../mods/freno-seguridad/hooks/logica.ts'

// ---------- Repositorio de mentira ----------
const raiz = mkdtempSync('/tmp/mr-falso-')
const remoto = `${raiz}/remoto.git`
const repo = `${raiz}/repo`
const sh = (args: string[], cwd = repo) => execFileSync('git', args, { cwd, encoding: 'utf8', env: { ...process.env, GIT_AUTHOR_NAME: 'p', GIT_AUTHOR_EMAIL: 'p@x', GIT_COMMITTER_NAME: 'p', GIT_COMMITTER_EMAIL: 'p@x' } })
mkdirSync(repo)
execFileSync('git', ['init', '-q', '--bare', remoto])
sh(['init', '-q', '-b', 'main'])
writeFileSync(`${repo}/CONTINUE.md`, '# Proyecto\n\n## Estado actual\n- Pantalla de saldos terminada.\n- Falta la prueba en móvil.\n\n## Siguiente\n1. Aplicar la migración de supabase para cuentas.\n')
sh(['add', '.']); sh(['commit', '-q', '-m', 'inicio'])
sh(['remote', 'add', 'origin', remoto]); sh(['push', '-q', '-u', 'origin', 'main'])
sh(['checkout', '-q', '-b', 'trabajo'])
process.on('exit', () => rmSync(raiz, { recursive: true, force: true }))

// Claves falsas construidas por partes, para que este archivo no contenga ninguna literal.
const SK = 's' + 'k-' + 'proj-' + 'A1b2C3d4E5f6G7h8I9j0K1l2M3n4'
const JWT = 'ey' + 'JhbGciOiJIUzI1NiJ9.' + 'ey' + 'Jyb2xlIjoic2VydmljZV9yb2xlIn0.' + 'Zm9vYmFyYmF6cXV4MTIzNDU2'
const PRIV = '-----BEGIN ' + 'RSA PRIVATE KEY-----'
const SR = 'SUPABASE_SERVICE_' + 'ROLE_KEY=' + 'q8Wm2Lx9Zt4Rv7Yp1Ks6Nd3Hf0Jc5Bg8Ua'

// ---------- Director: cada regla en los dos sentidos ----------
const casos: [string, string, D.Modelo, D.Effort][] = [
  ['pregunta', '¿qué hora es en Madrid?', 'sonnet', 'low'],
  ['textos', 'Escríbeme un correo corto para el banco', 'sonnet', 'low'],
  ['unir PR', 'une el PR 12', 'sonnet', 'low'],
  ['/compact', '/compact', 'sonnet', 'low'],
  ['razonar', 'Compara las ventajas de Notion y Obsidian para mi bitácora', 'sonnet', 'medium'],
  ['código', 'Arregla el bug del botón en la pantalla de inicio', 'opus', 'medium'],
  ['dinero/datos', 'Aplica la migración en supabase', 'opus', 'high'],
  ['claves', 'Rota las claves del proyecto', 'opus', 'high'],
  ['publicación', 'Publica la app en Netlify', 'opus', 'high'],
  ['motor', 'Cambia el motor financiero para las proyecciones', 'opus', 'xhigh'],
  ['resistió', 'Sigue fallando el cálculo del saldo, ya lo intentamos', 'opus', 'xhigh'],
]
for (const [nombre, texto, modelo, effort] of casos) {
  test(`director: ${nombre} → ${modelo}·${effort}`, () => {
    const r = D.recomendar(texto)
    assert.equal(r.modelo, modelo); assert.equal(r.effort, effort)
  })
}

test('director: falta nivel (código en Sonnet) → avisa', () => {
  const a = D.comparar(D.recomendar('Implementa la función de exportar'), 'claude-sonnet-5-5', 'low')
  assert.equal(a?.tipo, 'falta'); assert.match(a!.texto, /Opus · \/effort medium/)
})
test('director: sobra nivel (pregunta en Opus) → avisa ahorro', () => {
  const a = D.comparar(D.recomendar('¿qué significa RLS?'), 'claude-opus-5-5', 'high')
  assert.equal(a?.tipo, 'sobra'); assert.match(a!.texto, /ahorrar cuota/)
})
test('director: falta effort en tarea crítica (Opus·medium para supabase) → avisa', () => {
  assert.equal(D.comparar(D.recomendar('Cambia la política de supabase'), 'claude-opus-5-5', 'medium')?.clave, 'falta-effort')
})
test('director: sobra effort claro (código en Opus·xhigh) → avisa', () => {
  assert.equal(D.comparar(D.recomendar('Arregla el CSS del menú'), 'claude-opus-5-5', 'xhigh')?.clave, 'sobra-effort')
})
test('director: todo coincide → silencio', () => {
  assert.equal(D.comparar(D.recomendar('Arregla el CSS del menú'), 'claude-opus-5-5', 'medium'), undefined)
  assert.equal(D.comparar(D.recomendar('Hola, ¿cómo va?'), 'claude-sonnet-5-5', 'low'), undefined)
})
test('director: diferencia menor (pregunta en Sonnet·medium, código en Opus·high) → silencio', () => {
  assert.equal(D.comparar(D.recomendar('¿qué es un PR?'), 'claude-sonnet-5-5', 'medium'), undefined)
  assert.equal(D.comparar(D.recomendar('Arregla el CSS del menú'), 'claude-opus-5-5', 'high'), undefined)
})
test('director: capa de contexto sube código que toca supabase/ y .env, pero no una pregunta', () => {
  const r = D.recomendar('Arregla la función de guardar', ['supabase/functions/guardar.ts'])
  assert.equal(r.effort, 'high'); assert.equal(r.razon, 'toca supabase/')
  assert.equal(D.recomendar('Arregla el test', ['.env.local']).razon, 'toca .env')
  assert.equal(D.recomendar('Arregla el test', ['netlify.toml']).effort, 'high')
  assert.equal(D.recomendar('Arregla el test', ['scripts/publicar.sh']).effort, 'high')
  assert.equal(D.recomendar('Arregla el test', ['src/pagos/cobro.ts']).effort, 'high')
  assert.equal(D.recomendar('Arregla el test', ['src/motor/saldo.ts']).effort, 'xhigh')
  assert.equal(D.recomendar('¿qué hora es?', ['supabase/x.sql']).modelo, 'sonnet')
})
test('director: aprendizaje baja la frecuencia de avisos ignorados, nunca la de falta en tarea crítica', () => {
  let a: D.Aprendizaje = {}
  for (let i = 0; i < 9; i++) a = D.registrar(a, 'sobra-modelo', 'ignorado')
  const vistos = [0, 1, 2, 3, 4, 5, 6, 7].map(v => D.mostrar({ 'sobra-modelo': { ...a['sobra-modelo']!, vistos: v } }, 'sobra-modelo', false))
  assert.ok(vistos.filter(Boolean).length < 8 && vistos.filter(Boolean).length >= 2)
  let b: D.Aprendizaje = {}
  for (let i = 0; i < 9; i++) b = D.registrar(b, 'falta-modelo', 'ignorado')
  assert.equal(D.mostrar(b, 'falta-modelo', true), true)
  assert.deepEqual(Object.keys(b['falta-modelo']!).sort(), ['ignorado', 'seguido', 'vistos']) // solo contadores, nada de texto
})
test('director: seguir o ignorar un aviso', () => {
  const av = D.comparar(D.recomendar('Implementa X'), 'claude-sonnet-5-5', 'low')!
  assert.equal(D.seSiguio(av, { modelo: 'sonnet', effort: 'low' }, { modelo: 'claude-opus-5-5', effort: 'medium' }), true)
  assert.equal(D.seSiguio(av, { modelo: 'sonnet', effort: 'low' }, { modelo: 'sonnet', effort: 'low' }), false)
})
test('director: salida de codex-nivel en JSON o texto; basura se ignora', () => {
  assert.deepEqual(D.leerCodex('{"nivel":"3","modo":"ahorro"}'), { nivel: '3', modo: 'ahorro' })
  assert.deepEqual(D.leerCodex('Nivel: 2\nModo: normal'), { nivel: '2', modo: 'normal' })
  assert.deepEqual(D.leerCodex('error raro'), { nivel: undefined, modo: undefined })
})
test('director: arranque resume CONTINUE.md, rama, cambios y siguiente tarea en ≤ 400 tokens', () => {
  const md = execFileSync('cat', [`${repo}/CONTINUE.md`], { encoding: 'utf8' })
  const r = D.resumenArranque({ continueMd: md, rama: 'trabajo', cambios: 2, simbolo: '○' })
  assert.match(r, /Estado actual: - Pantalla de saldos/); assert.match(r, /Rama: trabajo; cambios sin commit: 2/)
  assert.match(r, /Siguiente: Aplicar la migración de supabase.*Opus · \/effort high/)
  assert.ok(r.length <= 1400)
  const largo = D.resumenArranque({ continueMd: `## Estado actual\n${'texto largo '.repeat(2000)}`, rama: 'x', cambios: 0, simbolo: '○' })
  assert.ok(largo.length <= 1400)
})

// ---------- Barra-informe ----------
test('barra: muestra modelo · effort, contexto, rama y estado; cambia de nivel cerca de 150k', () => {
  const g: B.Git = { rama: 'trabajo', sinCommit: 0, sinPush: 0, continueCambio: true }
  assert.equal(B.barra({ modelo: 'claude-opus-5-5', effort: 'high', tokens: 42_000, git: g, ascii: false }).texto, 'Opus · high · ✓ 42k/150k · trabajo · ✓ al día')
  const cerca = B.barra({ modelo: 'opus', tokens: 125_000, git: { ...g, sinCommit: 1 }, ascii: false })
  assert.match(cerca.texto, /◐ 125k\/150k · trabajo · ◐ pendiente/); assert.equal(cerca.partes[1]!.color, B.COLOR.ambar)
  const pasado = B.barra({ modelo: 'opus', tokens: 151_000, git: g, ascii: true, costo: 1.234 })
  assert.match(pasado.texto, /\[x\] 151k\/150k \/compact/); assert.match(pasado.texto, /~\$1\.23/); assert.equal(pasado.partes[1]!.color, B.COLOR.rojo)
})
test('barra: cierre con pendientes en el repo de mentira (sin commit, sin push, CONTINUE sin tocar)', () => {
  writeFileSync(`${repo}/a.txt`, 'hola\n')
  const s = B.leerStatus(sh(['status', '--porcelain=v2', '--branch']))
  assert.equal(s.rama, 'trabajo'); assert.equal(s.sinCommit, 1); assert.equal(s.sinPush, undefined)
  const c = B.cierre({ rama: s.rama, sinCommit: s.sinCommit, sinPush: s.sinPush, continueCambio: false }, false)
  assert.equal(c.ok, false)
  assert.equal(c.texto, '◐ Antes de /compact falta: actualizar CONTINUE.md, commit (1 archivo). No hago commits: pídeselo a Claude.')
})
test('barra: cierre sin pendientes → «Ya puedes escribir /compact»', () => {
  const md = `${repo}/CONTINUE.md`
  writeFileSync(md, execFileSync('cat', [md], { encoding: 'utf8' }) + '- a.txt añadido\n')
  sh(['add', '.']); sh(['commit', '-q', '-m', 'a']); sh(['push', '-q', '-u', 'origin', 'trabajo'])
  const s = B.leerStatus(sh(['status', '--porcelain=v2', '--branch']))
  assert.equal(s.sinCommit, 0); assert.equal(s.sinPush, 0)
  const cambio = sh(['log', '--since=@0', '--format=%h', '--', 'CONTINUE.md']).trim() !== ''
  const c = B.cierre({ rama: s.rama, sinCommit: 0, sinPush: 0, continueCambio: cambio }, false)
  assert.equal(c.texto, '✓ Todo guardado y subido. Ya puedes escribir /compact.')
  sh(['commit', '-q', '--allow-empty', '-m', 'b'])
  assert.equal(B.leerStatus(sh(['status', '--porcelain=v2', '--branch'])).sinPush, 1)
  assert.match(B.cierre({ rama: 'trabajo', sinCommit: 0, sinPush: 1, continueCambio: true }, false).texto, /falta: push \(1 commit\)/)
})

// ---------- Freno: pedir y bloquear ----------
const pide = (cmd: string, rama?: string) => { const v = F.analizarBash(cmd, rama); return v?.accion === 'preguntar' ? v.que : undefined }
const bloquea = (cmd: string, rama?: string) => F.analizarBash(cmd, rama)?.accion === 'bloquear'
test('freno: bloquea push --force en todas sus formas', () => {
  for (const c of ['git push --force', 'git push -f origin x', 'git push origin +trabajo', 'git -C repo push --mirror', 'cd repo && git push -uf origin x'])
    assert.ok(bloquea(c), c)
  assert.equal(pide('git push --force-with-lease origin x'), 'git push --force-with-lease')
})
test('freno: pide confirmación para push o merge a main', () => {
  assert.equal(pide('git push origin main'), 'push a main')
  assert.equal(pide('git push origin HEAD:main'), 'push a main')
  assert.equal(pide('git push', 'main'), 'push a main')
  assert.equal(pide('git checkout main && git merge trabajo', 'trabajo'), 'git merge en main')
  assert.equal(pide('git merge trabajo', 'master'), 'git merge en master')
})
test('freno: unir PR, Netlify, Supabase, .env → pide confirmación', () => {
  assert.equal(pide('gh pr merge 12 --squash'), 'gh pr merge')
  assert.equal(pide('gh api -X PUT repos/o/r/pulls/3/merge'), 'unir un PR por gh api')
  assert.equal(pide('npx netlify deploy --prod'), 'publicar en Netlify (producción)')
  assert.equal(pide('supabase functions deploy cobro'), 'desplegar funciones en Supabase')
  assert.equal(pide('supabase db push'), 'aplicar migraciones en Supabase')
  assert.equal(pide('echo X=1 >> .env.local'), 'editar un archivo .env')
  assert.equal(F.analizarHerramienta('Edit', { file_path: '/p/.env' })?.que, 'editar un archivo .env')
  assert.equal(F.analizarHerramienta('mcp__Supabase__apply_migration', {})?.tipo, 'datos')
  assert.equal(F.analizarHerramienta('mcp__Netlify__netlify-deploy-services-updater', {})?.tipo, 'publicacion')
})
test('freno: sin falsos positivos en acciones normales', () => {
  for (const c of ['git push -u origin trabajo', 'git push origin claude/mods-copiloto', 'git merge main', 'git status', 'cat README.md', 'npm run build', 'netlify status', 'supabase status', 'grep -r .env src'])
    assert.equal(F.analizarBash(c, 'trabajo'), undefined, c)
  assert.equal(F.analizarHerramienta('Edit', { file_path: '/p/src/env.ts' }), undefined)
  assert.equal(F.analizarHerramienta('mcp__Supabase__list_tables', {}), undefined)
})
test('freno: git commit se escanea; con -a o git add, todo', () => {
  assert.deepEqual(F.analizarBash('git commit -m x'), { accion: 'escanear', todo: false })
  assert.deepEqual(F.analizarBash('git commit -am x'), { accion: 'escanear', todo: true })
  assert.deepEqual(F.analizarBash('git add . && git commit -m x'), { accion: 'escanear', todo: true })
})
test('freno: commit con clave falsa en el repo de mentira → la encuentra', () => {
  writeFileSync(`${repo}/config.js`, `export const k = "${SK}"\nconst t = "${JWT}"\n${PRIV}\n${SR}\n`)
  sh(['add', 'config.js'])
  const h = F.buscarSecretos(sh(['diff', '--cached', '-U0', '--no-color']))
  assert.deepEqual(h.map(x => x.tipo).sort(), ['JWT', 'clave privada', 'clave sk-', 'service_role'])
  assert.ok(h.every(x => x.archivo === 'config.js'))
  assert.ok(!JSON.stringify(h).includes(SK.slice(5))) // nunca devuelve el valor
  sh(['reset', '-q']); rmSync(`${repo}/config.js`)
})
test('freno: sin falsos positivos en claves de ejemplo y texto normal', () => {
  const diff = ['+++ b/README.md',
    '+OPENAI_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxxxxx',
    '+usa la clave service_role solo en el servidor',
    '+SUPABASE_SERVICE_ROLE_KEY=<tu-clave>',
    '+const task-manager-with-long-name-here = 1',
    '+token = process.env.TOKEN',
    '+ eyJ es el inicio de un JWT',
    '-' + SK, // una línea quitada no cuenta
  ].join('\n')
  assert.deepEqual(F.buscarSecretos(diff), [])
  assert.equal(F.esEnvReal('.env.example'), false); assert.equal(F.esEnvReal('app/.env.production'), true)
})
test('freno: aviso más fuerte en acciones de datos con effort bajo', () => {
  const v = { tipo: 'datos' as const, que: 'aplicar migraciones en Supabase' }
  assert.equal(F.effortBajo('datos', 'claude-sonnet-5-5', 'high'), true)
  assert.equal(F.effortBajo('datos', 'claude-opus-5-5', 'low'), true)
  assert.equal(F.effortBajo('datos', 'claude-opus-5-5', 'high'), false)
  assert.equal(F.effortBajo('publicacion', 'claude-sonnet-5-5', 'low'), false)
  assert.match(F.textoPregunta(v, true, false), /^■ .*nivel bajo/)
  assert.match(F.textoPregunta(v, false, false), /^◐ Freno: vas a aplicar migraciones/)
  assert.match(F.textoPregunta(v, false, true), /^\[!\]/)
})

// ---------- Tiempo: la parte de cada hook que no es del motor ----------
test('tiempo: cada análisis + los git que lanza un hook < 100 ms', () => {
  const medir = (f: () => void) => { const t = performance.now(); f(); return performance.now() - t }
  const director = medir(() => { sh(['status', '--porcelain']); D.recomendar('Arregla supabase', ['supabase/a.ts']) })
  const barra = medir(() => { B.leerStatus(sh(['status', '--porcelain=v2', '--branch'])); sh(['log', '--since=@0', '--format=%h', '--', 'CONTINUE.md']) })
  const freno = medir(() => { sh(['branch', '--show-current']); F.analizarBash('git push origin main'); F.buscarSecretos(sh(['diff', '--cached', '-U0'])) })
  console.log(`  tiempos (ms): director ${director.toFixed(1)} · barra ${barra.toFixed(1)} · freno ${freno.toFixed(1)}`)
  for (const t of [director, barra, freno]) assert.ok(t < 100, `${t} ms`)
})

// ---------- Presupuesto: la línea por mensaje para Claude ----------
test('presupuesto: la línea del director cabe holgada en 150 tokens', () => {
  const linea = '[mis-reglas/director] recomendado Opus·xhigh; razón: dinero, datos, permisos, claves o publicación; actual: claude-sonnet-5-5·medium; cuota Codex: 3, ahorro'
  // Estimación conservadora: ~3 caracteres por token en español con símbolos.
  assert.ok(linea.length / 3 < 150, `${Math.ceil(linea.length / 3)} tokens`)
})

test('director: Haiku en una pregunta sencilla no es «falta»', () => {
  assert.equal(D.comparar(D.recomendar('¿qué hora es?'), 'claude-haiku-5-5', 'low'), undefined)
  assert.equal(D.comparar(D.recomendar('Implementa X'), 'claude-haiku-5-5', 'low')?.tipo, 'falta')
})
test('director: lee rama y cambios de git status v2 en una sola llamada', () => {
  writeFileSync(`${repo}/b c.txt`, 'x\n')
  const r = D.leerStatusV2(sh(['status', '--porcelain=v2', '--branch']))
  assert.equal(r.rama, 'trabajo'); assert.deepEqual(r.archivos, ['b c.txt'])
  rmSync(`${repo}/b c.txt`)
})
