#!/usr/bin/env bash
# Pakib eksami lõppväljundi: valjund/moodul1..4.zip ja valjund/KarlkundlaEksam.zip
# Välja jäetakse: node_modules, dist, .env, andmebaasifailid, üleslaaditud pildid, .DS_Store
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

# moodul4: lisa Git'i link ja CI-failid; moodul3: lisa GitHub Pagesi töövoog
( cd "$ROOT" && zip -qr "$OUT/moodul4.zip" .github/workflows/backend-ci.yml )
( cd "$ROOT" && zip -qr "$OUT/moodul3.zip" .github/workflows/pages.yml )

if [ ! -f "$ROOT/moodul1/Nautilus-disain.fig" ]; then
  echo "! HOIATUS: moodul1/Nautilus-disain.fig puudub — käivita Figma plugin ja salvesta fail (vt moodul1/figma-plugin/README.md)"
fi
if grep -q "KASUTAJANIMI" "$ROOT/moodul4/git-link.txt"; then
  echo "! HOIATUS: moodul4/git-link.txt sisaldab veel KASUTAJANIMI — lisa päris GitHubi link"
fi

( cd "$OUT" && zip -q KarlkundlaEksam.zip moodul1.zip moodul2.zip moodul3.zip moodul4.zip )
( cd "$ROOT" && zip -q "$OUT/KarlkundlaEksam.zip" README.md KAITSMINE.md )
echo "✓ KarlkundlaEksam.zip ($(du -h "$OUT/KarlkundlaEksam.zip" | cut -f1)) -> $OUT"
