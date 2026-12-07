#!/usr/bin/env bash
# Crea los archivos base de un proyecto nuevo (AGENTS.md, CONTINUE.md, CLAUDE.md) desde plantillas/.
# Uso: bash nuevo-proyecto.sh <carpeta-del-proyecto> "<Nombre del proyecto>"
# No sobrescribe nada que ya exista.
set -eu
RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DESTINO="${1:?Falta la carpeta del proyecto}"
NOMBRE="${2:?Falta el nombre del proyecto}"
mkdir -p "$DESTINO"
poner() { # plantilla archivo
  if [ -e "$DESTINO/$2" ]; then echo "  ya existe, no se toca: $2"; return; fi
  sed "s/<proyecto>/${NOMBRE//\//\\/}/g" "$RAIZ/plantillas/$1" > "$DESTINO/$2"
  echo "  creado: $2"
}
poner AGENTS.proyecto.md AGENTS.md
poner CONTINUE.proyecto.md CONTINUE.md
poner CLAUDE.proyecto.md CLAUDE.md
echo "Completa los <campos> y haz commit en una rama."
