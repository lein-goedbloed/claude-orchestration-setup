#!/usr/bin/env bash
# heavy-run.sh: every heavy job (typecheck, tests, builds, land check) goes through this queue.
# Usage: bash scripts/heavy-run.sh <name> <command...>
# A job waits for a free slot AND enough free memory, holds the slot while it runs, then logs the result.
# Slots: the number in .agent-ops/slots (default 1). Minimum free memory: MIN_FREE_GB (default 0.7).
OPS="${AGENT_OPS:-$HOME/.agent-ops}"; mkdir -p "$OPS"
NAME="$1"; shift
MIN="${MIN_FREE_GB:-0.7}"
LOG="$OPS/heavy-run.log"

free_gb() { # free memory in GB, per OS
  case "$(uname -s)" in
    Linux) awk '/MemAvailable/ {printf "%.2f", $2/1048576}' /proc/meminfo ;;
    Darwin) vm_stat | awk '/page size of/ {ps=$8} /Pages (free|inactive|speculative)/ {gsub("\\.","",$NF); s+=$NF}
                            END {printf "%.2f", s*ps/1073741824}' ;;
    *) powershell -NoProfile -Command "[math]::Round((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1MB,2)" \
         2>/dev/null | tr ',' '.' | tr -d '\r' ;;
  esac
}
slots() { n=$(tr -dc '0-9' 2>/dev/null < "$OPS/slots"); echo "${n:-1}"; }
mtime() { stat -c %Y "$1" 2>/dev/null || stat -f %m "$1"; }

SLOT=""
while [ -z "$SLOT" ]; do
  n=$(slots)
  for i in $(seq 1 8); do # a lock older than 2 hours belongs to a crashed job
    d="$OPS/lock-$i"; [ -d "$d" ] && [ $(( $(date +%s) - $(mtime "$d") )) -gt 7200 ] && rm -rf "$d"
  done
  f=$(free_gb)
  if awk -v f="${f:-0}" -v m="$MIN" 'BEGIN{exit !(f>=m)}'; then
    for i in $(seq 1 "$n"); do
      if mkdir "$OPS/lock-$i" 2>/dev/null; then SLOT="$i"; break; fi
    done
  fi
  [ -z "$SLOT" ] && sleep 30
done

START=$(date +%s)
printf '%s\tstart\t%s\tslot %s of %s\tfree %s GB\n' "$(date -u +%FT%TZ)" "$NAME" "$SLOT" "$(slots)" "$f" >> "$LOG"
"$@"; rc=$?
rm -rf "$OPS/lock-$SLOT"
printf '%s\tend\t%s\tslot %s\texit %s\t%s s\tfree %s GB\n' "$(date -u +%FT%TZ)" "$NAME" "$SLOT" "$rc" \
  "$(( $(date +%s) - START ))" "$(free_gb)" >> "$LOG"
exit $rc
