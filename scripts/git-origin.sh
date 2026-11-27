#!/usr/bin/env bash
# GitHub remote for Kytheros: origin = https://github.com/noopys/kytheros (private, default branch main). Mirrors /workspace/paxle.
# Auth: fine-grained token in env (GITHUB_TOKEN_KYTHEROS if set, else GITHUB_TOKEN_PAXLE) via GIT_ASKPASS; never printed, never in .git/config.
# Usage (sourced):  . scripts/git-origin.sh;  origin_pull  /  origin_push
ASKPASS=/home/box/.kytheros-askpass.sh
if [ ! -x "$ASKPASS" ]; then
  printf '#!/bin/sh\ncase "$1" in Username*) echo x-access-token ;; *) echo "${GITHUB_TOKEN_KYTHEROS:-$GITHUB_TOKEN_PAXLE}" ;; esac\n' > "$ASKPASS"; chmod 700 "$ASKPASS"
fi
export GIT_ASKPASS="$ASKPASS" GIT_TERMINAL_PROMPT=0
origin_ok() { [ -n "${GITHUB_TOKEN_KYTHEROS:-${GITHUB_TOKEN_PAXLE:-}}" ] && git remote get-url origin >/dev/null 2>&1; }
origin_pull() {   # merge contributors' main (exit 2 on conflict)
  origin_ok || { echo "WARN: no GitHub token or origin remote: skipping pull"; return 0; }
  git fetch -q origin main || { echo "WARN: git fetch origin failed"; return 0; }
  git merge-base --is-ancestor origin/main HEAD && { echo "origin/main already merged"; return 0; }
  git merge --no-edit -m "merge origin/main" origin/main || { echo "MERGE CONFLICT with origin/main: resolve, commit, rerun"; return 2; }
}
origin_push() {   # push main; warn, never fail
  origin_ok || { echo "WARN: no GitHub token or origin remote: main NOT pushed"; return 0; }
  git push -q origin main:main && echo "pushed main $(git rev-parse --short main) to GitHub" || echo "WARN: push of main to GitHub failed (diverged or no access)"
}
