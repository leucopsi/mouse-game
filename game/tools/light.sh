#!/bin/bash
# light.sh <workspace> : works out the bounced light of all rooms again and writes it to disk. ROOMS=3,4 does only those. Run it after every change to a room, then commit public/assets/light and src/levels/files.json.
S=${SCRATCH:-${TMPDIR:-/tmp}/seven-seeds}; cd "$(dirname "$0")/.." || exit 1; mkdir -p $S/ws/$1; cp tools/light.js $S/ws/$1/light.js; T=${T:-400} ./tools/play.sh $1 1 "?test&nolight&q=2&ch=0&b=0|light.js|light"
