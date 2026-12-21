#!/usr/bin/env bash
# Lance tous les tests d'Accords sur app.html. À faire avant chaque publication.
#   ./tests/run.sh            → tests fonctionnels
#   ./tests/run.sh --vis      → + comparaison visuelle avec les captures de référence (tests/vis/base)
#   ./tests/run.sh --vis-ref  → refait les captures de référence (après un changement d'apparence voulu)
# Prérequis (une fois) : npm i playwright && npx playwright install chromium ; pip install pillow
cd "$(dirname "$0")"
ok=0; ko=0
for t in t*.js; do
  out=$(timeout 180 node "$t" 2>&1)
  if grep -q "erreurs: \[\]" <<<"$out"; then ok=$((ok+1)); printf "✓ %s\n" "$t"; else ko=$((ko+1)); printf "✗ %s\n%s\n" "$t" "$(grep -v '^\s*$' <<<"$out" | tail -5)"; fi
done
if [[ "$1" == "--vis-ref" ]]; then rm -rf vis/base; node vis.js vis/base && echo "captures de référence refaites"; fi
if [[ "$1" == "--vis" ]]; then rm -rf vis/now; node vis.js vis/now >/dev/null && python3 visdiff.py vis/base vis/now || ko=$((ko+1)); fi
echo "—— $ok réussis, $ko en échec"; [[ $ko == 0 ]]
