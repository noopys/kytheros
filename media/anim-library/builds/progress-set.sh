#!/bin/bash
# usage: progress-set.sh <D> <index> <building|built|live>   (also refreshes heartbeat)
f=/workspace/kytheros-anim-library/builds/$1.progress.json
exec 9>"$f.lock"; flock 9
node -e 'const fs=require("fs");const [f,i,s]=process.argv.slice(1);const j=JSON.parse(fs.readFileSync(f));j.q[i]=s;j.updated=new Date().toISOString();fs.writeFileSync(f,JSON.stringify(j));' "$f" "$2" "$3"
