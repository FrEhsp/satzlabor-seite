#!/usr/bin/env bash
# Teilt eine gepackte Modelldatei über 95 MB in 2 gleich große Stücke NAME.onnx.teil1.gz / .teil2.gz (GitHub: höchstens 100 MB je Datei).
# Danach in index.html und u993-entpacken.js unter U946_TEILE die beiden Stückgrößen eintragen. Aufruf: werkzeug/stuecke.sh rs-modell/mlm-int8.onnx.gz
set -eu; g="$1"; b="${g%.gz}"; n=$(stat -c %s "$g"); h=$(( (n+1)/2 ))
head -c $h "$g" > "$b.teil1.gz"; tail -c +$((h+1)) "$g" > "$b.teil2.gz"
[ "$(cat "$b.teil1.gz" "$b.teil2.gz" | md5sum)" = "$(md5sum < "$g")" ] || { echo "Stücke passen nicht"; exit 1; }
echo "$(basename "$g"): [$(stat -c %s "$b.teil1.gz"),$(stat -c %s "$b.teil2.gz")]"; rm "$g"
