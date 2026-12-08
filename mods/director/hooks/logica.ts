// Lógica pura del Director: sin $, sin red, sin archivos. La usan register.ts y las pruebas.

export type Modelo = 'haiku' | 'sonnet' | 'opus' | 'fable'
export type Effort = 'low' | 'medium' | 'high' | 'xhigh' | 'max'
export type Categoria = 'simple' | 'razonar' | 'codigo' | 'critico' | 'motor' | 'resistio'
export type Recomendacion = { categoria: Categoria; modelo: Modelo; effort: Effort; razon: string }

const RANGO_MODELO: Record<Modelo, number> = { haiku: 0, sonnet: 1, opus: 2, fable: 3 }
const RANGO_EFFORT: Record<Effort, number> = { low: 0, medium: 1, high: 2, xhigh: 3, max: 4 }

// La tabla del propietario (CLAUDE.md).
const TABLA: Record<Categoria, [Modelo, Effort, string]> = {
  simple: ['sonnet', 'low', 'pregunta o texto'],
  razonar: ['sonnet', 'medium', 'hay que razonar'],
  codigo: ['opus', 'medium', 'código'],
  critico: ['opus', 'high', 'dinero, datos, permisos, claves o publicación'],
  motor: ['opus', 'xhigh', 'motor financiero'],
  resistio: ['opus', 'xhigh', 'ya resistió un intento'],
}

const RESISTIO = /(?<![\p{L}\p{N}_])(sigue (fallando|sin funcionar|roto|igual)|vuelve a fallar|otra vez (falla|el mismo error|lo mismo)|todav[ií]a (falla|no funciona)|ya lo intent|no se arregl[oó]|tampoco funcion|segundo intento|no lo resolviste)/iu
const MOTOR = /(?<![\p{L}\p{N}_])motor (financiero|de c[aá]lculo|de finanzas)(?![\p{L}\p{N}_])|(?<![\p{L}\p{N}_])motor(?![\p{L}\p{N}_]).*(?<![\p{L}\p{N}_])(saldo|proyecci[oó]n|presupuesto|inter[eé]s)/iu
const CRITICO = /(?<![\p{L}\p{N}_])(supabase|migraci[oó]n(es)?|rls|base de datos|sql|pagos?|cobros?|dinero|saldos?|transacci[oó]n(es)?|plaid|stripe|claves?|tokens?|secretos?|credenciales?|permisos?|[.]env|publica(r|lo|la)?|publicaci[oó]n|despliega|deploy|netlify|producci[oó]n|datos reales)(?![\p{L}\p{N}_])/iu
const CODIGO = /(?<![\p{L}\p{N}_])(c[oó]digo|implementa|programa|arregla|corrige|refactori[zc]a|funci[oó]n|bug|error|fallo|test|pruebas?|componente|pantalla|script|hook|mod|endpoint|api|typescript|javascript|css|html|commit|compila|build)(?![\p{L}\p{N}_])/iu
const RAZONAR = /(?<![\p{L}\p{N}_])(por qu[eé]|compara|analiza|eval[uú]a|decide|ventajas|desventajas|estrategia|plan(ifica)?|dise[ñn]a|revisa|cu[aá]l es mejor|recomienda)(?![\p{L}\p{N}_])/iu
// Lo que la tabla pone en Sonnet aunque suene a código: unir un PR, /compact, preguntas cortas.
// Pregunta de concepto: termina en «?» y no pide hacer nada. Va a Sonnet aunque nombre supabase o claves.
const PREGUNTA = /^\s*¿?\s*(qu[eé]|c[oó]mo|cu[aá]l(es)?|cu[aá]ndo|d[oó]nde|por qu[eé]|para qu[eé]|es|son|hay|existe)(?![\p{L}\p{N}_])[^]*\?\s*$/iu
const ACCION = /(?<![\p{L}\p{N}_])(aplica|publica|despliega|cambia|arregla|corrige|implementa|crea|borra|elimina|sube|haz|hazlo|ejecuta|instala|migra|puedes|podr[ií]as|modifica|a[ñn]ade|quita|rota)(?![\p{L}\p{N}_])/iu
const SENCILLO = /^\s*(une|unir|mergea|merge)(?![\p{L}\p{N}_]).*(?<![\p{L}\p{N}_])(pr|pull request)(?![\p{L}\p{N}_])|^\s*\/compact(?![\p{L}\p{N}_])/iu

// Archivos que suben el nivel de una tarea de código (capa de contexto).
const SENSIBLES: [RegExp, Categoria, string][] = [
  [/(^|\/)motor[^/]*\/|(^|\/)[^/]*motor[^/]*\.(m?[jt]sx?|py|sql)$/i, 'motor', 'toca el motor'],
  [/(^|\/)supabase\//i, 'critico', 'toca supabase/'],
  [/(^|\/)\.env[^/]*$/i, 'critico', 'toca .env'],
  [/(^|\/)netlify\.toml$/i, 'critico', 'toca netlify.toml'],
  [/(^|\/)scripts\/[^/]*(publica|deploy|despliega|release)[^/]*$/i, 'critico', 'toca un script de publicación'],
  [/(^|\/)[^/]*(pago|payment|billing|cobro|stripe|plaid)[^/]*$/i, 'critico', 'toca pagos'],
]

export function clasificar(texto: string): Categoria {
  const t = texto.slice(0, 4000)
  if (SENCILLO.test(t)) return 'simple'
  if (RESISTIO.test(t)) return 'resistio'
  if (t.length < 300 && PREGUNTA.test(t) && !ACCION.test(t)) return RAZONAR.test(t) ? 'razonar' : 'simple'
  if (MOTOR.test(t)) return 'motor'
  if (CRITICO.test(t)) return 'critico'
  if (CODIGO.test(t)) return 'codigo'
  if (RAZONAR.test(t) || t.length > 600) return 'razonar'
  return 'simple'
}

/** Sube una tarea de código según los archivos tocados. Nunca sube una pregunta o un texto. */
export function recomendar(texto: string, archivos: readonly string[] = []): Recomendacion {
  let categoria = clasificar(texto)
  let razon = TABLA[categoria][2]
  if (categoria === 'codigo' || categoria === 'critico') {
    for (const [re, cat, r] of SENSIBLES) {
      const toca = archivos.some(a => re.test(a))
      if (toca && orden(cat) > orden(categoria)) { categoria = cat; razon = r }
      else if (toca && cat === categoria && razon === TABLA[categoria][2]) razon = r
    }
  }
  const [modelo, effort] = TABLA[categoria]
  return { categoria, modelo, effort, razon }
}

function orden(c: Categoria): number {
  return ['simple', 'razonar', 'codigo', 'critico', 'motor', 'resistio'].indexOf(c)
}

export function normalizarModelo(id: string | undefined): Modelo | undefined {
  const m = (id ?? '').toLowerCase()
  if (m.includes('opus')) return 'opus'
  if (m.includes('sonnet')) return 'sonnet'
  if (m.includes('haiku')) return 'haiku'
  if (m.includes('fable')) return 'fable'
  return undefined
}

export function normalizarEffort(v: unknown): Effort | undefined {
  return typeof v === 'string' && v in RANGO_EFFORT ? (v as Effort) : undefined
}

export type Aviso = { tipo: 'falta' | 'sobra'; clave: string; texto: string }

/**
 * Compara lo recomendado con lo actual. Solo avisa si la diferencia es clara:
 * modelo distinto, o effort a 2+ niveles (1 basta si falta en una tarea crítica).
 */
export function comparar(rec: Recomendacion, modeloId: string | undefined, effortActual: Effort | undefined): Aviso | undefined {
  const modelo = normalizarModelo(modeloId)
  if (!modelo) return undefined
  if (modelo === 'haiku' && rec.categoria === 'simple') return undefined // más barato aún: no es falta
  const dm = RANGO_MODELO[rec.modelo] - RANGO_MODELO[modelo]
  const de = effortActual ? RANGO_EFFORT[rec.effort] - RANGO_EFFORT[effortActual] : 0
  const critica = rec.categoria === 'critico' || rec.categoria === 'motor' || rec.categoria === 'resistio'
  let tipo: 'falta' | 'sobra' | undefined
  let que = ''
  if (dm > 0) { tipo = 'falta'; que = 'modelo' }
  else if (dm < 0) { tipo = 'sobra'; que = 'modelo' }
  else if (de >= (critica ? 1 : 2)) { tipo = 'falta'; que = 'effort' }
  else if (de <= -2) { tipo = 'sobra'; que = 'effort' }
  if (!tipo) return undefined
  const actual = `${nombre(modelo)}${effortActual ? ` · ${effortActual}` : ''}`
  const pide = `${nombre(rec.modelo)} · /effort ${rec.effort}`
  const texto = tipo === 'falta'
    ? `Esto pide ${pide} (${rec.razon}); estás en ${actual}. Cámbialo y reenvía.`
    : `Esto basta con ${pide} (${rec.razon}); estás en ${actual}. Puedes bajar y ahorrar cuota.`
  return { tipo, clave: `${tipo}-${que}`, texto }
}

export function nombre(m: Modelo): string {
  return m.charAt(0).toUpperCase() + m.slice(1)
}

// ---- Aprendizaje: solo categoría de aviso y si se siguió o se ignoró. ----
export type Aprendizaje = Record<string, { seguido: number; ignorado: number; vistos: number }>

/** ¿Se muestra este aviso? Los que se ignoran a menudo salen menos (1 de cada 2, 3 o 4). Los de falta en tareas críticas, siempre. */
export function mostrar(a: Aprendizaje, clave: string, critica: boolean): boolean {
  const r = a[clave]
  if (!r || (critica && clave.startsWith('falta'))) return true
  const exceso = r.ignorado - r.seguido
  if (exceso < 3) return true
  const cada = Math.min(4, 1 + Math.floor(exceso / 3))
  return r.vistos % cada === 0
}

export function registrar(a: Aprendizaje, clave: string, que: 'seguido' | 'ignorado' | 'visto'): Aprendizaje {
  const r = { seguido: 0, ignorado: 0, vistos: 0, ...(a[clave] ?? {}) }
  if (que === 'visto') r.vistos += 1
  else r[que] += 1
  return { ...a, [clave]: r }
}

/** ¿El cambio de modelo/effort entre dos mensajes va en la dirección que pidió el aviso? */
export function seSiguio(aviso: Aviso, antes: { modelo?: string; effort?: Effort }, ahora: { modelo?: string; effort?: Effort }): boolean {
  const ma = normalizarModelo(antes.modelo), mb = normalizarModelo(ahora.modelo)
  const dm = ma && mb ? RANGO_MODELO[mb] - RANGO_MODELO[ma] : 0
  const de = antes.effort && ahora.effort ? RANGO_EFFORT[ahora.effort] - RANGO_EFFORT[antes.effort] : 0
  return aviso.tipo === 'falta' ? dm > 0 || de > 0 : dm < 0 || de < 0
}

export function mayorEffort(a: Effort, b: Effort): boolean {
  return RANGO_EFFORT[a] > RANGO_EFFORT[b]
}

// ---- Codex: lectura tolerante de la salida de scripts/codex-nivel.mjs ----
export function leerCodex(salida: string): { nivel?: string; modo?: string } {
  const s = salida.trim().slice(0, 4000)
  try {
    const j = JSON.parse(s) as Record<string, unknown>
    const nivel = j.nivel ?? j.level
    const modo = j.modo ?? j.mode ?? j.cuota
    return { nivel: typeof nivel === 'string' ? nivel : undefined, modo: typeof modo === 'string' ? modo : undefined }
  } catch { /* texto */ }
  const nivel = /nivel\s*[:=]\s*([\w-]+)/i.exec(s)?.[1]
  const modo = /(?:modo|cuota)\s*[:=]\s*([\w-]+)/i.exec(s)?.[1]
  return { nivel, modo }
}

// ---- Arranque: resumen de CONTINUE.md, rama y cambios. Máx. ~400 tokens (1400 caracteres). ----
export function seccion(md: string, titulo: RegExp): string {
  const lineas = md.split('\n')
  const i = lineas.findIndex(l => /^#{1,4}\s/.test(l) && titulo.test(l))
  if (i < 0) return ''
  const out: string[] = []
  for (const l of lineas.slice(i + 1)) {
    if (/^#{1,4}\s/.test(l)) break
    if (l.trim()) out.push(l.trim())
  }
  return out.join('\n')
}

export function siguienteTarea(md: string): string | undefined {
  const s = seccion(md, /siguiente|pr[oó]xim|pendiente/i)
  const primera = s.split('\n').find(l => l.replace(/^[-*\d.)\s[\]x]+/i, '').trim())
  if (primera) return primera.replace(/^[-*\d.)\s]+/, '').replace(/^\[ \]\s*/, '').trim()
  return /siguiente(?: tarea)?\s*[:：]\s*(.+)/i.exec(md)?.[1]?.trim()
}

export function resumenArranque(p: { continueMd?: string; rama?: string; cambios: number; simbolo: string }): string {
  const partes: string[] = []
  const estado = p.continueMd ? seccion(p.continueMd, /estado actual/i) : ''
  if (estado) partes.push(`Estado actual: ${recortar(estado.replace(/\n/g, ' · '), 700)}`)
  partes.push(`Rama: ${p.rama ?? 'sin git'}; cambios sin commit: ${p.cambios}.`)
  const sig = p.continueMd ? siguienteTarea(p.continueMd) : undefined
  if (sig) {
    const r = recomendar(sig)
    partes.push(`Siguiente: ${recortar(sig, 200)} → ${nombre(r.modelo)} · /effort ${r.effort}.`)
  }
  return recortar(`${p.simbolo} ${partes.join('\n')}`, 1400)
}

export function recortar(s: string, n: number): string {
  return s.length <= n ? s : `${s.slice(0, n - 1)}…`
}

// ---- Estilo común ----
export function simbolos(ascii: boolean) {
  return ascii
    ? { bien: '[ok]', atencion: '[!]', detener: '[x]', info: '[i]' }
    : { bien: '✓', atencion: '◐', detener: '■', info: '○' }
}

/** Interpreta `git status --porcelain=v2 --branch`: rama y rutas cambiadas. */
export function leerStatusV2(salida: string): { rama: string; archivos: string[] } {
  let rama = '(sin rama)'
  const archivos: string[] = []
  for (const l of salida.split('\n')) {
    if (l.startsWith('# branch.head ')) rama = l.slice(14).trim()
    else if (l.startsWith('1 ')) archivos.push(l.split(' ').slice(8).join(' '))
    else if (l.startsWith('2 ')) archivos.push((l.split(' ').slice(9).join(' ').split('\t')[0]) ?? '')
    else if (l.startsWith('u ')) archivos.push(l.split(' ').slice(10).join(' '))
    else if (l.startsWith('? ')) archivos.push(l.slice(2))
  }
  return { rama, archivos }
}
