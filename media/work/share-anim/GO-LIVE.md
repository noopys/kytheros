# Share animation: go-live (only after Logan approves)

Production repos are UNCHANGED. The change lives in /workspace/share-anim (patch/, src/), staged builds in build/.

1. `bash /workspace/share-anim/apply-to-repos.sh`   (patches src/main.js, adds src/share-fx.{js,css})
2. Per game (made-of, then kytheros):
   ```
   cd /workspace/<game> && npm run build && node scripts/gen-deploy-code.mjs
   ```
   then the normal 3 phases from scripts/deploy-notes.md:
   - user-Cloudflare.execute code `$file:/workspace/<game>/.deploy/1-session.js`, truncate:false, write_to_file:true → save {jwt,buckets} to .deploy/session.json
   - `node scripts/upload-assets.mjs .deploy/session.json`
   - user-Cloudflare.execute code `$file:/workspace/<game>/.deploy/3-put.js`
   - `rm .deploy/session.json .deploy/3-put.js`
3. Verify: live index JS contains `sfx-`; tap Share on phone.
   Automated: `OUT=/tmp/live GAME=madeof BASE=https://made-of.madeofgame.workers.dev node /workspace/share-anim/test.mjs`
   (writes real score/share rows to production; prefer manual phone check, or clean rows per deploy-notes).

SHIPPED 8:48 AM PT Nov 13 (made-of eb856786 v17, kytheros b5b02149 v16). Rollback (versions live before ship): POST /accounts/882875428d3f2df9664429c66f548e3d/workers/scripts/<name>/deployments
`{ strategy: 'percentage', versions: [{ version_id, percentage: 100 }] }`
- made-of: ac018126-054e-4377-a714-ac62d8cc67c1 (v16)
- kytheros: 3ebb43f7-5080-4a0a-95a6-5c9a68fd6c93 (v15)  — re-check before go-live; the daily current-events routine redeploys Kytheros each morning.
Or simply restore source: cp /workspace/share-anim/backup/<game>/main.js src/main.js, rm src/share-fx.*, rebuild + redeploy.

Preview workers (own D1s, safe to delete after): made-of-preview (D1 cba17aa8-4fde-4539-9ef6-5c07dd40d6e4), kytheros-preview (D1 fb39ca86-175d-474b-9017-e2092a03ac7b).
