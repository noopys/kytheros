#!/usr/bin/env bash
# Custom gloats are no longer auto-built. `start` does NOT launch a 20 s poller (that path is retired).
# It stops any leftover daemon and runs one fallback webhook sweep (same as the 30-minute routine).
#   scripts/gloat-builder-start.sh [start|stop|status|sweep]
# Sweep: node scripts/gloat-sweep.mjs
LOGDIR=/workspace/kytheros-logs; PIDF=$LOGDIR/gloat-builder.pid; LOG=$LOGDIR/gloat-builder.log; mkdir -p "$LOGDIR"
REPO=/workspace/kytheros
running() { [ -f "$PIDF" ] && kill -0 "$(cat "$PIDF")" 2>/dev/null && grep -q gloat-builder "/proc/$(cat "$PIDF")/cmdline" 2>/dev/null; }
sweep() { /usr/local/bin/node "$REPO/scripts/gloat-sweep.mjs"; }
case "${1:-start}" in
  stop)   if running; then kill -- -"$(cat "$PIDF")" 2>/dev/null || kill "$(cat "$PIDF")"; rm -f "$PIDF"; echo "stopped"; else echo "not running"; fi ;;
  status) if running; then echo "WARNING leftover poller pid $(cat "$PIDF")"; else echo "no poller (expected)"; fi; cat /home/box/claude-inbox/kytheros-gloat-builder-status.json 2>/dev/null; echo ;;
  restart|start|sweep)
    if running; then kill -- -"$(cat "$PIDF")" 2>/dev/null || kill "$(cat "$PIDF")"; rm -f "$PIDF"; echo "stopped leftover poller"; fi
    sweep ;;
  *) echo "usage: $0 start|stop|status|sweep"; exit 2 ;;
esac
