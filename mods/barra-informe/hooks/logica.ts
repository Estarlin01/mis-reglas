// Lógica pura de la barra y del cierre de sesión. Sin $, sin red.

export const LIMITE = 150_000

export type Nivel = 'bien' | 'atencion' | 'detener'
export type Git = {
  rama?: string // undefined: no es un repositorio
  sinCommit: number
  sinPush: number | undefined // undefined: la rama no tiene remoto
  continueCambio: boolean | undefined // undefined: el proyecto no usa CONTINUE.md
}

export function simbolos(ascii: boolean) {
  return ascii
    ? { bien: '[ok]', atencion: '[!]', detener: '[x]', info: '[i]' }
    : { bien: '✓', atencion: '◐', detener: '■', info: '○' }
}

// Paleta sobria: gris, verde, ámbar y rojo apagados. El símbolo siempre acompaña al color.
export const COLOR = { gris: '#8a8f98', verde: '#6f9a7a', ambar: '#b8955a', rojo: '#b06a6a' } as const

export function nivelContexto(tokens: number): Nivel {
  if (tokens >= LIMITE) return 'detener'
  if (tokens >= LIMITE * 0.8) return 'atencion'
  return 'bien'
}

export function corto(modelo: string | undefined): string {
  const m = (modelo ?? '').toLowerCase()
  for (const n of ['opus', 'sonnet', 'haiku', 'fable']) if (m.includes(n)) return n.charAt(0).toUpperCase() + n.slice(1)
  return modelo ?? '?'
}

export function alDia(g: Git): boolean {
  return g.sinCommit === 0 && (g.sinPush ?? 0) === 0
}

export type Barra = { texto: string; partes: { texto: string; color: string }[] }

export function barra(p: { modelo?: string; effort?: string; tokens: number; costo?: number; git: Git; ascii: boolean }): Barra {
  const s = simbolos(p.ascii)
  const nivel = nivelContexto(p.tokens)
  const ctx = `${s[nivel]} ${Math.round(p.tokens / 1000)}k/150k${nivel === 'detener' ? ' /compact' : ''}`
  const partes: { texto: string; color: string }[] = [
    { texto: `${corto(p.modelo)}${p.effort ? ` · ${p.effort}` : ''}`, color: COLOR.gris },
    { texto: ctx, color: nivel === 'bien' ? COLOR.gris : nivel === 'atencion' ? COLOR.ambar : COLOR.rojo },
  ]
  if (p.git.rama !== undefined) {
    partes.push({ texto: p.git.rama, color: COLOR.gris })
    partes.push(alDia(p.git)
      ? { texto: `${s.bien} al día`, color: COLOR.verde }
      : { texto: `${s.atencion} pendiente`, color: COLOR.ambar })
  }
  if (p.costo !== undefined) partes.push({ texto: `~$${p.costo.toFixed(2)}`, color: COLOR.gris })
  return { texto: partes.map(x => x.texto).join(' · '), partes }
}

/** Cierre de tarea: «Ya puedes escribir /compact» o lo que falta. Solo avisa. */
export function cierre(g: Git, ascii: boolean): { ok: boolean; texto: string } {
  const s = simbolos(ascii)
  const falta: string[] = []
  if (g.continueCambio === false) falta.push('actualizar CONTINUE.md')
  if (g.sinCommit > 0) falta.push(`commit (${g.sinCommit} archivo${g.sinCommit === 1 ? '' : 's'})`)
  if (g.sinPush === undefined && g.sinCommit === 0) falta.push('push (la rama no tiene remoto)')
  else if ((g.sinPush ?? 0) > 0) falta.push(`push (${g.sinPush} commit${g.sinPush === 1 ? '' : 's'})`)
  if (falta.length === 0) return { ok: true, texto: `${s.bien} Todo guardado y subido. Ya puedes escribir /compact.` }
  return { ok: false, texto: `${s.atencion} Antes de /compact falta: ${falta.join(', ')}. No hago commits: pídeselo a Claude.` }
}

/** Interpreta la salida de `git status --porcelain=v2 --branch`. */
export function leerStatus(salida: string): { rama: string; sinCommit: number; sinPush: number | undefined; archivos: string[] } {
  let rama = '(sin rama)'
  let sinPush: number | undefined
  const archivos: string[] = []
  for (const l of salida.split('\n')) {
    if (l.startsWith('# branch.head ')) rama = l.slice(14).trim() === '(detached)' ? '(detached)' : l.slice(14).trim()
    else if (l.startsWith('# branch.ab ')) sinPush = Number(/\+(\d+)/.exec(l)?.[1] ?? 0)
    else if (l && !l.startsWith('#')) archivos.push(l.split(/\s/).pop() ?? '')
  }
  return { rama, sinCommit: archivos.length, sinPush, archivos }
}
