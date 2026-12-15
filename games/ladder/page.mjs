import distributionChart from './score-distribution.mjs';
import {SCORE_WORDS} from './score-words.mjs';
import archive from './archive-ui.mjs';
import motionA from './motion-a.mjs';
import motionB from './motion-b.mjs';
import motionC from './motion-c.mjs';

const art = {...motionA,...motionB,...motionC};
const phaseCSS=Array.from({length:12},(_,i)=>'#daily-scene[data-phase="'+i+'"] .phase-'+i+'{display:inline}').join('\n');
const motionCSS = Object.values(art).map(scene=>scene.css).join('\n');
const embeddedArt = JSON.stringify(Object.fromEntries(Object.entries(art).map(([id,{svg,label,phaseLabels,backdrop}])=>{
  const found=[...new Set(Array.from(svg.matchAll(/\bphase-(\d+)\b/g),m=>Number(m[1])))].sort((a,b)=>a-b);
  return [id,{svg,label,phaseLabels,backdrop,phases:found}];
}))).replace(/</g,'\\u003c');

export default String.raw`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Ladder | The daily order game</title>
<meta name="description" content="One category, one ordered ladder. Name an answer, then follow the day’s direction as far as you can.">
<meta property="og:title" content="Ladder"><meta property="og:description" content="One ordered ladder a day. How far can you go?">
<meta name="theme-color" content="#f5e8cb">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='15' fill='%23f5e8cb'/%3E%3Cpath d='m10 27 22-12 22 12-22 12z' fill='%23b6c38a' stroke='%23452e25' stroke-width='3.4' stroke-linejoin='round'/%3E%3Cpath d='m10 35 22 12 22-12M10 43l22 12 22-12' fill='none' stroke='%23a6533f' stroke-width='3.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E">
<style>
:root{color-scheme:light;
  --ink:#3f2a21;--muted:#7a6151;--faint:#a48d77;
  --paper:#fdf6e5;--paper-hi:#fffbf1;--paper-edge:#e3cfa7;--paper-deep:#cdb185;
  --line:#e6d4b0;--table:#f5e8cb;
  --rust:#a6533f;--rust-deep:#7a3a2b;--rust-soft:#f6e0d2;
  --moss:#5b765c;--moss-deep:#41573f;--moss-soft:#e4e9cf;
  --earth:#cb925a;--earth-deep:#8b5b3e;
  --round:ui-rounded,"SF Pro Rounded","Nunito","Varela Round","Arial Rounded MT Bold",system-ui,sans-serif;
  --body:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;
  --lift:0 1px 0 #fffaf0 inset,0 3px 0 var(--paper-deep),0 12px 22px -16px #5b3d2770}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
html{background:#efdfbf}
body{min-height:100svh;margin:0;min-width:280px;color:var(--ink);font:15px/1.45 var(--body);
  background:radial-gradient(120% 60% at 50% -10%,#fff6de 0,transparent 70%) no-repeat,linear-gradient(#f7ebcf,#efdfbf 60%);}
body:before{content:'';position:fixed;inset:0;pointer-events:none;z-index:-1;opacity:.5;
  background:url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' opacity='.11' filter='url(%23n)'/%3E%3C/svg%3E")}
button,input{font:inherit;color:inherit}
button{cursor:pointer;-webkit-tap-highlight-color:transparent}
a{color:var(--rust-deep);text-underline-offset:3px}
button:focus-visible,a:focus-visible,summary:focus-visible{outline:3px solid #c98d5c;outline-offset:3px}
[hidden]{display:none!important}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}
.wrap{width:min(100% - 28px,600px);margin:auto}

/* Header */
.top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 0 10px}
.brand{display:flex;align-items:center;gap:8px;color:var(--ink);text-decoration:none}
.brand svg{width:30px;height:30px;flex:none}
.wordmark{font:800 25px/1 var(--round);letter-spacing:-.025em}
.icon-btn{display:grid;place-items:center;width:40px;height:40px;padding:0;border-radius:50%;border:1.5px solid var(--paper-edge);background:var(--paper);color:var(--ink);font:800 18px/1 var(--round);box-shadow:0 2px 0 var(--paper-deep);transition:transform .12s,box-shadow .12s}
.icon-btn:active{transform:translateY(2px);box-shadow:0 0 0 var(--paper-deep)}
.icon-btn svg{width:18px;height:18px}

/* The stage */
.diorama{position:relative;margin:0;border-radius:22px;overflow:hidden;isolation:isolate;background:#efe0c0;
  box-shadow:0 0 0 1.5px #e6d2aa,0 5px 0 #d8c094,0 22px 34px -22px #5b3d27a0}
.diorama svg{display:block;width:100%;height:clamp(196px,57vw,318px)}
.diorama:after{content:'';position:absolute;inset:0;pointer-events:none;z-index:2;border-radius:inherit;
  background:radial-gradient(130% 90% at 50% 40%,transparent 62%,#8a6a4422),url("data:image/svg+xml,%3Csvg viewBox='0 0 160 160' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='t'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.7' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' opacity='.17' filter='url(%23t)'/%3E%3C/svg%3E");mix-blend-mode:multiply}

/* Today’s category */
.head{text-align:center;padding:20px 6px 4px}
.edition{display:block;font:700 12px/1.3 var(--round);color:var(--muted);letter-spacing:.02em;margin-bottom:6px}
.head h1{font:800 clamp(27px,7.6vw,38px)/1.06 var(--round);letter-spacing:-.03em;margin:0;text-wrap:balance;overflow-wrap:anywhere}
.head p{margin:8px auto 0;max-width:34em;color:var(--muted);font-size:14px;line-height:1.45;text-wrap:pretty}

/* Paper cards */
.card{position:relative;margin-top:16px;background:var(--paper);border:1.5px solid var(--paper-edge);border-radius:22px;padding:16px;box-shadow:var(--lift)}
.loading{text-align:center;color:var(--muted);padding:24px 16px}
.loading p{margin:0 0 6px}

.rule{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;margin:0 0 12px}
.chip{display:inline-flex;align-items:center;gap:6px;min-height:28px;padding:3px 12px;border-radius:99px;font:800 13px/1.2 var(--round);white-space:nowrap}
.chip.metric{background:var(--moss-soft);color:var(--moss-deep);box-shadow:inset 0 0 0 1.5px #c7d0a8}
.chip.dir{background:var(--rust-soft);color:var(--rust-deep);box-shadow:inset 0 0 0 1.5px #e8c3ad}

.guess-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px}
#guess{width:100%;min-width:0;min-height:52px;padding:10px 14px;border:2px solid var(--paper-edge);border-radius:16px;background:var(--paper-hi);font-size:17px;color:var(--ink);box-shadow:inset 0 2px 0 #6b4a3010;text-overflow:ellipsis;transition:border-color .15s,box-shadow .15s}
#guess::placeholder{color:#9a8370;opacity:1}
#guess:focus{outline:0;border-color:var(--rust);box-shadow:inset 0 2px 0 #6b4a3010,0 0 0 4px #a6533f26}
.primary{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:52px;padding:10px 20px;border:0;border-radius:16px;background:var(--rust);color:#fff7ea;font:800 17px/1 var(--round);letter-spacing:.005em;text-decoration:none;white-space:nowrap;
  box-shadow:0 1px 0 #ffffff38 inset,0 4px 0 var(--rust-deep),0 10px 18px -12px #7a3a2bb0;transition:transform .1s,box-shadow .1s,background .15s}
.primary:hover{background:#b05b46}
.primary:active{transform:translateY(3px);box-shadow:0 1px 0 #ffffff38 inset,0 1px 0 var(--rust-deep)}
.primary svg{width:18px;height:18px}
button[disabled]{opacity:.6;cursor:default}
.primary[disabled]:active{transform:none}
.minor{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:8px 16px;border-radius:14px;border:1.5px solid var(--paper-edge);background:var(--paper-hi);color:var(--ink);font:800 15px/1 var(--round);text-decoration:none;box-shadow:0 3px 0 var(--paper-deep);transition:transform .1s,box-shadow .1s}
.minor:active{transform:translateY(2px);box-shadow:0 1px 0 var(--paper-deep)}
.quiet{background:none;border:0;padding:8px 4px;min-height:40px;color:var(--muted);font:700 13px/1 var(--round);text-decoration:underline;text-decoration-color:#c9b08c;text-underline-offset:4px}
.quiet:hover{color:var(--ink)}

.hint{margin:12px 2px 0;color:var(--muted);font-size:14px;line-height:1.4;text-align:center;text-wrap:pretty}
.hint strong{color:var(--ink);font-weight:750}
.notice{margin:10px 0 0;padding:9px 12px;border-radius:12px;background:var(--rust-soft);color:var(--rust-deep);font-size:14px;font-weight:650;text-align:center}
.notice:empty{display:none}
#guess-form.miss .guess-row{animation:ld-nudge .34s}
@keyframes ld-nudge{0%,100%{transform:none}25%{transform:translateX(-5px)}55%{transform:translateX(4px)}80%{transform:translateX(-2px)}}

/* The ladder itself: two rails and a paper rung for every accepted answer. */
.climb{margin:16px 0 0}
.climb-head{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin:0 4px 9px;font:800 13px/1.2 var(--round);color:var(--muted)}
.climb-head strong{color:var(--ink);font-size:15px}
.ladder{position:relative;list-style:none;margin:0;padding:6px 16px 2px;counter-reset:none}
.ladder:before,.ladder:after{content:'';position:absolute;top:0;bottom:0;width:7px;border-radius:4px;background:linear-gradient(90deg,var(--earth),var(--earth-deep));box-shadow:1px 1px 0 #6e452f40}
.ladder:before{left:4px}.ladder:after{right:4px}
.rung{position:relative;z-index:1;display:grid;grid-template-columns:28px minmax(0,1fr) auto;align-items:center;gap:10px;min-height:44px;margin:0 0 8px;padding:7px 12px 7px 8px;border-radius:12px;background:var(--paper-hi);border:1.5px solid var(--paper-edge);box-shadow:0 3px 0 var(--paper-deep)}
.rung-n{display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:var(--moss);color:#f4f1dc;font:800 13px/1 var(--round);font-variant-numeric:tabular-nums}
.rung-name{font-weight:750;line-height:1.25;overflow-wrap:anywhere}
.rung-val{color:var(--muted);font-size:13px;font-variant-numeric:tabular-nums;text-align:right;white-space:nowrap}
.rung.ghost{background:transparent;border-style:dashed;border-color:var(--paper-deep);box-shadow:none;color:var(--faint);grid-template-columns:28px minmax(0,1fr)}
.rung.ghost .rung-n{background:transparent;border:1.5px dashed var(--paper-deep);color:var(--faint)}
.rung.broke{background:var(--rust-soft);border-color:#e3b9a3;box-shadow:0 3px 0 #d6a58c;transform:rotate(-1.2deg);color:var(--rust-deep)}
.rung.broke .rung-n{background:var(--rust);color:#fff4e6}
.rung.broke .rung-name{text-decoration:line-through;text-decoration-thickness:2px;text-decoration-color:#a6533f99}
.rung.broke .rung-val{color:var(--rust-deep)}
.rung.fresh{animation:ld-rung .5s cubic-bezier(.2,.9,.3,1.25) both}
.rung.fresh .rung-n{animation:ld-pop .5s .12s cubic-bezier(.2,.9,.3,1.4) both}
@keyframes ld-rung{from{opacity:0;transform:translateY(-14px) scale(.96)}}
@keyframes ld-pop{from{transform:scale(.3)}}
.climb-foot{display:flex;justify-content:center;margin-top:4px}

/* Results */
#result{text-align:center}
.result-kicker{display:block;font:800 13px/1.2 var(--round);color:var(--muted)}
#result-title{font:800 clamp(42px,12vw,60px)/1 var(--round);letter-spacing:-.035em;margin:6px 0 6px;color:var(--ink)}
#result-title:focus{outline:0}
#result-desc{margin:0 auto;max-width:30em;color:var(--muted);font-size:15px;text-wrap:pretty}
.share-row{margin:18px 0 0}
.share-row .primary{width:100%;max-width:340px}
#share-status{background:var(--moss-soft);color:var(--moss-deep)}
.comparison{margin:20px 0 0}
.score-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0}
.score-grid>div{min-width:0;padding:10px 6px 9px;border-radius:14px;background:var(--paper-hi);border:1.5px solid var(--line)}
.score-grid dt{font:800 11px/1.2 var(--round);color:var(--muted)}
.score-grid dd{margin:4px 0 0;font:800 clamp(20px,6vw,26px)/1.05 var(--round);font-variant-numeric:tabular-nums;overflow-wrap:anywhere;min-width:0}
#comparison-line{margin:10px 0 0;color:var(--muted);font-size:14px}
.result-section{margin-top:22px;text-align:left}
.result-heading{margin:0 4px 9px;font:800 15px/1.2 var(--round)}
.result-heading span{color:var(--muted);font-weight:700}
#empty-run{margin:0 4px;color:var(--muted)}
.fold{margin-top:14px;border-radius:16px;border:1.5px solid var(--line);background:#fbf1dc}
.fold summary{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:48px;padding:10px 14px;cursor:pointer;list-style:none;font:800 15px/1.2 var(--round)}
.fold summary::-webkit-details-marker{display:none}
.fold summary:after{content:'';width:9px;height:9px;flex:none;border:solid var(--muted);border-width:0 2.5px 2.5px 0;transform:rotate(45deg) translate(-2px,-2px);transition:transform .2s}
.fold[open] summary:after{transform:rotate(-135deg) translate(-2px,-2px)}
.fold summary span{color:var(--muted);font-weight:700;margin-left:auto}
.fold .ladder{margin:2px 10px 12px}
#archive-run-note{margin:16px 0 0;color:var(--muted);font-size:14px}
.more-games{margin:22px -4px 0;text-align:left}
.foot{margin:22px 0 30px;text-align:center;color:var(--muted);font:700 13px/1.4 var(--round)}

/* Friend’s challenge */
#friend{text-align:center}
#friend-title{font:800 clamp(36px,10vw,52px)/1 var(--round);letter-spacing:-.03em;margin:6px 0 6px}
#friend-desc{margin:0 0 16px;color:var(--muted)}
#friend .fold{text-align:left}

/* Dialogs */
.dialog{width:100%;max-width:min(calc(100% - 28px),430px);max-height:calc(100% - 40px);padding:20px;border:1.5px solid var(--paper-edge);border-radius:24px;background:var(--paper);color:var(--ink);box-shadow:0 5px 0 var(--paper-deep),0 30px 60px -20px #3a241880}
.dialog::backdrop{background:#3d2a1f8c;backdrop-filter:blur(2px)}
.dialog-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}
.dialog-head h2{margin:0;font:800 24px/1.1 var(--round);letter-spacing:-.02em}
.how{list-style:none;margin:0;padding:0;display:grid;gap:10px}
.how li{display:grid;grid-template-columns:30px minmax(0,1fr);gap:11px;align-items:start;font-size:15px;line-height:1.42}
.how li b{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:var(--moss);color:#f4f1dc;font:800 14px/1 var(--round)}
.how-foot{margin:16px 0 0;padding-top:12px;border-top:1.5px dashed var(--line);color:var(--muted);font-size:13px}

@media (min-width:640px){
  .top{padding:22px 0 14px}
  .card{padding:20px 22px}
  .head{padding-top:26px}
}
@media (max-width:350px){.wrap{width:calc(100% - 20px)}.card{padding:14px 12px}.primary{padding-inline:14px}.rung{gap:8px}}
@media (any-pointer:coarse){.quiet{min-height:44px}}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.001ms!important;animation-delay:0s!important;transition-duration:.001ms!important;scroll-behavior:auto!important}}

/* Scene machinery: shared by every diorama module. */
#bit{transform:translateY(var(--drop,0px));transition:transform .45s cubic-bezier(.15,.9,.33,1.15)}
#daily-scene .scene-phase{display:none}
${phaseCSS}
#daily-scene.scene-move .scene-phase{animation:ladder-appear .44s ease-out both}
#shot-camera{transform-box:view-box;transform-origin:50% 46%}
#shot-camera.scene-arrive{animation:ladder-arrive .64s cubic-bezier(.19,.74,.29,1) both}
@keyframes ladder-arrive{from{transform:translate(var(--arrival-x,8px),5px) scale(.89);opacity:.58}52%{transform:translate(0,-1px) scale(1.028);opacity:1}to{transform:translate(0,0) scale(1);opacity:1}}
#surface-camera{transform:translate(var(--pan-x,0px),var(--pan-y,0px));transition:transform .43s cubic-bezier(.22,.6,.23,1)}
#surface-camera.scene-bust{animation:ladder-bump .44s ease-out}
#surface-camera.scene-miss{animation:ladder-miss .35s ease-out}
@keyframes ladder-bump{0%,100%{translate:0 0}23%{translate:-5px 1px}45%{translate:4px -2px}66%{translate:-2px 0}}
@keyframes ladder-miss{0%,100%{opacity:1}45%{opacity:.76}}
@keyframes ladder-appear{from{opacity:0}to{opacity:1}}
${motionCSS}

${archive.css}
${distributionChart.css}

/* On-screen keyboard: keep the stage and the answer field together in one short flow.
   Nothing is moved, cloned, or fixed over the keyboard. */
body.keys-up .top,body.keys-up .head,body.keys-up .foot,body.keys-up #game .climb{display:none}
body.keys-up main{padding-top:max(8px,env(safe-area-inset-top,0px))}
body.keys-up .diorama{scroll-margin-top:8px;border-radius:18px}
body.keys-up .diorama svg{height:clamp(44px,calc(var(--keyboard-room,350px) - var(--panel-room,176px)),170px)}
body.keys-up #game{margin-top:10px;padding:10px 12px 12px}
body.keys-up .rule{margin-bottom:8px}
.chip .compact-scope,body.keys-up .chip .full-metric{display:none}
body.keys-up .chip .compact-scope{display:inline}
body.keys-up .chip{min-height:24px;font-size:12px;padding:2px 10px}
body.keys-up .hint{margin-top:8px;font-size:13px;line-height:1.3}
body.keys-up #game:has(#feedback:not(:empty)) #hint{display:none}
body.keys-up #feedback{margin-top:8px;padding:0;background:none;font-size:13px;line-height:1.3}
body.keys-up.keys-tight main{padding-top:max(4px,env(safe-area-inset-top,0px))}
body.keys-up.keys-tight #game{margin-top:6px;padding:8px 10px}
body.keys-up.keys-tight .rule{margin-bottom:6px;gap:4px}
body.keys-up.keys-tight .chip{padding-inline:6px}
body.keys-up.keys-tight .hint,body.keys-up.keys-tight #feedback{margin-top:6px;font-size:12px}
body.keys-up.keys-tight #guess,body.keys-up.keys-tight .primary{min-height:46px}
</style></head>
<body><div class="wrap"><header class="top">
<a class="brand" href="/" aria-label="Ladder, today’s game"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="m3 12.5 13-7.5 13 7.5-13 7.5z" fill="#b6c38a" stroke="#452e25" stroke-width="1.7" stroke-linejoin="round"/><path d="m3 17.5 13 7.5 13-7.5M3 22.5l13 7.5 13-7.5" fill="none" stroke="#a6533f" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="wordmark">Ladder</span></a>
<button id="open-help" class="icon-btn" type="button" aria-label="How to play" title="How to play">?</button>
</header>
<main>
<figure class="diorama">
<svg id="daily-art" viewBox="0 0 720 260" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A miniature folded-paper landscape on a tabletop">
<defs>
<linearGradient id="table" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#f7ebcd"/><stop offset="1" stop-color="#dccaab"/></linearGradient>
<linearGradient id="sw" x2="0" y2="1"><stop stop-color="#cb925a"/><stop offset="1" stop-color="#765140"/></linearGradient>
<linearGradient id="rt" x2="0" y2="1"><stop stop-color="#a7744e"/><stop offset="1" stop-color="#523e35"/></linearGradient>
<linearGradient id="grass" x2="0" y2="1"><stop stop-color="#b6c38a"/><stop offset="1" stop-color="#879e73"/></linearGradient>
<filter id="soft"><feGaussianBlur stdDeviation="5"/></filter>
<clipPath id="front"><path d="M139 125L367 190V247L139 182Z"/></clipPath>
<clipPath id="right"><path d="M367 190L599 128V183L367 247Z"/></clipPath>
</defs>
<g id="default-landscape">
<path d="M0 0H720V260H0z" fill="url(#table)"/>
<ellipse cx="381" cy="226" rx="211" ry="15" fill="#6c5133" opacity=".26" filter="url(#soft)"/>
<path d="M139 125L367 190V247L139 182Z" fill="url(#sw)"/>
<path d="M367 190L599 128V183L367 247Z" fill="url(#rt)"/>
<g clip-path="url(#front)">
<path d="M125 132L372 199V206L125 140ZM125 148L372 216V228L125 159Z" fill="#e3b777" opacity=".78"/>
<path d="M124 142L372 210V217L124 150Z" fill="#926248"/>
<path d="M124 162L372 229V235L124 171Z" fill="#7d6250"/>
<path d="M124 174L372 241V248L124 181Z" fill="#b78a67"/>
<path d="M167 156l8 3m40 18 13 4m-58-14 5 1m81 38 15 4m43 10 10 1m-70-32 7 2m-50-1 5 2m91 20 8 3" stroke="#5e493d" opacity=".62" stroke-linecap="round" stroke-width="1.4"/>
</g><g clip-path="url(#right)">
<path d="M366 200l241-65v7l-241 65zM366 216l241-66v11l-241 67z" fill="#c99966" opacity=".74"/>
<path d="M366 211l241-68v8l-241 67z" fill="#744c3a"/>
<path d="M366 232l241-70v9l-241 66z" fill="#806252"/>
<path d="M407 229l20-5m28-11 5-1m32-7 13-3m25-21 8-1m23-8 5-2m-139 47 8-2m81-17 17-4" opacity=".77" fill="none" stroke="#5d4236" stroke-linecap="round" stroke-width="1.5"/>
</g>
<path d="M139 125L371 65L599 128L367 190Z" fill="url(#grass)" stroke="#657757" stroke-width="1.5"/>
<path d="M148 125l223-55 220 58-225 59z" fill="none" stroke="#dedeb5" stroke-opacity=".65" stroke-width="1.4"/>
<path d="M165 124c35-4 63-13 88-17 36-6 59-9 77-2 17 6 10 13 27 15 27 3 53 3 67 9 15 7 12 20 48 21l-105 28z" fill="#d5c390" opacity=".57"/>
<path d="M165 126c61-10 129-31 161-18 15 6 20 12 34 13 35 4 93 0 100 20m-160 8c37-7 49-9 65-8 18 2 28 12 44 13m-102 5c17-3 47-7 66 5m59-48c27 1 52 12 69 10m25-8c-28 8-44-10-77-15" stroke="#5f7256" stroke-opacity=".56" fill="none" stroke-width="1.6"/>
<g fill="#5b765c">
<path d="m239 118 12-22 11 22-11 4zm-22 5 8-15 8 15-8 3zm-12 7 7-12 6 12-6 2zm290-14 10-19 10 19-10 4zm23 7 10-18 10 18-10 3zm16 5 6-14 7 14-7 2z"/>
</g><g fill="#9eb070">
<path d="m251 96 11 22-11 4zM225 108l8 15-8 3zM505 97l10 19-10 4zM528 105l10 18-10 3z"/>
</g>
</g><g id="scene-backdrop"></g>
<g id="default-rig"><path d="M335 132l32-9 32 9-32 15z" fill="#45453e" stroke="#e3bc80" stroke-width="1.5"/>
<path d="m367 144-13 37 13 12 13-12z" fill="#6e5444" opacity=".64"/>
<path d="M367 145v91" stroke="#e8c692" stroke-width="1.5" stroke-dasharray="3 4" opacity=".8"/>
<g id="bit"><path d="M367 145v14" stroke="#323d4d" stroke-width="4" stroke-linecap="round"/><path d="m361 158 6 10 6-10z" fill="#f2d18a" stroke="#4e3a31" stroke-width="1.1"/></g>
<g transform="translate(0,-2)">
<ellipse cx="376" cy="126" rx="41" ry="9" fill="#5c533b" opacity=".3"/>
<path d="m334 124 38-12 29 9-36 15z" fill="#87543e" stroke="#5b3930" stroke-width="1.4"/>
<path d="m335 124 30 12v7l-30-11z" fill="#755344"/><path d="m365 136 36-15v8l-36 14z" fill="#ab714c"/>
<path d="m338 122 19-61 16 56m-7-74 16 69" fill="none" stroke="#6f402e" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
<path d="m357 61 9-18 8 6 16 62m-17 6-3-61m-24 43 12-8 12 8m-19-16 7-6 9 5m-26 35 16-12 16 7m-15-51 19 9m-5 14 10 17" fill="none" stroke="#c8784f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M367 50v77" stroke="#474746" stroke-width="1.6"/><path d="m359 52 9-7 10 3-8 6z" fill="#eaa376"/>
<path d="m382 111 5-10 12 3 7 11-5 7-12-2z" fill="#c7784f" stroke="#7b4c3b" stroke-width="1.4"/>
<path d="m390 104 8 3 4 6-9-1z" fill="#e8d9a0"/>
</g>
</g>
<g id="surface-camera"><g id="shot-camera"><g id="daily-scene" data-phase="0" aria-hidden="true"></g></g></g>
</svg></figure>
<header class="head"><span class="edition" id="edition">Today’s ladder</span><h1 id="title">One day. One ladder.</h1><p id="blurb"></p></header>
<section class="card loading" id="loading"><p id="load-status" role="status">Setting up today’s ladder…</p><button id="retry" class="minor" type="button" hidden>Try again</button><a class="minor" id="back-to-daily" href="/" hidden>Play today’s ladder</a></section>
<section class="card" id="game" hidden aria-label="Your turn">
<div class="rule"><span class="chip metric" id="round-num"></span><span class="chip dir" id="round-direction"></span></div>
<form id="guess-form" autocomplete="off">
<label class="sr" for="guess">Your answer</label>
<div class="guess-row"><input id="guess" name="guess" aria-describedby="round-num round-direction hint feedback" maxlength="120" autocapitalize="words" autocomplete="off" spellcheck="false" enterkeyhint="go" placeholder="Type an answer" required><button type="submit" class="primary" id="submit">Submit</button></div>
</form>
<p class="hint" id="hint"></p>
<p class="notice" id="feedback"></p>
<a id="reload-ladder" class="minor" href="/" hidden>Reload today’s ladder</a>
<div class="climb"><div class="climb-head"><strong id="climb-count">0 answers</strong><span id="climb-left"></span></div>
<ol id="trail" class="ladder" role="list" aria-label="Your accepted answers, newest first"></ol>
<div class="climb-foot"><button id="advance" class="quiet" type="button">Stop here and keep my score</button></div></div>
</section>
<section class="card" id="result" hidden aria-labelledby="result-title">
<span class="result-kicker" id="result-kicker">You climbed</span>
<h2 id="result-title" tabindex="-1" aria-describedby="result-desc"></h2>
<p id="result-desc" hidden></p>
<div class="share-row"><button id="share" class="primary" type="button">Share my ladder<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 12.5V3M6 6.5 10 3l4 3.5M4.5 10v5.5h11V10" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><p class="notice" id="share-status" role="status"></p></div>
<div class="comparison" id="result-comparison" hidden><dl class="score-grid" id="result-stats"></dl><p id="comparison-line" hidden></p><div id="score-distribution" hidden></div></div>
<section class="result-section" aria-labelledby="records-title"><h3 class="result-heading" id="records-title">Your ladder</h3><ol class="ladder" id="records" role="list" aria-label="Your answers, newest first"></ol><p id="empty-run" hidden>No accepted answers this time.</p></section>
<details class="fold" id="best-section" hidden><summary id="best-title">Today’s best ladder <span id="best-count"></span></summary><ol class="ladder" id="best-orders" role="list" aria-label="Today’s best ladder, top answer first"></ol><p id="best-empty" hidden>No accepted answers yet.</p></details>
${archive.resultButton}
<p id="archive-run-note" hidden>Archive games don’t count toward today’s ranks. <a href="/">Back to today’s ladder</a></p>
<section id="more-games" class="more-games" hidden aria-label="More daily games"></section>
</section>
<section class="card" id="friend" hidden aria-labelledby="friend-title"><span class="result-kicker">A friend climbed</span><h2 id="friend-title"></h2><p id="friend-desc"></p><a class="primary" href="/">Play today’s ladder</a></section>
<p class="foot" id="foot">A new ladder every midnight Pacific</p>
<p class="sr" id="play-announce" role="status" aria-atomic="true"></p>
</main></div>
<dialog id="help-dialog" class="dialog" aria-labelledby="help-title"><div class="dialog-head"><h2 id="help-title">How to play</h2><button class="icon-btn close-dialog" type="button" aria-label="Close instructions">×</button></div>
<ol class="how"><li><b>1</b><span>Name anything in today’s category.</span></li><li><b>2</b><span>Each answer after that has to follow the direction on the card. Small steps leave you more room to climb.</span></li><li><b>3</b><span>Repeating an answer or going the wrong way ends your ladder. You can try again after a tie or a name we don’t recognize.</span></li></ol>
<p class="how-foot">Stop whenever you like to keep your score. A new ladder opens at midnight Pacific.</p></dialog>
${archive.html}
<script>
(() => {
  'use strict';
  ${distributionChart.js}
  const $ = id => document.getElementById(id);
  const nf = new Intl.NumberFormat('en-US',{maximumFractionDigits:1});
  let puzzle, run, busy=false, rankRequest, shareData, shareRequest, archiveMode=false, recommendationsStarted=false;
  const dayParam=new URLSearchParams(location.search).get('day');
  const scoreWords = ${JSON.stringify(SCORE_WORDS)};
  const scoreText=(n,scene=puzzle?.scene)=>amount(n)+' '+((Object.hasOwn(scoreWords,scene)?scoreWords[scene]:null)||scoreWords.other||['answer','answers'])[Number(n)===1?0:1];
  const themeArt = ${embeddedArt};
  const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let activeTheme, renderedRung;
  function applyDiorama(key,score=0,animate=true){
    const stage=$('daily-scene');
    const theme=Object.hasOwn(themeArt,key)?themeArt[key]:null;
    if(!theme)return;
    const isNew=activeTheme!==key;
    if(isNew){
      activeTheme=key;
      stage.dataset.scene=key;
      $('default-landscape').setAttribute('visibility',theme.backdrop?'hidden':'visible');
      $('scene-backdrop').innerHTML=theme.backdrop||'';
      stage.innerHTML=theme.svg;
      $('default-rig').setAttribute('visibility','hidden');
    }
    if(!isNew&&renderedRung===score)return;
    renderedRung=score;
    stage.dataset.rung=String(score);
    const phases=theme.phases?.length?theme.phases:[0];
    const later=phases.slice(1);
    const phase=score===0||!later.length?phases[0]:later[(score-1)%later.length];
    stage.dataset.phase=String(phase);
    $('daily-art').setAttribute('aria-label',theme.phaseLabels?.[phase]||theme.label||'A miniature folded-paper scene');
    const camera=$('surface-camera');
    const pan=score===0?0:((score*7)%17)-8;
    camera.style.setProperty('--pan-x',pan+'px');
    camera.style.setProperty('--pan-y',((score*3)%9)+'px');
    if(!animate||reduced())return;
    const shot=$('shot-camera');
    shot.style.setProperty('--arrival-x',(score%2===0?1:-1)*(12+score%5*2)+'px');
    stage.classList.remove('scene-move');
    shot.classList.remove('scene-arrive');
    void stage.getBoundingClientRect();
    stage.classList.add('scene-move');
    if(score>0)shot.classList.add('scene-arrive');
  }
  const clean = (node) => node.replaceChildren();
  const el = (tag,value,cls) => { const a=document.createElement(tag); if(value!==undefined)a.textContent=value; if(cls)a.className=cls; return a; };
  const amount = (n) => Number.isFinite(Number(n)) && n!==null && n!=='' ? nf.format(Number(n)) : '—';
  // Scores use tenths, but sales figures use hundredths and release years are ungrouped.
  const metricNumber = new Intl.NumberFormat('en-US',{maximumFractionDigits:2});
  const rungValue = (value,unit) => unit?metricNumber.format(value)+' '+unit:String(value);
  async function request(path, body) {
    const response=await fetch(path,{cache:'no-store',credentials:'same-origin',...(body===undefined ? {} : {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})});
    let result; try{result=await response.json()}catch{throw new Error('Couldn’t reach the game. Try again.')}
    if(!response.ok && !result.run) throw Object.assign(new Error(result.error||'Couldn’t reach the game. Try again.'),{httpStatus:response.status});
    return result;
  }
  function view(name) {
    ['loading','game','result','friend'].forEach(id=>{$(id).hidden=id!==name;});
    if(name!=='game'&&document.activeElement===$('guess'))$('guess').blur();
  }
  function keepSceneWithKeyboard(){
    const field=$('guess'),game=$('game'),art=$('daily-art'),stage=art.closest('figure');
    const viewport=window.visualViewport;
    if(!viewport)return;
    const touch=window.matchMedia('(any-pointer:coarse)');
    const originalFit=art.getAttribute('preserveAspectRatio');
    let baseline=Math.max(innerHeight,viewport.height),restoreY=null,frame=0,wasCompact=false;
    function update(){
      frame=0;
      const focused=document.activeElement===field && !game.hidden;
      const height=viewport.height;
      if(!focused && !wasCompact)baseline=Math.max(innerHeight,height);
      const keyboard=focused && touch.matches && Math.abs(viewport.scale-1)<.05 && baseline-height>95;
      if(!keyboard){
        if(wasCompact){
          wasCompact=false;
          document.body.classList.remove('keys-up','keys-tight');
          art.setAttribute('preserveAspectRatio',originalFit);
          art.style.removeProperty('--panel-room');
          document.documentElement.style.removeProperty('--keyboard-room');
          if(restoreY!==null)window.scrollTo({top:restoreY,behavior:'instant'});
          restoreY=null;
        }
        if(!focused)baseline=Math.max(innerHeight,height);
        return;
      }
      wasCompact=true;
      const room=Math.floor(height)+'px';
      const root=document.documentElement;
      if(root.style.getPropertyValue('--keyboard-room')!==room)root.style.setProperty('--keyboard-room',room);
      document.body.classList.add('keys-up');
      document.body.classList.toggle('keys-tight',height<340);
      const top=viewport.offsetTop,bottom=top+height;
      const safeTop=Number.parseFloat(getComputedStyle(stage.closest('main')).paddingTop)||0;
      // Leave room for a wrapped rule or answer, without moving the field to a new screen.
      const panelRoom=Math.max(160,game.offsetHeight+14)+safeTop;
      art.style.setProperty('--panel-room',panelRoom+'px');
      const fit=height-panelRoom<129?'xMidYMid meet':originalFit;
      if(art.getAttribute('preserveAspectRatio')!==fit)art.setAttribute('preserveAspectRatio',fit);
      const sceneBox=stage.getBoundingClientRect(),inputBox=field.getBoundingClientRect();
      if(sceneBox.top<top+safeTop || inputBox.bottom>bottom-8){
        const currentY=window.scrollY;
        const target=Math.max(0,currentY+sceneBox.top-top-safeTop-3);
        if(Math.abs(target-currentY)>2)window.scrollTo({top:target,behavior:'instant'});
      }
    }
    function schedule(){if(!frame)frame=requestAnimationFrame(update);}
    field.addEventListener('focus',()=>{if(!wasCompact){baseline=Math.max(baseline,innerHeight,viewport.height);restoreY=window.scrollY;}schedule();});
    field.addEventListener('blur',schedule);
    field.addEventListener('input',()=>{
      if($('feedback').textContent&&$('reload-ladder').hidden){
        $('feedback').textContent='';
        schedule();
      }
    });
    window.addEventListener('ladder:fit-keyboard',schedule);
    viewport.addEventListener('resize',schedule);
    viewport.addEventListener('scroll',schedule);
    window.addEventListener('orientationchange',()=>{baseline=Math.max(innerHeight,viewport.height);schedule();});
    // Safari can focus the button on mouse-down and close the keyboard before the
    // click submits. Keep focus on the existing text field while typing.
    $('submit').addEventListener('mousedown',event=>{if(wasCompact)event.preventDefault();});
  }
  function setBusy(on) {
    busy=on; $('submit').disabled=on; $('advance').disabled=on; $('guess').readOnly=on&&!document.body.classList.contains('keys-up');
    $('game').setAttribute('aria-busy',String(on));
  }
  function animateSetback(kind){
    if(reduced())return;
    const surface=$('surface-camera');
    surface.classList.remove('scene-bust','scene-miss');
    void surface.getBoundingClientRect();
    surface.classList.add(kind);
    if(kind==='scene-miss'){
      const form=$('guess-form');
      form.classList.remove('miss');void form.offsetWidth;form.classList.add('miss');
    }
  }
  function showDepth(n) {
    $('bit').style.setProperty('--drop',Math.min(65,(n||0)*5)+'px');
  }
  // Rungs read newest first, the way a ladder climbs; the number keeps the order.
  function ladderList(node,steps,unit,{fresh=false,topFirst=false}={}) {
    clean(node);
    const list=Array.from(steps||[]).map((step,index)=>({step,index}));
    if(!topFirst)list.reverse();
    for (const {step,index} of list) {
      const li=el('li',undefined,'rung'+(fresh&&index===steps.length-1?' fresh':''));
      li.append(el('span',String(index+1),'rung-n'),el('span',step.name,'rung-name'),el('span',rungValue(step.value,unit),'rung-val'));
      node.append(li);
    }
  }
  function ghostRung(node,text){
    const li=el('li',undefined,'rung ghost');
    li.append(el('span','1','rung-n'),el('span',text,'rung-name'));
    node.append(li);
  }
  function dayText(day,date,isArchive=false) {
    let when='';
    if(typeof date==='string'){
      const d=new Date(date+'T12:00:00Z');
      if(!Number.isNaN(d.valueOf()))when=d.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',timeZone:'UTC'});
    }
    const num=day!==null&&day!==undefined?'No. '+day:'';
    return [isArchive?'From the archive':'',num,when].filter(Boolean).join(' · ')||'Today’s ladder';
  }
  function whyRunEnded(f,last,scene){
    const name=f?.name||f?.guess||'That answer';
    const before=last?.name||'your last answer';
    if(f?.reason==='duplicate')return name+' was already on your ladder.';
    if(f?.reason==='equal')return name+' and '+before+' are tied.';
    const verb={
      geography:['has less land than','has more land than'],
      money:['is worth less than','is worth more than'],
      arcade:['sold fewer units than','sold more units than'],
      states:['has fewer people than','has more people than'],
      parks:['had fewer visits than','had more visits than'],
      basketball:['scored fewer points than','scored more points than'],
      cinema:['earned less than','earned more than'],
      airports:['served fewer passengers than','served more passengers than'],
      animation:['came out before','came out after'],
    }[scene]||['is smaller than','is larger than'];
    return name+' '+verb[f?.reason==='smaller'?0:1]+' '+before+', so the ladder ended there.';
  }
  function untilMidnightPacific(){
    const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).map(p=>[p.type,p.value]));
    const left=86400-((+parts.hour)*3600+(+parts.minute)*60+(+parts.second));
    const h=Math.floor(left/3600),m=Math.floor(left%3600/60);
    return h?h+' h '+m+' min':Math.max(1,m)+' min';
  }
  function tickFoot(){
    if(run&&!archiveMode&&run.status!=='playing')$('foot').textContent='Next ladder in '+untilMidnightPacific();
  }
  function render(opts={}) {
    if(!run||!puzzle)return;
    const round=puzzle.rounds?.[0]||{};
    const steps=run.steps||[];
    const last=steps.at(-1);
    const unit=round.unit||'';
    archiveMode=run.archive===true;
    const ascending=round.direction==='asc';
    $('edition').textContent=dayText(puzzle.day,puzzle.date,archiveMode);
    $('title').textContent=puzzle.title||'Today’s ladder';
    $('blurb').textContent=puzzle.blurb||'';
    $('blurb').hidden=!puzzle.blurb;
    showDepth(run.score);
    applyDiorama(puzzle.scene,run.score,!opts.restore||run.score===0);
    if(run.status==='playing'){
      view('game');
      // While typing, the header is hidden. Keep the list’s scope in the existing chip.
      const metric=round.metric||'Today’s ladder';
      if(round.scope)$('round-num').replaceChildren(el('span',metric,'full-metric'),el('span',round.scope,'compact-scope'));
      else $('round-num').textContent=metric;
      $('round-direction').textContent=round.ruleLabel||(ascending?'Lower → higher':'Higher → lower');
      const noun=(Object.hasOwn(scoreWords,puzzle.scene)?scoreWords[puzzle.scene]:null)?.[0];
      $('guess').placeholder=noun?'Type '+(/^[aeiou]/i.test(noun)?'an ':'a ')+noun:'Type an answer';
      const hint=$('hint'); clean(hint);
      if(last)hint.append((round.nextHint||(ascending?'Go higher than':'Go lower than'))+' ',el('strong',last.name),'.');
      else hint.textContent=round.startHint||(ascending?'Start at the low end.':'Start at the high end.');
      $('climb-count').textContent=scoreText(run.score||0);
      const left=Number.isFinite(run.remaining)?run.remaining:(steps.length?null:round.maxScore);
      $('climb-left').textContent=Number.isFinite(left)?amount(left)+' still possible':'';
      const trail=$('trail');
      if(steps.length)ladderList(trail,steps,unit,{fresh:opts.fresh});
      else {clean(trail);ghostRung(trail,'Your first answer lands here');}
      $('advance').textContent=steps.length?'Stop here and keep '+scoreText(run.score):'Stop here';
      $('feedback').textContent=opts.notice||'';
      if(opts.refocus) $('guess').focus({preventScroll:true});
      window.dispatchEvent(new Event('ladder:fit-keyboard'));
      return;
    }
    view('result');
    const f=run.failure;
    $('result-title').textContent=scoreText(run.score||0);
    if(run.status==='bust')$('result-desc').textContent=whyRunEnded(f,last,puzzle.scene);
    else if(run.status==='complete')$('result-desc').textContent='You reached the end of the ladder.';
    else $('result-desc').textContent=archiveMode?'Your practice score is saved.':'You stopped here, and your score is saved.';
    $('result-desc').hidden=false;
    ladderList($('records'),steps,unit);
    if(run.status==='bust'&&f?.name){
      const broke=el('li',undefined,'rung broke');
      broke.append(el('span','✕','rung-n'),el('span',f.name,'rung-name'),el('span',Number.isFinite(f.value)?rungValue(f.value,unit):'','rung-val'));
      broke.setAttribute('aria-label',f.name+', out of order');
      $('records').prepend(broke);
    }
    $('records').hidden=!$('records').children.length; $('empty-run').hidden=$('records').children.length>0;
    $('archive-run-note').hidden=!archiveMode;
    $('share').closest('.share-row').hidden=archiveMode;
    if(!archiveMode){refreshResultRanks();showRecommendations();window.LadderArchive?.refresh();tickFoot();}
    else {$('result-comparison').hidden=true;$('best-section').hidden=true;$('foot').textContent='A new ladder every midnight Pacific';}
    if(opts.refocus)$('result-title').focus({preventScroll:true});
  }
  async function load(){
    view('loading'); $('load-status').textContent='Setting up today’s ladder…'; $('retry').hidden=true; $('back-to-daily').hidden=true;
    try {
      const match=location.pathname.match(/^\/s\/([A-Za-z0-9_-]+)\/?$/);
      if(match){
        const s=await request('/api/share/'+encodeURIComponent(match[1]));
        $('edition').textContent=dayText(s.day,s.date);
        $('title').textContent=s.title||'A friend’s ladder';
        $('blurb').hidden=true;
        $('friend-title').textContent=scoreText(s.score,s.scene);
        $('friend-desc').textContent='Can you climb higher? Play first, then peek at their answers.';
        if(Array.isArray(s.steps)&&s.steps.length){
          const detail=el('details',undefined,'fold');
          detail.append(el('summary','Show their ladder (spoilers)'));
          const order=el('ol',undefined,'ladder'); order.setAttribute('role','list'); ladderList(order,s.steps,s.unit||''); detail.append(order);
          $('friend').append(detail);
        }
        showDepth(s.score); applyDiorama(s.scene,s.score,false); view('friend'); return;
      }
      const query=dayParam===null?'':'?day='+encodeURIComponent(dayParam);
      const state=await request('/api/run'+query);
      puzzle=state.puzzle;
      run=state.run;
      if(!run)throw new Error('The ladder couldn’t be started.');
      render({restore:true});
    } catch(err) {
      $('load-status').textContent=err.message||'The daily ladder is unavailable.';
      const locked=dayParam!==null&&[403,404].includes(err.httpStatus);
      $('retry').hidden=locked; $('back-to-daily').hidden=!locked;
    }
  }
  async function mutate(path,body){
    if(busy||!run||run.status!=='playing')return;
    const input=$('guess'),submitted=input.value,before=run.score;
    let announcement='';
    setBusy(true); $('feedback').textContent=''; $('reload-ladder').hidden=true;
    try {
      const oldStatus=run.status;
      const value=await request(path,{day:run.day,version:run.version,...(archiveMode?{archive:true}:{}),...body});
      if(value.run)run=value.run;
      if(!value.error&&path==='/api/guess'&&input.value===submitted&&!composing)input.value='';
      render({notice:value.error||value.notice||'',refocus:true,fresh:run.score>before});
      if(oldStatus==='playing'&&run.status==='bust')animateSetback('scene-bust');
      if(value.error&&run.status==='playing'){
        if(input.value===submitted&&!composing)input.select();
        if(path==='/api/guess')animateSetback('scene-miss');
        announcement=value.error;
      }else if(run.status==='playing'&&run.score>before){
        announcement='Accepted. '+scoreText(run.score)+'. '+$('hint').textContent;
      }
    } catch (err) {
      const stale=err.httpStatus===409;
      $('feedback').textContent=err.message||'Your answer wasn’t sent. Try again.';
      announcement=$('feedback').textContent;
      $('reload-ladder').hidden=!stale;
      if(stale)$('reload-ladder').focus({preventScroll:true});
      else input.focus({preventScroll:true});
    } finally {
      setBusy(false);
      $('play-announce').textContent=announcement;
      window.dispatchEvent(new Event('ladder:fit-keyboard'));
    }
  }
  function getRanks(){
    if(!rankRequest)rankRequest=request('/api/ranks').finally(()=>rankRequest=null);
    return rankRequest;
  }
  function metric(label,value){
    const d=el('div');d.append(el('dt',label),el('dd',value));return d;
  }
  async function refreshResultRanks(){
    try{
      const r=await getRanks();
      if(archiveMode||!r.count)return;
      const stats=$('result-stats');clean(stats);
      const ranked=Number.isFinite(r.betterThan);
      if(r.rank)stats.append(metric('Your rank','#'+amount(r.rank)));
      else if(ranked)stats.append(metric('Ahead of',amount(r.betterThan)+'%'));
      stats.append(metric('Today’s best',amount(r.highest)),metric('Average',amount(r.average)));
      const line=$('comparison-line');
      const local=r.localRank?'#'+amount(r.localRank)+' in '+r.localLabel+'.':'';
      line.textContent=(ranked?'You climbed higher than '+amount(r.betterThan)+'% of players today.':'')+(ranked&&local?' ':'')+local;
      line.hidden=!line.textContent;
      renderLadderDistribution($('score-distribution'),{distribution:r.distribution,score:run.score,count:r.count,maxScore:puzzle.rounds[0].maxScore});
      $('result-comparison').hidden=false;
      const steps=Array.isArray(r.topSequence)?r.topSequence:[];
      $('best-count').textContent=scoreText(r.highest);
      ladderList($('best-orders'),steps,puzzle?.rounds?.[0]?.unit||'',{topFirst:true});
      $('best-orders').hidden=steps.length===0;
      $('best-empty').hidden=steps.length>0;
      $('best-section').hidden=!Array.isArray(r.topSequence);
    }catch{}
  }
  function showRecommendations(){
    if(recommendationsStarted)return;
    recommendationsStarted=true;
    const rail=$('more-games');
    const mount=()=>{
      if(!globalThis.GameCarousel||rail.querySelector('.gc'))return;
      const box=globalThis.GameCarousel.mount(rail,{self:'ladder',heading:'More daily games',live:true,gameUrl:'https://ladder.kytheros.app/'});
      rail.hidden=!box;
    };
    if(globalThis.GameCarousel){mount();return;}
    const script=document.createElement('script');
    script.src='https://kytheros.app/carousel.js';
    script.onload=mount;
    document.head.append(script);
  }
  async function copyValue(text){
    if(navigator.clipboard?.writeText){try{await navigator.clipboard.writeText(text);return;}catch{}}
    const ta=el('textarea'); ta.value=text; ta.style.position='fixed'; ta.style.left='-1000px'; document.body.append(ta); ta.select();
    const ok=document.execCommand('copy'); ta.remove(); if(!ok)throw new Error('Copy is unavailable on this device.');
  }
  async function confirmShare(sharedMessage){
    const status=$('share-status');
    status.textContent=sharedMessage;
    try{
      const code=shareData.code||new URL(shareData.url).pathname.split('/').at(-1);
      const data=await request('/api/share/confirm',{code});
      if(data.unlocked){
        status.textContent=data.alreadyUnlocked?sharedMessage:sharedMessage+' Archive unlocked.';
        window.dispatchEvent(new Event('ladder:archive-unlocked'));
      }
    }catch{status.textContent=sharedMessage+' Archive couldn’t unlock. Try sharing again.';}
  }
  async function shareRun(){
    const button=$('share'),status=$('share-status');
    if(button.disabled)return;
    button.disabled=true;
    try {
      if(!shareData){
        if(!shareRequest)shareRequest=request('/api/share',{day:run.day}).finally(()=>shareRequest=null);
        shareData=await shareRequest;
      }
      if(!shareData?.url) throw new Error('The share link isn’t ready. Try again.');
      const cleanText=typeof shareData.text==='string'?shareData.text:'Ladder #'+puzzle.day+' · '+run.score+' points';
      if(navigator.share){
        try {await navigator.share({text:cleanText.replace(shareData.url,'').trim(),url:shareData.url});await confirmShare('Result shared.');return;}
        catch(e){if(e.name==='AbortError')return;}
      }
      await copyValue(cleanText.includes(shareData.url)?cleanText:cleanText+'\n'+shareData.url);
      await confirmShare('Result and link copied.');
    }catch(err){status.textContent=err.message||'Couldn’t share this result.';}
    finally{button.disabled=false;}
  }
  let composing=false;
  $('guess').addEventListener('compositionstart',()=>{composing=true;});
  $('guess').addEventListener('compositionend',()=>{composing=false;});
  $('guess-form').addEventListener('submit',ev=>{
    ev.preventDefault(); if(composing)return; const guess=$('guess').value.trim();
    if(guess)mutate('/api/guess',{guess});
  });
  $('guess-form').addEventListener('animationend',ev=>{if(ev.animationName==='ld-nudge')$('guess-form').classList.remove('miss');});
  $('advance').addEventListener('click',()=>{
    if(!run?.score&&!window.confirm('Stop with no accepted answers?'))return;
    mutate('/api/advance',{});
  });
  $('retry').addEventListener('click',load);
  $('open-help').addEventListener('click',()=>$('help-dialog').showModal());
  for(const close of document.querySelectorAll('.close-dialog'))close.addEventListener('click',()=>close.closest('dialog').close());
  for(const dialog of document.querySelectorAll('dialog'))dialog.addEventListener('click',ev=>{if(ev.target===dialog){const r=dialog.getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)dialog.close();}});
  $('share').addEventListener('click',shareRun);
  setInterval(tickFoot,30000);
  keepSceneWithKeyboard();
  load();
})();
</script><script>
${archive.js}
</script></body></html>`;
