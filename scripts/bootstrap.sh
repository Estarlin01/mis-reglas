#!/usr/bin/env bash
# Prepara cualquier entorno (nube o Mac) con las reglas generales del propietario.
# Idempotente y no destructivo: se puede ejecutar siempre; no toca archivos de ningún proyecto.
# Uso en un entorno nuevo (una sola línea, siempre la misma):
#   git clone -q --depth 1 https://github.com/Estarlin01/mis-reglas /tmp/mis-reglas 2>/dev/null || git -C /tmp/mis-reglas pull -q; bash /tmp/mis-reglas/scripts/bootstrap.sh
# Variables opcionales:
#   MR_CODEX=1   instala Codex (@openai/codex) si falta
#   MR_MODS=0    no instala los mods de Claude Code (y, en una sesión, los apaga todos)
set -u
# Si se ejecuta por tubería (curl ... | bash) no hay ruta de script: se clona el repositorio a una carpeta temporal.
FUENTE="${BASH_SOURCE[0]:-}"
if [ -n "$FUENTE" ] && [ -f "$(dirname "$FUENTE")/../CLAUDE.md" ]; then
  RAIZ="$(cd "$(dirname "$FUENTE")/.." && pwd)"
else
  RAIZ="$(mktemp -d)/mis-reglas"
  if ! git clone -q --depth 1 https://github.com/Estarlin01/mis-reglas "$RAIZ" 2>/dev/null; then
    echo "mis-reglas: no se pudo descargar el repositorio (revisa la red)"; exit 0
  fi
fi
CLAUDE_DIR="${HOME}/.claude"
CODEX_DIR="${HOME}/.codex"
AVISOS=0

copiar() { # origen destino  (guarda una copia .bak una sola vez si el destino era distinto)
  local origen="$1" destino="$2"
  if [ ! -f "$origen" ]; then echo "  aviso: falta $origen; no se copió $destino"; AVISOS=1; return 0; fi
  mkdir -p "$(dirname "$destino")"
  if [ -f "$destino" ] && ! cmp -s "$origen" "$destino" && [ ! -f "${destino}.bak" ]; then
    cp "$destino" "${destino}.bak"
    echo "  copia de seguridad: ${destino}.bak"
  fi
  cp "$origen" "$destino"
  echo "  ok: $destino"
}

echo "mis-reglas: reglas generales"
copiar "$RAIZ/CLAUDE.md" "$CLAUDE_DIR/CLAUDE.md"
copiar "$RAIZ/AGENTS.md" "$CODEX_DIR/AGENTS.md"

# Configuración por defecto de Codex: solo si no existe (nunca pisa la del propietario).
if [ ! -f "$CODEX_DIR/config.toml" ]; then
  cat > "$CODEX_DIR/config.toml" <<'TOML'
model = "gpt-6.2-sol"
model_reasoning_effort = "medium"
TOML
  echo "  ok: $CODEX_DIR/config.toml (valores por defecto)"
fi

# Skills propias para Codex, si el repo las trae en skills/.
if [ -d "$RAIZ/skills" ]; then
  for d in "$RAIZ"/skills/*/; do
    [ -f "${d}SKILL.md" ] || continue
    nombre="$(basename "$d")"
    mkdir -p "${HOME}/.agents/skills/$nombre"
    cp -r "${d}." "${HOME}/.agents/skills/$nombre/"
    echo "  ok: skill $nombre"
  done
fi

# Mods de Claude Code (no fatal si falla).
if [ "${MR_MODS:-1}" != "0" ] && command -v claude >/dev/null 2>&1; then
  claude plugin marketplace add "$RAIZ" >/dev/null 2>&1 || true
  claude plugin marketplace update mis-reglas >/dev/null 2>&1 || true
  # Mods retirados (sustituidos por director y barra-informe): se quitan si están; si no, no pasa nada.
  for m in control-contexto aviso-modelo; do
    claude plugin uninstall "${m}@mis-reglas" --scope user >/dev/null 2>&1 && echo "  ok: retirado el mod $m"
  done
  for m in director barra-informe freno-seguridad; do
    if claude plugin install "${m}@mis-reglas" --scope user >/dev/null 2>&1; then echo "  ok: mod $m"; else echo "  aviso: no se pudo instalar el mod $m"; AVISOS=1; fi
  done
fi

# Codex, solo si se pide.
if [ "${MR_CODEX:-0}" = "1" ] && ! command -v codex >/dev/null 2>&1; then
  if npm i -g @openai/codex >/dev/null 2>&1; then echo "  ok: Codex instalado"; else echo "  aviso: no se pudo instalar Codex"; AVISOS=1; fi
fi

echo "mis-reglas: listo$([ "$AVISOS" = 1 ] && echo ' (con avisos)')"
exit 0
