#!/usr/bin/env bash
# guard.sh: watches the machine with plain code and EXITS on the first real alarm, printing it.
# Start it as a background command; its exit is the one notification that wakes the orchestrator.
# Never poll with a model. After an alarm is handled, start it again.
OPS="${AGENT_OPS:-$HOME/.agent-ops}"; mkdir -p "$OPS"; touch "$OPS/heavy-run.log"
LOW="${GUARD_LOW_GB:-0.3}"      # alarm when free memory stays under this for two readings
DISK="${GUARD_DISK_GB:-10}"     # alarm when free disk drops under this
free_gb() { # same as in heavy-run.sh
  case "$(uname -s)" in
    Linux) awk '/MemAvailable/ {printf "%.2f", $2/1048576}' /proc/meminfo ;;
    Darwin) vm_stat | awk '/page size of/ {ps=$8} /Pages (free|inactive|speculative)/ {gsub("\\.","",$NF); s+=$NF}
                            END {printf "%.2f", s*ps/1073741824}' ;;
    *) powershell -NoProfile -Command "[math]::Round((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1MB,2)" \
         2>/dev/null | tr ',' '.' | tr -d '\r' ;;
  esac
}
seen=$(wc -l < "$OPS/heavy-run.log"); strikes=0

while true; do
  f=$(free_gb)
  if awk -v f="${f:-9}" -v l="$LOW" 'BEGIN{exit !(f<l)}'; then strikes=$((strikes+1)); else strikes=0; fi
  [ "$strikes" -ge 2 ] && { echo "$(date -u +%T) MEMORY LOW: ${f} GB free twice in a row"; exit 0; }

  # A heavy job that failed while memory was low: the machine, not the code. Code failures belong to the
  # session that ran the job and never wake the orchestrator.
  total=$(wc -l < "$OPS/heavy-run.log")
  if [ "$total" -gt "$seen" ]; then
    hit=$(tail -n $((total-seen)) "$OPS/heavy-run.log" | awk -F'\t' -v l="$LOW" \
      '$2=="end" && $5!="exit 0" { split($7,m," "); if (m[2]+0 < l*2) print "JOB FAILED UNDER LOAD: " $3 " " $5 }')
    seen=$total
    [ -n "$hit" ] && { echo "$(date -u +%T) $hit"; exit 0; }
  fi

  d=$(df -Pk . | awk 'NR==2 {printf "%d", $4/1048576}')
  [ -n "$d" ] && [ "$d" -lt "$DISK" ] && { echo "$(date -u +%T) DISK LOW: ${d} GB free"; exit 0; }
  sleep 60
done
