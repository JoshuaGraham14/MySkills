#!/bin/bash
# film.sh <slide>[.<step>] <name> [presses] [length-ms] [every-ms] [-- shoot.ts options]
# Film a transition into one contact sheet: load the slide, press ArrowRight <presses> times
# (default 1; 0 films the slide arriving), take a frame every <every-ms> (default 250) for
# <length-ms> (default 3000), and lay the frames out COLS across (default 6) with sheet.py in
# $OUT/<name>-sheet.jpg (OUT defaults to /tmp/deck-shots). Anything after -- goes to shoot.ts.
#   tools/film.sh statement st 1 2500 200 -- --win 1512x982
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
[ $# -ge 2 ] || { sed -n 2,7p "$0" | sed 's/^# \{0,1\}//'; exit 2; }
target=$1 name=$2 presses=${3:-1} len=${4:-3000} every=${5:-250}
while [ $# -gt 0 ] && [ "$1" != "--" ]; do shift; done
[ "${1:-}" = "--" ] && shift
OUT=${OUT:-/tmp/deck-shots} COLS=${COLS:-6}

mkdir -p "$OUT"
rm -f "$OUT/$name"-f[0-9][0-9][0-9].jpg
args=(--name "$name" --out "$OUT" --film "$len,$every" --allow-errors)
# filming an arrival starts straight after the page loads, not after shoot.ts's usual wait
if [ "$presses" -gt 0 ]; then args+=(--press "$presses"); else args+=(--wait 0); fi
bun "$here/shoot.ts" "$target" "${args[@]}" "$@"

frames=("$OUT/$name"-f[0-9][0-9][0-9].jpg)
[ -e "${frames[0]}" ] || { echo "no frames were taken"; exit 1; }
python3 "$here/sheet.py" "$OUT/$name-sheet.jpg" "${frames[@]}" --cols "$COLS"
