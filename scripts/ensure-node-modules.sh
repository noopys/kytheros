#!/usr/bin/env bash
# Keep the box checkout's node_modules in sync with package-lock.json.
# Autodeploy and deploy.sh symlink that folder into a clean worktree, so a new
# dependency on main will fail Vite until this install runs.
set -euo pipefail
cd "$(dirname "$0")/.."
if npm ls --include=dev --depth=0 >/dev/null 2>&1; then
  exit 0
fi
echo "node_modules out of date; running npm ci" >&2
npm ci
