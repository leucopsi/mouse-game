#!/bin/bash
# run.sh <builder.py> [args]: headless Blender with quiet output
R=$(cd "$(dirname "$0")/../.." && (pwd -W 2>/dev/null || pwd)); S=$1; shift
"/c/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup --python-exit-code 1 -P "$R/pipeline/blender/$S" -- "$@" 2>&1 | grep -E "RESULT|Error|Traceback|File |unweighted|failed|line "
