# v2 (live 622eab74, 2026-11-27 10:59 AM MT) — redo after Logan: "swoosh looks bad and ai"
- Swoosh is now our own smooth vector check-mark path (5 cubic segments: rounded tail left, tight bottom curve, long tapering blade to a sharp point),
  ExtrudeGeometry with a small bevel, flat solid ink (MeshBasic), revealed crisply left -> right by a clip plane tied to the count. Not traced from the official logo.
- Trainer's red swoosh uses the same path (flattened to fit the side panel). No wordmarks.
- Removed: pencil outline + construction arcs, speckled ink, gleam slash, lamp model (light now from an off-screen spot), pencil cup, "1971" text, board pushpins/tray pencil, wood noise.
- Checks: full turn 3.67 s, $0 -> $22 + check, 0 errors; over 60 -> X; tiny 1 -> check; 0 (blank sheet), 1e15 (bundles), lite 12; count check 34/34; tests/anim.mjs FMT=usd all ok except the load-flaky anim length on the over run.
- v1 files moved to v1/.

# 2026-11-28 (Kytheros Day 19) Q1: what Nike paid for its swoosh logo in 1971 (unit "$", shown as "$<n>" via FORMAT, UNIT '')
Idea: "Paying for the swoosh". A 1971 design student's drafting table at night under a green desk lamp. Tissue paper on the tilted board carries the
pencil outline of the Nike swoosh (plus a pencilled "1971"); a felt-tip marker inks the swoosh in, left to right, as the price climbs (ink = count progress).
A white leather Nike trainer with a red swoosh (toe left, so the logo reads the familiar way) sits on the desk with a pencil cup. Every tick a green
dollar bill swooshes in from the left along a check-mark arc (dip, then long rise) and lands on the cash pile by the lamp. On the guess the swoosh is
complete, a white gleam runs along it, the marker lifts, sparkles. Count UP from 0 to the guess. The real answer is never used.
Pile: one bill per dollar up to $60 (pile height = guess); above $60 strapped bundles, count 6 + 5*log10(guess/60), capped 40 (28 lite). Flights capped 18 (12 lite).
Guess 0: swoosh stays a pencil sketch, no bills.
Registry line (src/anim/index.js): { id: 'nikeswoosh', date: '2026-11-28', index: 0, text: /Nike pay for its swoosh/i, from: 0, load: () => import('./n28-nikeswoosh.js') }  (no max)
Scene file: src/anim/n28-nikeswoosh.js (imports three, three/examples/jsm, ./voxel.js only). D = 3.4 s, count 0.3-2.5 s, fade out 3.08-3.4.
Tests (own worktree /tmp/kyth-n28-nike, vite :5491, real UI 390x844@3x, /api mocked, FAKE answer 48, guess 22):
- Full turn (turn-nikeswoosh.mp4): empty card -> type 22 -> Stack It -> $0..$22 monotonic, lands exactly on $22, green check, anim 3.67 s incl. badge hold, result card + next question OK, 0 page/console errors.
- Over-guess 60 -> red X (edge-over60.png); tiny 1 -> lands $1 + check (edge-tiny1.png); 0 and 999,999,999,999,999 (edge-0-and-1e15.png); lite 12 (lite12.png).
- Count check (update(t) only) for 0,1,2,3,7,22,34,36,59,60,61,100,999,12345,1e6,1e9,999999999999999 x lite/full: last count = guess, monotonic, build 140-650 ms under load avg ~65.
Rough spots: swiftshader only; lamp shade reads as a ribbed cone; harness header shows "Daily #18 Nov 27" (harness artifact).
