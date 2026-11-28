#!/usr/bin/env bash
# Idempotent: start the Kytheros auto-deployer if it is not already running. Safe to call from any routine (e.g. the 30-minute drop sync).
# Stop: scripts/autodeploy-start.sh stop      Status: scripts/autodeploy-start.sh status
LOGDIR=/workspace/kytheros-logs; PIDF=$LOGDIR/autodeploy.pid; mkdir -p "$LOGDIR"
running() { [ -f "$PIDF" ] && kill -0 "$(cat "$PIDF")" 2>/dev/null && grep -q autodeploy-watch "/proc/$(cat "$PIDF")/cmdline" 2>/dev/null; }
case "${1:-start}" in
  stop)   if running; then kill -- -"$(cat "$PIDF")" 2>/dev/null || kill "$(cat "$PIDF")"; rm -f "$PIDF"; echo "stopped"; else echo "not running"; fi ;;
  status) if running; then echo "running pid $(cat "$PIDF")"; else echo "not running"; fi; cat /home/box/claude-inbox/kytheros-autodeploy-status.json 2>/dev/null ;;
  start)
    if running; then echo "already running pid $(cat "$PIDF")"; exit 0; fi
    [ -n "${GITHUB_TOKEN_KYTHEROS:-${GITHUB_TOKEN_PAXLE:-}}" ] || echo "WARN: no GITHUB_TOKEN_KYTHEROS/GITHUB_TOKEN_PAXLE set in this shell; fetches of the private repo will fail"
    setsid nohup /workspace/kytheros/scripts/autodeploy-watch.sh >> "$LOGDIR/autodeploy.log" 2>&1 < /dev/null &
    echo $! > "$PIDF"; sleep 1
    running && echo "started pid $(cat "$PIDF"), log $LOGDIR/autodeploy.log" || { echo "failed to start; see $LOGDIR/autodeploy.log"; exit 1; } ;;
esac
