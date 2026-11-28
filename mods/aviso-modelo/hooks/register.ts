import type { Register } from 'claude-code'

// Palabras que suelen pedir Opus (código, dinero o datos). Solo avisa, no bloquea.
const CRITICO = /\b(motor|supabase|plaid|pagos?|ya lo pagu[eé]|publica[rn]?|netlify|deploy|claves?|permisos?|migraci[oó]n)\b/i
const CODIGO = /\b(c[oó]digo|arregla|implementa|funci[oó]n|bug|error|prueba[s]?|refactor|pantalla|commit)\b/i

export const register: Register = on => {
  on('prompt.submit', ($, e, next) => {
    if (!e.command) {
      if (CRITICO.test(e.text)) $.ui.toast('Esto parece dinero o datos: Opus · /effort high.')
      else if (CODIGO.test(e.text)) $.ui.toast('Esto parece código: Opus · /effort medium.')
    }
    return next(e)
  })
}
