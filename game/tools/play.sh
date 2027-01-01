#!/bin/bash
# play.sh <workspace> <cols> "<query>|<script.js>|<prefix>" ... : plays the game in headless Chrome, one page per entry, and tiles the frames.
# Scripts and results live in $S/ws/<workspace>/; at most SLOTS pages run on this PC at once, whoever starts them. EXCL=1 waits for all slots (timing).
S=${SCRATCH:-${TMPDIR:-/tmp}/seven-seeds}; SLOTS=4; ROOT=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd); cd "$ROOT" || exit 1
W=$S/ws/$1; C=$2; shift 2; mkdir -p $W/run $S/slots; rm -f $W/run/*.png $W/run/*.txt $W/run/sheet.jpg
E=$(npx tsc --noEmit | head -6); [ -n "$E" ] && { echo "TYPE ERRORS (other people edit too; fix only your own files)"; echo "$E"; }
# the main checkout uses the server on 5199; a worktree gets its own for the length of this call
export PORT=5199; if [ ! -d "$ROOT/../.git" ]; then
  V=$(node -p "require('path').join(require('path').dirname(require.resolve('vite/package.json')),'bin/vite.js')"); try=0; while [ $try -lt 8 ]; do PORT=$((5300 + RANDOM % 600)); curl -s -o /dev/null http://127.0.0.1:$PORT/ && continue; node "$V" --host 127.0.0.1 > $W/run/server.log 2>&1 & SV=$!; for k in $(seq 1 40); do grep -q "ready in" $W/run/server.log && curl -s -o /dev/null http://127.0.0.1:$PORT/ && break 2; kill -0 $SV 2>/dev/null || break; sleep .5; done; kill $SV 2>/dev/null; if grep -q "Found another Vite" $W/run/server.log; then [ -z "$told" ] && echo "another run in this worktree is active, waiting for it" >&2; told=1; sleep 4; else try=$((try+1)); fi; done; trap 'kill $SV 2>/dev/null' EXIT
  # never test somebody else's files: the server that answers must be the one started here
  grep -q "ready in" $W/run/server.log && kill -0 $SV 2>/dev/null || { echo "NO SERVER OF ITS OWN, nothing tested"; exit 1; }; fi
take() { while :; do for n in ${1:-$(seq 0 $((SLOTS-1)))}; do if mkdir $S/slots/$n 2>/dev/null; then echo $BASHPID > $S/slots/$n/pid; slot=$n; return; fi; pp=$(cat $S/slots/$n/pid 2>/dev/null); if [ -n "$pp" ] && ! kill -0 $pp 2>/dev/null; then d=$S/slots/.dead.$n.$BASHPID; mv -T $S/slots/$n $d 2>/dev/null && { if [ "$(cat $d/pid 2>/dev/null)" = "$pp" ]; then rm -rf $d; else mv -T $d $S/slots/$n 2>/dev/null; fi; }; elif [ -z "$pp" ] && [ -n "$(find $S/slots/$n -maxdepth 0 -mmin +1 2>/dev/null)" ]; then rmdir $S/slots/$n 2>/dev/null; fi; done; sleep 1; done; }   # a dead owner's slot is moved away in one step, so that two helpers cannot both clear it
drop() { rm -f $S/slots/$1/pid; rmdir $S/slots/$1 2>/dev/null; }
ram() { while :; do f=$(powershell -NoProfile -Command "[int]((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1024)" | tr -d '\r'); [ "${f:-9999}" -gt 3000 ] && return; echo "waiting: only ${f} MB RAM free" >&2; sleep 5; done; }
lane() { ram; IFS='|' read -r q s p <<< "$1"; if [ -n "$EXCL" ]; then for z in $(seq 0 $((SLOTS-1))); do take $z; done; else take; fi; LANE=s$slot timeout ${T:-150} node tools/shot.mjs "$q" $W/run/$p $W/$s ${WIDTH:-1280} ${HEIGHT:-720} > $W/run/l$2.txt 2>&1; [ $? = 124 ] && echo "TIMEOUT after ${T:-150}s" >> $W/run/l$2.txt; if [ -n "$EXCL" ]; then for z in $(seq 0 $((SLOTS-1))); do drop $z; done; else drop $slot; fi; }
i=0; for l in "$@"; do if [ -n "$EXCL" ]; then lane "$l" $i; else lane "$l" $i & J="$J $!"; fi; i=$((i+1)); done; [ -n "$J" ] && wait $J
for k in $(seq 0 $((i-1))); do echo "== lane $k"; grep -v "log: \[t\]" $W/run/l$k.txt; done
cd $W/run; ls *.png >/dev/null 2>&1 && /c/Python314/python.exe $S/grid.py sheet.jpg $C $(ls *.png) && echo "frames: $(cygpath -w $W/run/sheet.jpg)"
