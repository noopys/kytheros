import distributionChart from './score-distribution.mjs';
import {SCORE_WORDS} from './score-words.mjs';
import archive from './archive-ui.mjs';
import motionA from './motion-a.mjs';
import motionB from './motion-b.mjs';
import motionC from './motion-c.mjs';

const art = {...motionA,...motionB,...motionC};
const titles = {
  geography:['The Daily Border Hop','Next stop','STOPS','Big places. Smaller stops.','Atlas overview|Liberty Island|Niagara Falls|Chichén Itzá|Rocky Mountain pass|Coastal crossing'],
  money:['The Daily Pocket Change','Make change','ENTRIES','Big fortunes. Smaller fortunes.','Coin counter|The vault|The balance'],
  space:['The Daily Space Race','Lift off','STAGES','One planet at a time.','Clockwork solar system|Rover landing|The observatory'],
  arcade:['The Daily Power-Up','Press start','LEVELS','One console at a time.','The game cartridge|Pocket arcade|Control panel'],
  states:['The Daily Headcount','Next state','STATES','One state at a time.','Transit stop|The shelter|Town square'],
  parks:['The Daily Trail Mix','Hike on','STOPS','Take the scenic route.','Trailhead|Campground|The overlook'],
  lakes:['The Daily Lake Effect','Set sail','DOCKS','One shoreline at a time.','Open waters|The pier|The lighthouse'],
  basketball:['The Daily Full Court','Take a shot','SHOTS','One player at a time.','At the rim|The bleachers|The scoreboard'],
  cinema:['The Daily Big Screen','Next take','TAKES','One movie at a time.','Rolling camera|The clapperboard|Projection booth'],
  airports:['The Daily Layover','Taxi on','LEGS','One airport at a time.','Takeoff strip|Baggage tug|Final approach'],
  animation:['The Daily Flip Side','Turn page','PAGES','One release at a time.','Mechanical flipbook|The drawing desk|The zoetrope'],
};
const phaseCSS=Array.from({length:12},(_,i)=>'#daily-scene[data-phase="'+i+'"] .phase-'+i+'{display:inline}').join('\n');
const motionCSS = Object.values(art).map(scene=>scene.css).join('\n');
const embeddedArt = JSON.stringify(Object.fromEntries(Object.entries(art).map(([id,{svg,label,phaseLabels}])=>{
  const [title,action,dial,motto,captions]=titles[id]||[];
  const found=[...new Set(Array.from(svg.matchAll(/\bphase-(\d+)\b/g),m=>Number(m[1])))].sort((a,b)=>a-b);
  return [id,{svg,label,phaseLabels,title,action,dial,motto,captions:captions?.split('|'),phases:found}];
}))).replace(/</g,'\\u003c');

export default String.raw`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Ladder | The daily order game</title>
<meta name="description" content="One category, one ordered ladder. Name an answer, then follow the day’s direction as far as you can.">
<meta property="og:title" content="Ladder"><meta property="og:description" content="One ordered ladder a day. How far can you go?">
<meta name="theme-color" content="#f4eddd">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='13' fill='%23264067'/%3E%3Cpath d='m12 25 20-11 20 11-20 11zm0 8 20 11 20-11m-40 8 20 11 20-11' fill='none' stroke='%23f9d899' stroke-width='4' stroke-linejoin='round'/%3E%3C/svg%3E">
<style>
:root{color-scheme:light;--ink:#242a28;--muted:#5e6256;--paper:#f5efe1;--paper2:#fffaed;--line:#cbbda6;--blue:#293e69;--orange:#854022;--green:#315d3b;--shadow:0 10px 26px #54432913;--serif:Georgia,Cambria,"Times New Roman",serif;--body:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;--mono:ui-monospace,"SFMono-Regular",Consolas,monospace}
*{box-sizing:border-box}
body{min-height:100svh;color:var(--ink);margin:0;font:15px/1.45 var(--body);min-width:280px;background-color:var(--paper);background-image:radial-gradient(ellipse at 50% 0,#ffeeb778,transparent 770px),url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' opacity='.13' filter='url(%23n)'/%3E%3C/svg%3E")}
button,input{font:inherit}
button{cursor:pointer}
a{color:var(--blue);text-underline-offset:3px}
button:focus-visible,a:focus-visible,input:focus-visible{outline:3px solid #4d6b99;outline-offset:3px}
[hidden]{display:none!important}
.wrap{width:min(100% - 36px, 768px);margin:auto}
.top{display:flex;align-items:center;justify-content:space-between;min-height:75px;border-bottom:1px solid var(--line);gap:12px}
.brand{display:flex;align-items:center;color:var(--ink);text-decoration:none;gap:9px}
.brand svg{width:27px;height:27px;flex:none}
.wordmark{font:700 clamp(33px,7vw,44px)/.94 var(--serif);letter-spacing:-.095em;padding-right:4px}
.dot{color:#b85430}
.tools,.actions{display:flex;align-items:center;gap:7px}
.icon-btn{padding:0;display:grid;place-items:center;width:44px;height:44px;border:1px solid #bba78d;border-radius:50%;background:#f8f0e0;color:var(--ink);font-size:20px;font-weight:650}
.icon-btn svg{width:19px;height:19px}
.icon-btn:hover,.minor:hover{background:#eee2cb}
main{padding:18px 0 34px}
.mast{display:flex;align-items:center;justify-content:space-between;gap:4px 14px;flex-wrap:wrap}
.eyebrow{color:var(--blue);text-transform:uppercase;font:700 11px/1.3 var(--mono);letter-spacing:.13em}
.edition{font:600 10px/1.4 var(--mono);letter-spacing:.09em;color:var(--muted)}
.diorama{margin:10px 0 14px;position:relative;background:#eee3cd;border:1px solid #c4b398;border-radius:4px;box-shadow:var(--shadow);isolation:isolate}
.diorama svg{display:block;width:100%;height:clamp(154px, 39vw, 245px)}
.diorama:after{content:'';pointer-events:none;position:absolute;inset:0;background:url("data:image/svg+xml,%3Csvg viewBox='0 0 160 160' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='t'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' opacity='.21' filter='url(%23t)'/%3E%3C/svg%3E");mix-blend-mode:multiply;opacity:.6;z-index:2}
.dial{position:absolute;z-index:3;right:9px;top:9px;padding:6px 8px;background:#f8f0deee;border:1px solid #cbb99b;border-radius:2px;display:flex;align-items:center;gap:6px;color:var(--blue);font:800 9px var(--mono);letter-spacing:.08em}
.dial span:not(.dial-name){font-size:13px}
.fig-note{position:absolute;z-index:4;bottom:8px;left:10px;font:700 8px/1 var(--mono);letter-spacing:.12em;text-transform:uppercase;color:#5a5144}
.head h1{font:700 clamp(36px,8.5vw,61px)/.96 var(--serif);letter-spacing:-.072em;margin:0 0 6px;overflow-wrap:anywhere}
.head p{color:var(--muted);margin:0;font-size:14px}
.card{margin-top:13px;background:#fffaf0;border:1px solid var(--line);border-radius:6px;box-shadow:var(--shadow);padding:16px 14px}
.card-meta{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:0 0 7px}
.steps{display:flex;align-items:center;gap:4px;min-width:0}
.step{width:clamp(7px,2.05vw,16px);height:5px;transform:skewX(-15deg);background:#ded2be}
.step.current,.step.done{background:#526d51}
.step.current{background:#a75534;box-shadow:0 0 0 1px #a75534}
h2{font:700 clamp(24px,5.5vw,34px)/1.04 var(--serif);letter-spacing:-.044em;margin:0 0 6px;overflow-wrap:anywhere}
.hint{color:var(--muted);font-size:13px;min-height:19px;margin:4px 0 11px}
.hint strong{font-weight:750;color:var(--ink)}
.guess-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px}
input{min-width:0;width:100%;min-height:49px;background:#fffdf7;border:1px solid #9b8c74;border-radius:4px;padding:8px 10px;font-size:16px;color:var(--ink);outline-offset:1px}
input::placeholder{color:#626355}
.primary{background:var(--blue);color:#fff9e9;border:1px solid #253d65;border-radius:4px;min-height:49px;font-weight:750;padding:8px 14px;white-space:nowrap;box-shadow:0 2px 0 #192a46}
.primary:hover{background:#1c325b}
.primary:active{transform:translateY(1px);box-shadow:0 1px 0 #192a46}
button[disabled]{opacity:.55;cursor:not-allowed;transform:none}
.notice{font-size:13px;margin:9px 0 0;color:var(--orange)}
.notice:empty{display:none}
.round-foot{margin:10px 0 0;display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}
.quiet{background:none;padding:6px 0;border:0;min-height:38px;color:var(--blue);font-size:12px;text-decoration:underline;text-underline-offset:3px}
.trail{display:flex;list-style:none;gap:6px;flex-wrap:wrap;margin:9px 0 0;padding:0}
.trail li{font-size:11px;padding:4px 7px;background:#e7ebd9;color:#35523c;border:1px solid #bfccac;border-radius:3px;font-weight:700}
.trail:empty{display:none}
.result-code{color:#955031}
.result-num{font:700 clamp(51px,14vw,76px)/.9 var(--serif);letter-spacing:-.07em;margin:9px 0 4px}
.records{list-style:none;padding:0;margin:12px 0 15px;border-top:1px solid var(--line)}
.records li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;padding:9px 0;border-bottom:1px solid var(--line);align-items:center}
.records li strong{overflow-wrap:anywhere}
.records li span{color:var(--muted);font-size:12px}
.result-footer{display:flex;gap:8px;flex-wrap:wrap}
.minor{background:#f7edda;color:var(--ink);border:1px solid #baab90;border-radius:4px;min-height:46px;font-weight:700;padding:8px 12px}
.details{margin-top:10px}
.details a{display:block;font-size:13px;overflow-wrap:anywhere}
footer{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin:23px 0 0;color:var(--muted);border-top:1px solid var(--line);padding-top:12px;font:700 10px/1.5 var(--mono);letter-spacing:.06em}
.dialog{max-height:calc(100% - 42px);max-width:min(calc(100% - 28px),450px);width:100%;border:1px solid var(--line);border-radius:7px;padding:19px;background:var(--paper2);color:var(--ink);box-shadow:0 15px 45px #17202f50}
.dialog::backdrop{background:#2d2d29aa}
.dialog-head{display:flex;justify-content:space-between;align-items:center;gap:9px;margin-bottom:8px}
.dialog-head h2{margin:0}
.dialog p{font-size:14px}
.how li{margin-bottom:9px}
.rank{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px}
.rank-box{padding:11px;border:1px solid var(--line);background:#f6ecd8;border-radius:3px}
.rank-box span{display:block;color:var(--blue);font:700 10px var(--mono);text-transform:uppercase}
.rank-box strong{display:block;font:700 25px var(--serif);margin:4px 0}
.live-dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#406546;margin-right:4px}
.loading{min-height:100px}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}
#bit{transform:translateY(var(--drop,0px));transition:transform .45s cubic-bezier(.15,.9,.33,1.15)}
@media (min-width:620px){.top{min-height:84px}.wrap{width:min(100% - 68px,768px)}main{padding-top:23px}.diorama{margin-bottom:18px}.card{padding:20px 22px}.dial{top:12px;right:12px}.fig-note{bottom:11px;left:13px}.head p{font-size:16px}}
@media(max-width:350px){.wrap{width:calc(100% - 26px)}.guess-row{gap:5px}.primary{padding-inline:10px}.card{padding-inline:10px}}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.001ms!important;transition-duration:.001ms!important;scroll-behavior:auto!important}}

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
#strata-pin{transform:translateY(var(--pin-y,0px));transition:transform .45s cubic-bezier(.22,.6,.23,1)}
@keyframes ladder-appear{from{opacity:0}to{opacity:1}}
${motionCSS}

${archive.css}
.run-head{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
.run-label{color:var(--blue);font:750 11px/1.3 var(--mono);letter-spacing:.1em;text-transform:uppercase}
.more-games{margin:20px 0 0;padding-top:13px;border-top:1px solid var(--line)}

#result-title{font-size:clamp(45px,11vw,70px);margin:5px 0 8px}
#result-desc{color:var(--muted);font-size:13px;line-height:1.4;margin:0 0 10px}
.result-heading{font:700 24px/1.04 var(--serif);letter-spacing:-.048em;margin:0}
.comparison{margin:0 0 14px;color:var(--ink)}
.comparison p{margin:8px 0 9px;font-size:14px;line-height:1.36}
.score-grid{border-top:1px solid var(--line);border-bottom:1px solid var(--line);padding:9px 0;margin:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
.score-grid>div{min-width:0;display:flex;flex-direction:column;justify-content:flex-end;overflow-wrap:anywhere}
.score-grid>div+div{border-left:1px solid var(--line);padding-left:9px}
.score-grid dt{font-size:11px;line-height:1.25;color:var(--muted)}
.records li span,.score-grid dd{font-variant-numeric:tabular-nums}
.score-grid dd{font:700 clamp(19px,5.8vw,25px)/1.08 var(--serif);margin:4px 0 0;overflow-wrap:anywhere;min-width:0}
.result-section{margin-top:19px}
#best-head{display:flex;justify-content:space-between;gap:8px;align-items:baseline;flex-wrap:wrap}
#best-count{font:700 15px/1.2 var(--serif);white-space:nowrap;color:var(--blue)}
.result-footer .minor{min-height:44px}
#round-direction{white-space:nowrap}
@media (max-width:450px){.card-meta .eyebrow{font-size:10px;letter-spacing:.07em}.steps{gap:2px}.step{width:4px}}
@media (any-pointer:coarse){.quiet{min-height:44px}}
@media (min-width:700px){.diorama svg{height:clamp(230px,36vw,278px)}}


/* On-screen keyboard: keep the original stage and answer form in one short flow.
   Nothing is moved, cloned, or fixed over the keyboard. */
body.keys-up .top,body.keys-up .head,body.keys-up footer,
body.keys-up #game .steps,body.keys-up #game .trail,body.keys-up #game .round-foot{display:none}
body.keys-up main{padding:max(8px,env(safe-area-inset-top,0px)) 0 12px}
body.keys-up .diorama{margin:7px 0 8px;scroll-margin-top:8px}
body.keys-up .diorama svg{height:clamp(59px,calc(var(--keyboard-room,350px) - 164px - env(safe-area-inset-top,0px)),154px)}
body.keys-up #game{margin:0;padding:9px 11px}
body.keys-up .card-meta{margin-bottom:4px}
body.keys-up #game h2{font-size:clamp(19px,5.25vw,22px);line-height:1.05;margin-bottom:3px}
body.keys-up #game .hint{margin:3px 0 6px;font-size:12px;line-height:1.3;min-height:0}
body.keys-up #game .notice:not(:empty){margin:4px 0 0;font-size:12px;line-height:1.3}
body.keys-up.keys-tight .mast,body.keys-up.keys-tight .fig-note{display:none}
body.keys-up.keys-tight main{padding-top:max(4px,env(safe-area-inset-top,0px))}
body.keys-up.keys-tight .diorama{margin:3px 0 5px}
body.keys-up.keys-tight #game{padding:6px 9px}
body.keys-up.keys-tight #game h2{font-size:17px}
body.keys-up.keys-tight .card-meta{margin-bottom:3px}
body.keys-up.keys-tight .card-meta .eyebrow{font-size:9px;letter-spacing:.065em}
${distributionChart.css}
</style></head>
<body><div class="wrap"><header class="top">
<a class="brand" href="/" aria-label="Ladder, today’s game"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="m3 12 13-8 13 8-13 8z" fill="#d88657" stroke="#452e25" stroke-width="1.7"/><path d="m3 17 13 8 13-8M3 22l13 8 13-8" fill="none" stroke="#452e25" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="wordmark">Ladder<span class="dot">.</span></span></a>
<div class="tools">${archive.button}<button id="open-help" class="icon-btn" aria-label="How to play" title="How to play">?</button></div>
</header>
<main><div class="mast"><span class="eyebrow" id="daily-theme">Daily Ladder</span><span class="edition" id="edition">SMALLER IS DEEPER</span></div>
<figure class="diorama"><div class="dial" aria-label="Answers accepted"><span aria-hidden="true">↓</span> <span id="dial-name" class="dial-name">RUNGS</span> <strong id="depth">00</strong></div>
<svg id="daily-art" viewBox="0 0 720 260" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A miniature orange drill rig on a folded-paper landscape with visible layers of rock beneath it">
<defs>
<linearGradient id="table" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#f7ebcd"/><stop offset="1" stop-color="#dccaab"/></linearGradient>
<linearGradient id="sw" x2="0" y2="1"><stop stop-color="#cb925a"/><stop offset="1" stop-color="#765140"/></linearGradient>
<linearGradient id="rt" x2="0" y2="1"><stop stop-color="#a7744e"/><stop offset="1" stop-color="#523e35"/></linearGradient>
<linearGradient id="grass" x2="0" y2="1"><stop stop-color="#b6c38a"/><stop offset="1" stop-color="#879e73"/></linearGradient>
<pattern id="grid" width="27" height="27" patternUnits="userSpaceOnUse"><path d="M27 0H0V27" fill="none" stroke="#7e715b" stroke-opacity=".12" stroke-width="1"/></pattern>
<filter id="soft"><feGaussianBlur stdDeviation="5"/></filter>
<clipPath id="front"><path d="M139 125L367 190V247L139 182Z"/></clipPath>
<clipPath id="right"><path d="M367 190L599 128V183L367 247Z"/></clipPath>
</defs>
<path d="M0 0H720V260H0z" fill="url(#table)"/><path d="M0 0H720V260H0z" fill="url(#grid)"/>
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
<g id="strata-track" visibility="hidden" aria-hidden="true">
  <path d="M390 192v41" stroke="#f0d09b" stroke-width="1.15" stroke-dasharray="2 3" opacity=".68"/>
  <g id="strata-pin"><circle cx="390" cy="192" r="3.3" fill="#f4d79c" stroke="#6a4c3c" stroke-width="1.3"/></g>
</g>
<g opacity=".54" stroke="#6c6250" stroke-width="1" fill="none"><path d="M174 76h46m-46 0 22 27m337-37h27m-27 0-15 31m-63 139h44m-44 0-17-13"/></g>
<g fill="#645744" font-size="9" font-family="ui-monospace,monospace" letter-spacing="1"><text x="171" y="70">SURFACE</text><text x="481" y="60">FIELD SITE</text><text x="462" y="248">STRATA</text></g>
</svg><figcaption class="fig-note" id="fig-note">Fig. 01 / The drill site</figcaption></figure>
<header class="head"><h1 id="title">One day. One ladder.</h1><p id="blurb">Name one. Then work your way through the category.</p></header>
<section class="card loading" id="loading"><p id="load-status" role="status">Opening today’s ladder…</p><button id="retry" class="minor" hidden>Try again</button><a class="quiet" id="back-to-daily" href="/" hidden>Play today’s ladder</a></section>
<section class="card" id="game" hidden aria-labelledby="round-title">
<div class="card-meta"><span class="eyebrow"><span id="round-num"></span><span id="round-direction"></span></span><div id="steps" class="steps" aria-hidden="true"></div></div>
<h2 id="round-title"></h2>
<p class="hint" id="hint"></p>
<form id="guess-form" autocomplete="off">
<label class="sr" for="guess">Your answer</label>
<div class="guess-row"><input id="guess" name="guess" aria-describedby="hint feedback" maxlength="120" autocapitalize="words" autocomplete="off" spellcheck="false" enterkeyhint="go" placeholder="Name something…" required><button type="submit" class="primary" id="submit"><span id="submit-label">Next answer</span> <span aria-hidden="true">↓</span></button></div>
</form>
<p class="notice" id="feedback"></p>
<ol id="trail" class="trail" role="list" aria-label="Accepted answers in order"></ol>
<a id="reload-ladder" class="quiet" href="/" hidden>Open today’s ladder</a>
<div class="round-foot"><button id="advance" class="quiet" type="button">Finish</button></div>
</section>
<section class="card" id="result" hidden aria-labelledby="result-title">
<span class="run-label">Your score</span>
<h2 id="result-title" class="result-num" tabindex="-1" aria-describedby="result-desc"></h2>
<p id="result-desc" hidden></p>
<div class="comparison" id="result-comparison" hidden><p id="comparison-line" hidden></p><dl class="score-grid" id="result-stats"></dl><div id="score-distribution" hidden></div></div>
<div class="result-footer"><button id="share" class="primary">Share</button></div>
<p class="notice" id="share-status" role="status"></p>
<section class="result-section" aria-labelledby="records-title"><h3 class="result-heading" id="records-title">Your answers</h3><ol class="records" id="records" role="list" aria-label="Your answers in order"></ol><p id="empty-run" hidden>No accepted answers.</p></section>
<section class="result-section" id="best-section" hidden aria-labelledby="best-title"><div id="best-head"><h3 class="result-heading" id="best-title">Today’s best</h3><span id="best-count"></span></div><ol class="records" id="best-orders" role="list" aria-label="Best answers in order"></ol><p id="best-empty" hidden>No accepted answers yet.</p></section>
${archive.resultButton}
<p id="archive-run-note" hidden>Archive practice is unranked. <a href="/">Back to today’s ladder</a></p>
<section id="more-games" class="more-games" hidden aria-label="More daily games"></section>
</section>
<section class="card" id="friend" hidden aria-labelledby="friend-title"><span class="eyebrow">Challenge from a friend</span><h2 class="result-num" id="friend-title"></h2><p id="friend-desc"></p><a class="primary" href="/" style="display:inline-flex;align-items:center;text-decoration:none">Play today’s ladder</a></section>
<footer><span><i class="live-dot"></i> New at midnight PT</span></footer>
<p class="sr" id="play-announce" role="status" aria-atomic="true"></p>
</main></div>
<dialog id="help-dialog" class="dialog" aria-labelledby="help-title"><div class="dialog-head"><h2 id="help-title">How to play</h2><button class="icon-btn close-dialog" aria-label="Close instructions">×</button></div>
<ol class="how"><li><strong>Check the direction.</strong> Start at the end of the scale shown for today’s category.</li><li><strong>Keep going.</strong> Any answer farther along in that direction counts. Skip too far and you’ll leave fewer options.</li><li><strong>Watch the order.</strong> A recognized answer out of order ends your run. An unrecognized name lets you try again.</li><li><strong>Stuck?</strong> Finish to save your score. Every accepted answer counts.</li></ol></dialog>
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
  const scoreText=(n,scene=puzzle?.scene)=>amount(n)+' '+((Object.hasOwn(scoreWords,scene)?scoreWords[scene]:null)||scoreWords.other||['answer','answers'])[n===1?0:1];
  const themeArt = ${embeddedArt};
  let activeTheme, renderedRung;
  function applyDiorama(key,score=0,total=1,animate=true){
    const stage=$('daily-scene');
    const theme=Object.hasOwn(themeArt,key)?themeArt[key]:null;
    if(!theme)return;
    const isNew=activeTheme!==key;
    if(isNew){
      activeTheme=key;
      stage.dataset.scene=key;
      stage.innerHTML=theme.svg;
      $('daily-theme').textContent=theme.title||'Daily Ladder';
      $('submit-label').textContent=theme.action||'Next answer';
      $('dial-name').textContent=theme.dial||'RUNGS';
      $('default-rig').setAttribute('visibility','hidden');
      $('strata-track').setAttribute('visibility','visible');
    }
    if(!isNew&&renderedRung===score)return;
    renderedRung=score;
    stage.dataset.rung=String(score);
    const phases=theme.phases?.length?theme.phases:[0];
    const later=phases.slice(1);
    const phase=score===0||!later.length?phases[0]:later[(score-1)%later.length];
    stage.dataset.phase=String(phase);
    $('fig-note').textContent='Fig. '+String(score+1).padStart(2,'0')+' / '+(theme.captions?.[phase]||theme.phaseLabels?.[phase]?.split(/[.,]/)[0]||'Today’s miniature');
    $('daily-art').setAttribute('aria-label',theme.phaseLabels?.[phase]||theme.label||'A miniature folded-paper scene');
    const camera=$('surface-camera');
    const pan=score===0?0:((score*7)%17)-8;
    camera.style.setProperty('--pan-x',pan+'px');
    camera.style.setProperty('--pan-y',((score*3)%9)+'px');
    $('strata-pin').style.setProperty('--pin-y',Math.min(41,41*score/Math.max(total,1))+'px');
    if(!animate||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const shot=$('shot-camera');
    shot.style.setProperty('--arrival-x',(score%2===0?1:-1)*(12+score%5*2)+'px');
    stage.classList.remove('scene-move');
    shot.classList.remove('scene-arrive');
    void stage.getBoundingClientRect();
    stage.classList.add('scene-move');
    if(score>0)shot.classList.add('scene-arrive');
  }
  const clean = (el) => el.replaceChildren();
  const el = (tag,value,cls) => { const a=document.createElement(tag); if(value!==undefined)a.textContent=value; if(cls)a.className=cls; return a; };
  const amount = (n) => Number.isFinite(Number(n)) && n!==null && n!=='' ? nf.format(Number(n)) : '—';
  const yearless = (date) => {
    if(typeof date!=='string') return '';
    const d=new Date(date+'T12:00:00Z'); if(Number.isNaN(d.valueOf()))return date;
    return d.toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
  };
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
      const fit=height<305?'xMidYMid meet':originalFit;
      if(art.getAttribute('preserveAspectRatio')!==fit)art.setAttribute('preserveAspectRatio',fit);
      const top=viewport.offsetTop,bottom=top+height;
      const safeTop=Number.parseFloat(getComputedStyle(stage.closest('main')).paddingTop)||0;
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
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const surface=$('surface-camera');
    surface.classList.remove('scene-bust','scene-miss');
    void surface.getBoundingClientRect();
    surface.classList.add(kind);
  }
  function showDepth(n) {
    $('depth').textContent=String(n||0).padStart(2,'0');
    $('bit').style.setProperty('--drop',Math.min(65,(n||0)*5)+'px');
  }
  function rowList(node,steps,unit) {
    clean(node);
    for (const [index,step] of Array.from(steps||[]).entries()) {
      const li=el('li');
      li.append(el('strong',(index+1)+'. '+step.name),el('span',amount(step.value)+(unit?' '+unit:'')));
      node.append(li);
    }
  }
  function dayText(day,date) {
    return (day!==null&&day!==undefined?'NO. '+String(day).padStart(2,'0'):'DAILY')+(date?' / '+yearless(date).toUpperCase():'');
  }
  function whyRunEnded(f,last,scene){
    const name=f?.name||f?.guess||'That answer';
    const before=last?.name||'your last answer';
    if(f?.reason==='duplicate')return name+' was already on your list.';
    if(f?.reason==='equal')return name+' and '+before+' are tied.';
    const verb={
      geography:['has less land than','has more land than'],
      money:['is worth less than','is worth more than'],
      arcade:['sold fewer units than','sold more units than'],
      states:['has fewer people than','has more people than'],
      parks:['had fewer visitors than','had more visitors than'],
      basketball:['scored fewer points than','scored more points than'],
      cinema:['earned less than','earned more than'],
      airports:['served fewer passengers than','served more passengers than'],
      animation:['came out before','came out after'],
    }[scene]||['is smaller than','is larger than'];
    return name+' '+verb[f?.reason==='smaller'?0:1]+' '+before+'.';
  }
  function render(opts={}) {
    if(!run||!puzzle)return;
    const round=puzzle.rounds?.[run.round||0]||{};
    const steps=run.steps||[];
    const last=steps.at(-1);
    const unit=round.unit||'';
    archiveMode=run.archive===true;
    const ascending=round.direction==='asc';
    $('edition').textContent=(archiveMode?'ARCHIVE · ':'')+dayText(puzzle.day,puzzle.date);
    $('title').textContent=puzzle.title||'Today’s ladder';
    $('blurb').textContent=puzzle.blurb||'Start big, then keep naming smaller answers.';
    showDepth(run.score);
    applyDiorama(puzzle.scene,run.score,round.size||1,!opts.restore||run.score===0);
    if(run.status==='playing'){
      view('game');
      $('round-num').textContent=round.metric||'Today’s ladder';
      $('round-direction').textContent=' · '+(round.ruleLabel||(ascending?'low to high':'high to low'));
      $('round-title').textContent=round.label||puzzle.title||'Today’s ladder';
      const hint=$('hint'); clean(hint);
      if(last)hint.append((round.nextHint||(ascending?'Go higher than':'Go lower than'))+' ',el('strong',last.name),' ('+amount(last.value)+(unit?' '+unit:'')+').');
      else hint.textContent=round.startHint||(ascending?'Start at the low end. Keep going higher.':'Start at the high end. Keep going lower.');
      clean($('steps'));
      for(let j=0;j<Math.min(round.size||8,14);j++)$('steps').append(el('span',undefined,'step'+(j<run.score?' done':j===run.score?' current':'')));
      const trail=$('trail'); clean(trail);
      for(const step of steps)trail.append(el('li',step.name));
      $('feedback').textContent=opts.notice||'';
      if(opts.refocus) $('guess').focus({preventScroll:true});
      window.dispatchEvent(new Event('ladder:fit-keyboard'));
      return;
    }
    view('result');
    const f=run.failure;
    $('result-title').textContent=scoreText(run.score||0);
    $('result-desc').hidden=run.status==='stopped'&&!archiveMode;
    if(run.status==='bust'){
      $('result-desc').textContent=whyRunEnded(f,last,puzzle.scene);
    } else if(run.status==='complete'){
      $('result-desc').textContent='You made it to the end of this ladder.';
    } else {
      $('result-desc').textContent=archiveMode?'Your practice score is saved.':'Your score is saved. A new ladder opens at midnight Pacific.';
    }
    rowList($('records'),steps,unit);
    $('records').hidden=steps.length===0; $('empty-run').hidden=steps.length>0;
    $('archive-run-note').hidden=!archiveMode;
    $('share').hidden=archiveMode;
    if(!archiveMode){refreshResultRanks();showRecommendations();window.LadderArchive?.refresh();}
    else {$('result-comparison').hidden=true;$('best-section').hidden=true;}
    if(opts.refocus)$('result-title').focus({preventScroll:true});
  }
  async function load(){
    view('loading'); $('load-status').textContent='Opening today’s ladder…'; $('retry').hidden=true; $('back-to-daily').hidden=true;
    try {
      const match=location.pathname.match(/^\/s\/([A-Za-z0-9_-]+)\/?$/);
      if(match){
        const s=await request('/api/share/'+encodeURIComponent(match[1]));
        $('edition').textContent=dayText(s.day,s.date);
        $('title').textContent=s.title||'A friend’s ladder';
        $('blurb').textContent='Can you go farther?';
        $('friend-title').textContent=scoreText(s.score,s.scene);
        $('friend-desc').textContent='Play today’s ladder before you look at their answers.';
        if(Array.isArray(s.steps)&&s.steps.length){
          const detail=el('details',undefined,'details');
          detail.append(el('summary','Show their answers (spoilers)'));
          const order=el('ol',undefined,'records'); order.setAttribute('role','list'); rowList(order,s.steps,s.unit||''); detail.append(order);
          $('friend').append(detail);
        }
        showDepth(s.score); applyDiorama(s.scene,s.score,s.puzzle?.rounds?.[0]?.size||1,false); view('friend'); return;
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
      render({notice:value.error||value.notice||'',refocus:true});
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
      stats.append(metric('Today’s best',amount(r.highest)),metric('Average',amount(r.average)));
      if(r.rank)stats.append(metric('Your rank','#'+amount(r.rank)));
      const line=$('comparison-line');
      const ranked=Number.isFinite(r.betterThan);
      const local=r.localRank?'#'+amount(r.localRank)+' in '+r.localLabel+'.':'';
      line.textContent=(ranked?'Ahead of '+amount(r.betterThan)+'% of finishers.':'')+(ranked&&local?' ':'')+local;
      line.hidden=!line.textContent;
      renderLadderDistribution($('score-distribution'),{distribution:r.distribution,score:run.score,count:r.count});
      $('result-comparison').hidden=false;
      const steps=Array.isArray(r.topSequence)?r.topSequence:[];
      $('best-count').textContent=scoreText(r.highest);
      rowList($('best-orders'),steps,puzzle?.rounds?.[0]?.unit||'');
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
  $('advance').addEventListener('click',()=>{
    if(!run?.score&&!window.confirm('Finish with no accepted answers?'))return;
    mutate('/api/advance',{});
  });
  $('retry').addEventListener('click',load);
  $('open-help').addEventListener('click',()=>$('help-dialog').showModal());
  for(const close of document.querySelectorAll('.close-dialog'))close.addEventListener('click',()=>close.closest('dialog').close());
  for(const dialog of document.querySelectorAll('dialog'))dialog.addEventListener('click',ev=>{if(ev.target===dialog){const r=dialog.getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)dialog.close();}});
  $('share').addEventListener('click',shareRun);
  keepSceneWithKeyboard();
  load();
})();
</script><script>
${archive.js}
</script></body></html>`;
