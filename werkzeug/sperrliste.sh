#!/usr/bin/env bash
# Vor jedem Commit/Push: nur erlaubte Dateien, keine Datei über 95 MB, keine gesperrten Namen.
set -u; cd "$(git rev-parse --show-toplevel)" || exit 1; fehler=0
erlaubt='^(index\.html|sw\.js|u993-entpacken\.js|vorschau\.png|LIZENZ\.md|README\.md|\.nojekyll|\.gitignore|nachschlag-db\.js|rechtschreibung\.js|spacy-modell\.(bin|js)|lizenzen/[^/]+\.(txt|json)|ort/[^/]+\.(js|mjs|wasm|txt)|kmk/[^/]+|trf/[^/]+|rs-modell/[^/]+|module/saetze-verbinden/[^/]+\.html|werkzeug/(sperrliste|stuecke)\.sh)$'
gesperrt='blind|koko|cornelsen|deutschbuch|litkey|merlin|thuer|thür|tirol|leipzig|pruefergebnis|messung|training|memory|claude\.md|\.zip$|\.env|\.onnx$'
while IFS= read -r f; do
  [[ "$f" =~ $erlaubt ]] || { echo "NICHT ERLAUBT: $f"; fehler=1; }
  echo "$f" | grep -qiE "$gesperrt" && { echo "GESPERRTER NAME: $f"; fehler=1; }
  [ -f "$f" ] && [ "$(stat -c %s "$f")" -gt 99614720 ] && { echo "ZU GROSS (>95 MB): $f"; fehler=1; }
done < <(git ls-files --cached --others --exclude-standard)
[ $fehler = 0 ] && echo "Sperrliste: alles in Ordnung" || { echo "Sperrliste: ABBRUCH"; exit 1; }
