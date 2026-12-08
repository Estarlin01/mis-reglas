// Lógica pura del Freno: decide si una acción se bloquea, se pregunta o pasa. Sin $, sin red.
// Nunca lee el contenido de .env: solo mira rutas y el texto del comando.

export type Tipo = 'git' | 'publicacion' | 'datos'
export type Veredicto = { accion: 'bloquear' | 'preguntar'; tipo: Tipo; que: string } | { accion: 'escanear'; todo: boolean }

const PRINCIPAL = /^(main|master)$/

export function simbolos(ascii: boolean) {
  return ascii
    ? { bien: '[ok]', atencion: '[!]', detener: '[x]', info: '[i]' }
    : { bien: '✓', atencion: '◐', detener: '■', info: '○' }
}

/** Parte un comando de shell en tramos (&&, ||, ;, |, salto de línea) y cada tramo en palabras. */
export function tramos(cmd: string): string[][] {
  return cmd
    .split(/&&|\|\||[;|\n]/)
    .map(t => (t.match(/"[^"]*"|'[^']*'|\S+/g) ?? []).map(w => w.replace(/^["']|["']$/g, '')))
    .filter(t => t.length > 0)
}

/** Directorio donde corre git: `cd X && …` o `git -C X`. */
export function directorio(cmd: string): string | undefined {
  for (const t of tramos(cmd)) {
    if (t[0] === 'cd' && t[1]) return t[1]
    const i = t.indexOf('-C')
    if (t[0] === 'git' && i > 0 && t[i + 1]) return t[i + 1]
  }
  return undefined
}

const ENV = /(^|\/)\.env[^/\s]*$/

/** Analiza un comando de Bash. `rama` es la rama actual (si se sabe). Devuelve el veredicto más fuerte. */
export function analizarBash(cmd: string, rama?: string): Veredicto | undefined {
  let ramaSim = rama
  let huboAdd = false
  const veredictos: Veredicto[] = []
  for (let t of tramos(cmd)) {
    t = sinPrefijos(t)
    const [c0, c1, c2] = t
    if (c0 === 'git') {
      const args = argsGit(t)
      const sub = args[0]
      if ((sub === 'checkout' || sub === 'switch') && args[1] && !args[1].startsWith('-')) ramaSim = args[args.length - 1]
      if (sub === 'push') veredictos.push(...push(args.slice(1), ramaSim))
      if (sub === 'merge' && ramaSim && PRINCIPAL.test(ramaSim) && !args.includes('--abort'))
        veredictos.push({ accion: 'preguntar', tipo: 'git', que: `git merge en ${ramaSim}` })
      if (sub === 'add') huboAdd = true
      if (sub === 'commit') veredictos.push({ accion: 'escanear', todo: huboAdd || args.some(a => a === '--all' || (/^-[a-zA-Z]*a/.test(a) && !a.startsWith('--'))) })
    } else if (c0 === 'gh') {
      if (c1 === 'pr' && c2 === 'merge') veredictos.push({ accion: 'preguntar', tipo: 'git', que: 'gh pr merge' })
      if (c1 === 'api' && t.some(w => /\/pulls\/\d+\/merge\b|\/merges\b|auto_merge/.test(w)))
        veredictos.push({ accion: 'preguntar', tipo: 'git', que: 'unir un PR por gh api' })
    } else if ((c0 === 'netlify' || c0 === 'ntl') && t.includes('deploy')) {
      veredictos.push({ accion: 'preguntar', tipo: 'publicacion', que: `publicar en Netlify${t.includes('--prod') ? ' (producción)' : ''}` })
    } else if (c0 === 'supabase') {
      const s = t.slice(1).filter(w => !w.startsWith('-')).join(' ')
      if (/^functions deploy/.test(s)) veredictos.push({ accion: 'preguntar', tipo: 'datos', que: 'desplegar funciones en Supabase' })
      else if (/^(db push|db reset|migration (up|repair|squash))/.test(s)) veredictos.push({ accion: 'preguntar', tipo: 'datos', que: 'aplicar migraciones en Supabase' })
      else if (/^secrets (set|unset)/.test(s)) veredictos.push({ accion: 'preguntar', tipo: 'datos', que: 'cambiar secretos de Supabase' })
    } else if (/^(npm|pnpm|yarn|bun)$/.test(c0 ?? '') && t.some((w, i) => i > 0 && /^(deploy|publish|release)(:|$)/.test(w))) {
      veredictos.push({ accion: 'preguntar', tipo: 'publicacion', que: `publicar (${t.slice(0, 3).join(' ')})` })
    }
    // Escribir en .env desde la terminal (>, >>, tee, sed -i, cp, mv). No se lee nada del archivo.
    const escribeEnv = t.some((w, i) => (/^>>?$/.test(w) && ENV.test(t[i + 1] ?? '')) || /^>>?\S*\.env/.test(w) && ENV.test(w.replace(/^>>?/, '')))
      || ((c0 === 'tee' || c0 === 'cp' || c0 === 'mv' || (c0 === 'sed' && t.includes('-i'))) && t.slice(1).some(w => ENV.test(w)))
    if (escribeEnv) veredictos.push({ accion: 'preguntar', tipo: 'datos', que: 'editar un archivo .env' })
  }
  return veredictos.find(v => v.accion === 'bloquear') ?? veredictos.find(v => v.accion === 'escanear') ?? veredictos[0]
}

function sinPrefijos(t: string[]): string[] {
  let i = 0
  while (i < t.length && (/^[A-Z_][A-Z0-9_]*=/.test(t[i]!) || t[i] === 'sudo' || t[i] === 'command' || t[i] === 'env')) i++
  if (t[i] === 'npx' || t[i] === 'bunx' || (t[i] === 'pnpm' && t[i + 1] === 'dlx')) i += t[i] === 'pnpm' ? 2 : 1
  while (i < t.length && t[i]!.startsWith('-') && (t[i - 1] === 'npx' || t[i - 1] === 'bunx')) i++
  return t.slice(i)
}

function argsGit(t: string[]): string[] {
  const a = t.slice(1)
  while (a.length && a[0]!.startsWith('-')) a.splice(0, a[0] === '-C' || a[0] === '-c' ? 2 : 1)
  return a
}

function push(args: string[], rama?: string): Veredicto[] {
  const flags = args.filter(a => a.startsWith('-'))
  const pos = args.filter((a, i) => !a.startsWith('-') && !/^(-o|--push-option|--repo|--receive-pack|--exec)$/.test(args[i - 1] ?? ''))
  const refs = pos.slice(1)
  const fuerza = flags.some(f => f === '--force' || f === '--mirror' || /^-[a-zA-Z]*f[a-zA-Z]*$/.test(f)) || refs.some(r => r.startsWith('+'))
  if (fuerza) return [{ accion: 'bloquear', tipo: 'git', que: 'git push --force' }]
  const out: Veredicto[] = []
  if (flags.some(f => f.startsWith('--force-with-lease') || f.startsWith('--force-if-includes')))
    out.push({ accion: 'preguntar', tipo: 'git', que: 'git push --force-with-lease' })
  const destinos = refs.map(r => r.split(':').pop()!.replace(/^refs\/heads\//, ''))
  const aMain = destinos.some(d => PRINCIPAL.test(d)) || (refs.length === 0 && rama !== undefined && PRINCIPAL.test(rama))
    || (refs.length === 0 && flags.includes('--all'))
  if (aMain) out.push({ accion: 'preguntar', tipo: 'git', que: 'push a main' })
  return out
}

/** Herramientas que no son Bash: Edit/Write sobre .env y conectores de publicación o datos. */
export function analizarHerramienta(tool: string, input: { file_path?: unknown; notebook_path?: unknown } | undefined): Veredicto | undefined {
  const ruta = input?.file_path ?? input?.notebook_path
  if (/^(Edit|Write|MultiEdit|NotebookEdit)$/.test(tool) && typeof ruta === 'string' && ENV.test(ruta))
    return { accion: 'preguntar', tipo: 'datos', que: 'editar un archivo .env' }
  if (/netlify/i.test(tool) && /deploy.*updater|create.?deploy|deploy-site/i.test(tool))
    return { accion: 'preguntar', tipo: 'publicacion', que: 'publicar en Netlify' }
  if (/supabase/i.test(tool)) {
    if (/apply_migration|merge_branch|reset_branch|rebase_branch|restore_project/i.test(tool)) return { accion: 'preguntar', tipo: 'datos', que: 'aplicar migraciones en Supabase' }
    if (/deploy_edge_function/i.test(tool)) return { accion: 'preguntar', tipo: 'datos', que: 'desplegar funciones en Supabase' }
    if (/create_edge_function_secret/i.test(tool)) return { accion: 'preguntar', tipo: 'datos', que: 'cambiar secretos de Supabase' }
  }
  if (/github/i.test(tool) && /merge_pull_request/i.test(tool)) return { accion: 'preguntar', tipo: 'git', que: 'unir un PR' }
  return undefined
}

// ---- Claves y tokens en un diff ----
type Patron = { tipo: string; re: RegExp }
const PATRONES: Patron[] = [
  { tipo: 'clave privada', re: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP |ENCRYPTED )?PRIVATE KEY(?: BLOCK)?-----/ },
  { tipo: 'clave sk-', re: /(?<![A-Za-z0-9_-])sk-(?:ant-|proj-|live-|test-)?[A-Za-z0-9_-]{20,}/ },
  { tipo: 'clave de Stripe', re: /(?<![A-Za-z0-9])[rs]k_(?:live|test)_[A-Za-z0-9]{16,}/ },
  { tipo: 'JWT', re: /(?<![A-Za-z0-9_-])eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/ },
  { tipo: 'service_role', re: /service_role[A-Za-z_]*["']?\s*[:=]\s*["']?[A-Za-z0-9._-]{30,}/i },
  { tipo: 'token de GitHub', re: /(?<![A-Za-z0-9])(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})/ },
  { tipo: 'clave de AWS', re: /(?<![A-Z0-9])AKIA[0-9A-Z]{16}(?![A-Z0-9])/ },
  { tipo: 'token de Slack', re: /(?<![A-Za-z0-9])xox[abprs]-[A-Za-z0-9-]{20,}/ },
  { tipo: 'clave de Google', re: /(?<![A-Za-z0-9])AIza[0-9A-Za-z_-]{35}/ },
]

// Ejemplos y marcadores: no son claves reales.
const MARCADOR = /x{6,}|\.\.\.|<[^>]*>|\$\{|\{\{|your[_-]|tu[_-]clave|example|ejemplo|placeholder|dummy|fake|redacted|changeme|\*{4,}/i

function parecenReal(valor: string): boolean {
  if (MARCADOR.test(valor)) return false
  const cuerpo = valor.replace(/^[^_-]*[_-]/, '')
  if (/^(.)\1+$/.test(cuerpo)) return false // aaaaaa…
  return new Set(cuerpo).size >= 8 // poca variedad = relleno
}

/** Busca claves en las líneas añadidas de un diff unificado. Nunca devuelve el valor, solo archivo y tipo. */
export function buscarSecretos(diff: string): { archivo: string; tipo: string }[] {
  const out: { archivo: string; tipo: string }[] = []
  let archivo = '?'
  for (const l of diff.split('\n')) {
    if (l.startsWith('+++ ')) { archivo = l.slice(4).replace(/^b\//, ''); continue }
    if (!l.startsWith('+') || l.length > 20000) continue
    for (const p of PATRONES) {
      const m = p.re.exec(l)
      if (m && (p.tipo === 'clave privada' || parecenReal(m[0]))) {
        if (!out.some(o => o.archivo === archivo && o.tipo === p.tipo)) out.push({ archivo, tipo: p.tipo })
      }
    }
    if (out.length >= 5) break
  }
  return out
}

/** Archivos .env que no son plantillas (.env.example, .sample, .template). Solo se mira el nombre. */
export function esEnvReal(ruta: string): boolean {
  return ENV.test(ruta) && !/\.(example|sample|template|dist)$/i.test(ruta)
}

/** ¿El effort o el modelo actual se quedan cortos para una acción de datos? */
export function effortBajo(tipo: Tipo, modelo: string | undefined, effort: string | undefined): boolean {
  if (tipo !== 'datos') return false
  const opus = /opus|fable/i.test(modelo ?? '')
  return !opus || effort === 'low' || effort === 'medium'
}

export function textoPregunta(v: { tipo: Tipo; que: string }, bajo: boolean, ascii: boolean): string {
  const s = simbolos(ascii)
  const base = `${s.atencion} Freno: vas a ${v.que}. Te pido confirmación.`
  return bajo
    ? `${s.detener} Freno: vas a ${v.que} (dinero o datos) con un nivel bajo. Revísalo con cuidado; lo indicado es Opus · /effort high.`
    : base
}

export function textoBloqueo(que: string, ascii: boolean): string {
  return `${simbolos(ascii).detener} Freno: ${que} está prohibido. Lo bloqueo; hazlo a mano si de verdad hace falta.`
}
