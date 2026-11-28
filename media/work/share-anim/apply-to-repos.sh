#!/bin/bash
# Applies the share-button animation to the real repos (run only after Logan approves).
set -e
for g in made-of kytheros; do
  cd /workspace/$g
  grep -q shareFx src/main.js && { echo "$g already patched"; continue; }
  patch -p1 < /workspace/share-anim/patch/$g-main.js.patch
  cp /workspace/share-anim/src/share-fx.js /workspace/share-anim/src/share-fx.css src/
  echo "$g patched"
done
