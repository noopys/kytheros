#!/bin/bash
pkill -f "vite.*5701" ; sleep 0.5; cd /workspace/kyt-n01; (nohup npx vite --config harness/vite.harness.mjs --port 5701 --host 127.0.0.1 --force > /tmp/vite-n01.log 2>&1 &); sleep 4
