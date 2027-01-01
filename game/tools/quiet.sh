#!/bin/bash
# quiet.sh <seconds>: waits until no helper page is running, then keeps all page slots for that long, so that timing in a real browser is honest.
S=${SCRATCH:-${TMPDIR:-/tmp}/seven-seeds}; mkdir -p $S/slots; mine=(); free() { for z in "${mine[@]}"; do rm -f $S/slots/$z/pid; rmdir $S/slots/$z 2>/dev/null; done; }; trap free EXIT
for z in 0 1 2 3; do until mkdir $S/slots/$z 2>/dev/null; do p=$(cat $S/slots/$z/pid 2>/dev/null); [ -n "$p" ] && ! kill -0 $p 2>/dev/null && { rm -f $S/slots/$z/pid; rmdir $S/slots/$z 2>/dev/null; }; sleep 1; done; echo $$ > $S/slots/$z/pid; mine+=($z); done; echo "quiet for $1 s"; sleep $1
