#!/usr/bin/env bash
# Idempotent start/stop/status for the Kytheros gloat builder (scripts/gloat-builder.mjs). Safe to call from any routine.
# The builder runs with a CLEAN environment (env -i: no GitHub/fal/Tailscale tokens), restarts itself if it crashes
# (supervisor loop, 10 s back-off), and reads its one admin key from .deploy/secrets.json.
#   scripts/gloat-builder-start.sh [start|stop|status|restart]
LOGDIR=/workspace/kytheros-logs; PIDF=$LOGDIR/gloat-builder.pid; LOG=$LOGDIR/gloat-builder.log; mkdir -p "$LOGDIR"
REPO=/workspace/kytheros
running() { [ -f "$PIDF" ] && kill -0 "$(cat "$PIDF")" 2>/dev/null && grep -q gloat-builder "/proc/$(cat "$PIDF")/cmdline" 2>/dev/null; }
case "${1:-start}" in
  stop)   if running; then kill -- -"$(cat "$PIDF")" 2>/dev/null || kill "$(cat "$PIDF")"; rm -f "$PIDF"; echo "stopped"; else echo "not running"; fi ;;
  status) if running; then echo "running pid $(cat "$PIDF")"; else echo "not running"; fi; cat /home/box/claude-inbox/kytheros-gloat-builder-status.json 2>/dev/null; echo ;;
  restart) "$0" stop; sleep 1; exec "$0" start ;;
  start)
    if running; then echo "already running pid $(cat "$PIDF")"; exit 0; fi
    setsid nohup env -i HOME=/home/box PATH=/usr/local/bin:/usr/bin:/bin LANG=C.UTF-8 BASE="${BASE:-https://kytheros.app}" POLL="${POLL:-20}" \
      bash -c 'while true; do node '"$REPO"'/scripts/gloat-builder.mjs; echo "$(date "+%F %T %Z") builder exited ($?); restarting in 10 s"; sleep 10; done # gloat-builder' \
      >> "$LOG" 2>&1 < /dev/null &
    echo $! > "$PIDF"; sleep 1
    running && echo "started pid $(cat "$PIDF"), log $LOG" || { echo "failed to start; see $LOG"; exit 1; } ;;
esac
