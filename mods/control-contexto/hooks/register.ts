import type { Register } from 'claude-code'

const LIMITE = 150_000

export const register: Register = on => {
  let avisado = false
  on('turn.complete', async ($, e, next) => {
    const r = await next(e)
    const { context } = await $.session.usage()
    const usados = context.tokens ?? 0
    const miles = Math.round(usados / 1000)
    $.ui.status(`Contexto: ${miles} k${usados >= LIMITE ? ' · pide /compact' : ''}`)
    if (usados >= LIMITE && !avisado) {
      avisado = true
      $.ui.toast(`Contexto en ${miles} k (más de 150 k): guarda el estado y escribe /compact.`)
    }
    if (usados < LIMITE) avisado = false
    return r
  })
}
