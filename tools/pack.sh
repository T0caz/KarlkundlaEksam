#!/usr/bin/env bash
# Packs the final hand-in: valjund/moodul1..4.zip and valjund/KarlkundlaEksam.zip
# Left out: node_modules, dist, .env, database files, uploaded images, .DS_Store
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$(pwd)"
OUT="$ROOT/valjund"
rm -rf "$OUT" && mkdir -p "$OUT"

EXCLUDES=(-x "*/node_modules/*" -x "*/dist/*" -x "*.DS_Store" -x "*/.env" -x "*.sqlite*" -x "*/uploads/*.webp" -x "*/uploads/*.avif" -x "*/.vite/*")

for m in moodul1 moodul2 moodul3 moodul4; do
  ( cd "$ROOT" && zip -qr "$OUT/$m.zip" "$m" "${EXCLUDES[@]}" )
  echo "✓ $m.zip ($(du -h "$OUT/$m.zip" | cut -f1))"
done

# module 4: CI workflow; module 3: GitHub Pages workflow
( cd "$ROOT" && zip -qr "$OUT/moodul4.zip" .github/workflows/backend-ci.yml )
( cd "$ROOT" && zip -qr "$OUT/moodul3.zip" .github/workflows/pages.yml )

if [ ! -f "$ROOT/moodul1/Nautilus-design.fig" ]; then
  echo "! WARNING: moodul1/Nautilus-design.fig is missing — run the Figma plugin and save the file (see moodul1/figma-plugin/README.md)"
fi
if grep -q "USERNAME" "$ROOT/moodul4/git-link.txt"; then
  echo "! WARNING: moodul4/git-link.txt still says USERNAME — add the real GitHub link"
fi

( cd "$OUT" && zip -q KarlkundlaEksam.zip moodul1.zip moodul2.zip moodul3.zip moodul4.zip )
( cd "$ROOT" && zip -q "$OUT/KarlkundlaEksam.zip" README.md REQUIREMENTS.md DEFENCE.md )
echo "✓ KarlkundlaEksam.zip ($(du -h "$OUT/KarlkundlaEksam.zip" | cut -f1)) -> $OUT"
