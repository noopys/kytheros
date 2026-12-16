import space from './space.mjs';
import style from './style.mjs';
import {mark} from './identity.mjs';
import distributionChart from './score-distribution.mjs';
import {SCORE_WORDS} from './score-words.mjs';
import {TURN_MS} from './turn-clock.mjs';
import archive from './archive-ui.mjs';
import motionA from './motion-a.mjs';
import motionB from './motion-b.mjs';
import motionC from './motion-c.mjs';

const art = {...motionA,...motionB,...motionC,space};
const phaseCSS=Array.from({length:24},(_,i)=>'#daily-scene[data-phase="'+i+'"] .phase-'+i+'{display:inline}').join('\n');
const motionCSS = Object.values(art).map(scene=>scene.css).join('\n');
const embeddedArt = JSON.stringify(Object.fromEntries(Object.entries(art).map(([id,{svg,label,phaseLabels,backdrop}])=>{
  const found=[...new Set(Array.from(svg.matchAll(/\bphase-(\d+)\b/g),m=>Number(m[1])))].sort((a,b)=>a-b);
  return [id,{svg,label,phaseLabels,backdrop,phases:found}];
}))).replace(/</g,'\\u003c');

export default String.raw`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Ladder | Daily ranking trivia</title>
<meta name="description" content="Name as many things as you can in order. Each day brings a new category and a new way to rank it.">
<meta property="og:title" content="Ladder"><meta property="og:description" content="How many can you name in order? Play a new ranking challenge every day.">
<meta name="theme-color" content="#fffcf4">
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,${encodeURIComponent(mark)}">
<style>
${style}
#daily-scene .scene-phase{display:none}
${phaseCSS}
${motionCSS}
#miniature{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.modeled{background:none;overflow:visible}
.modeled:after{display:none}
.modeled #daily-art,.modeled #daily-art *{visibility:hidden!important}


${archive.css}
${distributionChart.css}

/* On-screen keyboard: keep the stage and the answer field together in one short flow.
   Nothing is moved, cloned, or fixed over the keyboard. */
body.keys-up :is(.top,.head,.subject,.foot,.climb,.note){display:none}
body.keys-up main{padding-top:6px}
body.keys-up #daily-art{height:clamp(32px,calc(var(--keyboard-room,350px) - var(--panel-room,165px)),160px)}
body.keys-up #game{margin-top:8px}
body.keys-up .hint,body.keys-up .notice{font-size:14px;line-height:1.23;margin:6px 0}
body.keys-up #game:has(#feedback:not(:empty)) #hint{display:none}
body.keys-up .typing-rule{display:block}
.typing-rule{display:none;text-align:center;font-size:13px;font-weight:650;line-height:1.2}
body.keys-tight .hint,body.keys-tight .notice,body.keys-tight .typing-rule{font-size:12px}
body.keys-tight #guess,body.keys-tight .primary{min-height:44px;padding-block:7px}
body.keys-tight main{padding-top:3px}
</style><script type="module" src="/miniatures.js"></script></head>
<body><div class="wrap"><header class="top">
<a class="brand" href="/" aria-label="Ladder, today’s game">${mark}Ladder</a>
<span class="edition" id="edition"></span>
<button id="open-help" class="icon-btn" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M9.3 9a2.8 2.8 0 1 1 4.1 2.45c-1 .65-1.4 1.1-1.4 2.2M12 17v.1"/></svg>How to play</button>
</header>
<main>
<header class="head" hidden>
<h1><span class="lead">Rank from</span> <span class="order" id="round-direction"><span id="from"></span><svg viewBox="0 0 44 28" aria-hidden="true"><path d="M2 14h37M27 2l13 12-13 12" fill="none" stroke="currentColor" stroke-width="4.4" stroke-linejoin="round" stroke-linecap="round"/></svg><span class="sr"> to </span><span id="to"></span></span></h1>
<p class="byline">by <span id="round-num"></span></p>
</header>
<figure class="diorama" hidden>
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
</svg><canvas id="miniature" aria-hidden="true"></canvas></figure>
<section class="subject" hidden><h2 id="title"></h2><p id="blurb"></p></section>
<section class="card loading" id="loading"><p id="load-status" role="status">Setting up today’s ladder…</p><button id="retry" class="minor" type="button" hidden>Try again</button><a class="minor" id="back-to-daily" href="/" hidden>Play today’s ladder</a></section>
<section class="card" id="game" hidden aria-label="Your turn">
<p class="typing-rule" id="typing-rule"></p>
<div class="turn-prompt"><p class="hint" id="hint"></p>
<div id="turn-clock" class="turn-clock" role="timer" aria-live="off" hidden>
<svg viewBox="0 0 36 36" aria-hidden="true"><circle class="clock-track" cx="18" cy="18" r="15"/><circle id="clock-sweep" cx="18" cy="18" r="15" pathLength="100"/></svg>
<span id="clock-seconds" aria-hidden="true"></span><span id="clock-label" class="sr"></span>
</div></div>
<form id="guess-form" autocomplete="off">
<label class="sr" for="guess">Your answer</label>
<div class="guess-row"><input id="guess" name="guess" aria-describedby="round-num round-direction hint feedback" maxlength="120" autocapitalize="words" autocomplete="off" spellcheck="false" enterkeyhint="go" placeholder="Type an answer" required><button type="submit" class="primary" id="submit">Submit</button></div>
</form>
<p class="notice" id="feedback"></p>
<a id="reload-ladder" class="minor" href="/" hidden>Reload today’s game</a>
<p class="note" id="tip">One point per answer. You can skip ahead, but going back or repeating ends your run.</p>
<div class="climb" hidden><div class="climb-head"><strong id="climb-count"></strong><span id="climb-left"></span>
<button id="advance" class="quiet" type="button">Finish</button></div>
<ol id="trail" class="ladder" role="list" aria-label="Your accepted answers, newest first"></ol></div>
</section>
<section class="card" id="result" hidden aria-labelledby="result-title">

<h2 id="result-title" tabindex="-1" aria-describedby="result-desc"></h2>
<p id="result-desc" hidden></p>
<div class="share-row"><button id="share" class="primary" type="button"><span id="share-label">Share result</span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 12.5V3M6 6.5 10 3l4 3.5M4.5 10v5.5h11V10" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><p class="notice" id="share-status" role="status"></p></div>
<div class="comparison" id="result-comparison" hidden><dl class="score-grid" id="result-stats"></dl><p id="comparison-line" hidden></p><div id="score-distribution" hidden></div></div>
<section class="result-section" aria-labelledby="records-title"><h3 class="result-heading" id="records-title">Your ladder</h3><ol class="ladder" id="records" role="list" aria-label="Your answers, newest first"></ol><p id="empty-run" hidden>No accepted answers this time.</p></section>
<details class="fold" id="full-order"><summary id="order-label">Full order</summary>
<p class="note" id="order-note"></p><ol class="ladder" id="all-answers"></ol></details>
<details class="fold" id="best-section" hidden><summary id="best-title">Today’s best ladder <span id="best-count"></span></summary><ol class="ladder" id="best-orders" role="list" aria-label="Today’s best ladder, top answer first"></ol><p id="best-empty" hidden>No accepted answers yet.</p></details>
${archive.resultButton}
<p id="archive-run-note" hidden>Archive games don’t count toward today’s ranks. <a href="/">Back to today’s ladder</a></p>
<section id="more-games" class="more-games" hidden aria-label="More daily games"></section>
</section>
<section class="card" id="friend" hidden aria-labelledby="friend-title"><span class="result-kicker">Your friend scored</span><h2 id="friend-title"></h2><p id="friend-desc"></p><a class="primary" href="/">Play today’s ladder</a></section>
<p class="foot" id="foot"></p>
<p class="sr" id="play-announce" role="status" aria-atomic="true"></p>
</main></div>
<dialog id="help-dialog" class="dialog" aria-labelledby="help-title"><div class="dialog-head"><h2 id="help-title">How to play</h2><button class="icon-btn close-dialog" type="button" aria-label="Close instructions">×</button></div>
<ol class="how"><li id="help-prompt">Type one name at a time in the order shown.</li><li>Each correct name earns one point. You can skip ahead, but you can’t come back for skipped points.</li><li>Going the wrong way or repeating a name ends the game. You keep your points. Ties and unrecognized names are free retries.</li><li id="clock-help" hidden>No clock on your first answer. Then you have 15 seconds after each accepted answer. A retry doesn’t reset the clock.</li></ol>
<p class="how-foot">Choose Finish when you’re out of ideas. A new category opens at midnight Pacific.</p></dialog>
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
  const descriptions={
    geography:'An atlas globe, orbiting propeller plane and compass',
    money:'A vault with a brass dial, sliding locks and stacked coins',
    space:'An orrery with enameled planets on geared brass arms',
    arcade:'A miniature game room with a working driving game on a CRT',
    states:'A commuter train on an elevated railway',
    parks:'An eagle gliding over a forest lookout',
    lakes:'A freighter passing a lighthouse',
    basketball:'A basketball bouncing through a hoop',
    airports:'An airliner at a runway',
    cinema:'A brass film projector and a tiny theater',
    animation:'A flipbook on an animator’s desk'
  };
  const themeArt = ${embeddedArt};
  const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let activeTheme, renderedRung, motionTimer;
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
    stage.dataset.rung=stage.dataset.score=String(score);
    const phases=theme.phases?.length?theme.phases:[0];
    const later=phases.slice(1);
    const phase=score===0||!later.length?phases[0]:later[(score-1)%later.length];
    stage.dataset.phase=String(phase);
    $('daily-art').setAttribute('aria-label',descriptions[key]||theme.label||'A miniature folded-paper scene');
    clearTimeout(motionTimer);
    stage.classList.remove('scene-move');
    if(!animate||reduced()||isNew)return;
    void stage.getBoundingClientRect();
    stage.classList.add('scene-move');
    motionTimer=setTimeout(()=>stage.classList.remove('scene-move'),1800);
  }
  const clean = (node) => node.replaceChildren();
  const el = (tag,value,cls) => { const a=document.createElement(tag); if(value!==undefined)a.textContent=value; if(cls)a.className=cls; return a; };
  const amount = (n) => Number.isFinite(Number(n)) && n!==null && n!=='' ? nf.format(Number(n)) : '—';
  // Scores use tenths, but sales figures use hundredths and release years are ungrouped.
  const metricNumber = new Intl.NumberFormat('en-US',{maximumFractionDigits:2});
  const rungValue = (value,unit) => unit?metricNumber.format(value)+' '+unit:String(value);
  const previewPath=location.pathname.match(/^\/preview(?:[1-9]\d*)?(?=\/?$)/)?.[0];
  const turnMs=${TURN_MS};
  let clockStart,clockFrame=0,clockWake=0,clockBackoff=0;
  function cancelClockTick(){
    cancelAnimationFrame(clockFrame); clearTimeout(clockWake);
    clockFrame=clockWake=0;
  }
  function tickClock(){
    cancelClockTick();
    const dial=$('turn-clock');
    if(run?.status!=='playing'||!clockStart||!run.timed||!run.deadline){
      dial.hidden=true;
      dial.classList.remove('is-urgent');
      return;
    }
    dial.hidden=false;
    const left=Math.max(0,clockStart.left-Math.max(performance.now()-clockStart.monotonic,Date.now()-clockStart.wall));
    const seconds=Math.ceil(left/1000);
    const arc=reduced()?seconds*1000:left;
    $('clock-sweep').style.strokeDashoffset=String(100*(1-Math.min(1,arc/turnMs)));
    if($('clock-seconds').textContent!==String(seconds)){
      $('clock-seconds').textContent=seconds;
      $('clock-label').textContent=seconds+' second'+(seconds===1?'':'s')+' left';
    }
    dial.classList.toggle('is-urgent',seconds<=5);
    if(left===0&&!busy&&performance.now()>=clockBackoff){
      clockBackoff=performance.now()+500;
      void mutate('/api/timeout',{});
      return;
    }
    if(!document.hidden&&!reduced()&&left>0)clockFrame=requestAnimationFrame(tickClock);
    else clockWake=setTimeout(tickClock,left>0?Math.max(25,left-(seconds-1)*1000):250);
  }
  function syncClock(state,elapsed){
    const left=state?.timed&&Number.isFinite(state.deadline)&&Number.isFinite(state.serverNow)
      ?Math.max(0,state.deadline-state.serverNow-Math.min(500,elapsed/2)):null;
    clockStart=left===null?null:{left,monotonic:performance.now(),wall:Date.now()};
  }
  document.addEventListener('visibilitychange',tickClock);
  window.addEventListener('pageshow',tickClock);
  window.addEventListener('online',()=>{clockBackoff=0;tickClock();});
  async function request(path, body) {
    const started=performance.now();
    if(previewPath){
      path=previewPath+path;
      if(body)body.names=run.steps.map(s=>s.name);
    }
    const response=await fetch(path,{cache:'no-store',credentials:'same-origin',...(body===undefined ? {} : {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})});
    let result; try{result=await response.json()}catch{throw new Error('Couldn’t reach the game. Try again.')}
    if(!response.ok && !result.run) throw Object.assign(new Error(result.error||'Couldn’t reach the game. Try again.'),{httpStatus:response.status});
    if(result.run)syncClock(result.run,performance.now()-started);
    return result;
  }
  function view(name) {
    document.body.dataset.view=name;
    for(const section of document.querySelectorAll('.head,.subject,.diorama'))section.hidden=name==='loading';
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
    if(kind==='scene-miss'){
      const form=$('guess-form');
      form.classList.remove('miss');void form.offsetWidth;form.classList.add('miss');
    }
  }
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
  function dayText(day,date,isArchive=false) {
    let when='';
    if(typeof date==='string'){
      const d=new Date(date+'T12:00:00Z');
      if(!Number.isNaN(d.valueOf()))when=d.toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
    }
    const num=day!==null&&day!==undefined?'#'+day:'';
    return [isArchive?'Practice':'',num,when].filter(Boolean).join(' · ')||'Today’s ladder';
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
    return name+' '+verb[f?.reason==='smaller'?0:1]+' '+before+', so your run ended.';
  }
  function untilMidnightPacific(){
    const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).map(p=>[p.type,p.value]));
    const left=86400-((+parts.hour)*3600+(+parts.minute)*60+(+parts.second));
    const h=Math.floor(left/3600),m=Math.floor(left%3600/60);
    return h?h+' h '+m+' min':Math.max(1,m)+' min';
  }
  function tickFoot(){
    if(run&&!previewPath&&!archiveMode&&run.status!=='playing')$('foot').textContent='Next ladder in '+untilMidnightPacific();
  }
  function render(opts={}) {
    if(!run||!puzzle)return;
    const round=puzzle.rounds?.[0]||{};
    const steps=run.steps||[];
    const last=steps.at(-1);
    const unit=round.unit||'';
    archiveMode=run.archive===true;
    const ascending=round.direction==='asc';
    $('edition').textContent=(previewPath?'Preview · ':'')+dayText(puzzle.day,puzzle.date,archiveMode);
    $('title').textContent=puzzle.title||'Today’s ladder';
    $('blurb').textContent=puzzle.blurb||'';
    $('blurb').hidden=run.status!=='playing'||!puzzle.blurb;
    applyDiorama(puzzle.scene,run.score,!!opts.fresh);
    $('clock-help').hidden=!run.timed;
    tickClock();
    if(run.status==='playing'){
      view('game');
      const order=round.ruleLabel||(ascending?'lowest → highest':'highest → lowest');
      const [from,to]=order.split(' → ');
      $('from').textContent=from;
      $('to').textContent=to;
      $('round-num').textContent=round.metric.replace(/^[A-Z]/,c=>c.toLowerCase());
      $('typing-rule').textContent=(round.scope||puzzle.title)+' · '+order;
      $('help-prompt').textContent='Name as many as you can, one at a time. '+round.startHint+' Then go from '+from+' to '+to+' by '+$('round-num').textContent+'.';
      const noun=(Object.hasOwn(scoreWords,puzzle.scene)?scoreWords[puzzle.scene]:null)?.[0];
      $('guess').placeholder=noun?'Type '+(/^[aeiou]/i.test(noun)?'an ':'a ')+noun:'Type an answer';
      const hint=$('hint'); clean(hint);
      if(last)hint.append((round.nextHint||(ascending?'Go higher than':'Go lower than'))+' ',el('strong',last.name),' ('+rungValue(last.value,unit)+').');
      else hint.textContent=round.startHint||(ascending?'Start at the low end.':'Start at the high end.');
      document.querySelector('.climb').hidden=!steps.length;
      $('tip').hidden=!!steps.length;
      $('tip').textContent=run.timed?'First answer untimed. Then you have 15 seconds each.':'One point per answer. You can skip ahead, but going back or repeating ends your run.';
      $('climb-count').textContent=scoreText(run.score||0);
      const left=Number.isFinite(run.remaining)?run.remaining:(steps.length?null:round.maxScore);
      $('climb-left').textContent=Number.isFinite(left)?amount(left)+' still possible':'';
      const trail=$('trail');
      if(steps.length)ladderList(trail,steps,unit,{fresh:opts.fresh});
      $('feedback').textContent=opts.notice||'';
      if(opts.refocus) $('guess').focus({preventScroll:true});
      window.dispatchEvent(new Event('ladder:fit-keyboard'));
      return;
    }
    view('result');
    const f=run.failure;
    $('result-title').textContent=scoreText(run.score||0);
    if(f?.reason==='timeout')$('result-desc').textContent='Time’s up. Your score is saved.';
    else if(run.status==='bust')$('result-desc').textContent=whyRunEnded(f,last,puzzle.scene);
    else if(run.status==='complete')$('result-desc').textContent=run.score===round.maxScore?'Perfect order. You got every possible point.':'Nothing comes after '+last.name+' in this order.';
    else $('result-desc').textContent=previewPath?'Preview finished.':archiveMode?'Your practice score is saved.':'You stopped here, and your score is saved.';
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
    $('share-label').textContent=navigator.share?'Share result':'Copy result & link';
    $('order-label').textContent='Full order · '+amount(round.size)+' '+scoreWords[puzzle.scene][1];
    if(previewPath){
      $('share').closest('.share-row').hidden=true;
      $('full-order').hidden=$('ladder-result-archive').hidden=true;
      $('archive-run-note').hidden=false;
      const again=el('a','Play again');again.href=previewPath;
      const today=el('a','Play today’s ladder');today.href='/';
      $('archive-run-note').replaceChildren(again,' · ',today);
    }
    if(!archiveMode&&!previewPath){refreshResultRanks();showRecommendations();window.LadderArchive?.refresh();tickFoot();}
    else {$('result-comparison').hidden=true;$('best-section').hidden=true;$('foot').textContent='A new ladder every midnight Pacific';}
    if(opts.refocus){if($('help-dialog').open)$('help-dialog').close();$('result-title').focus({preventScroll:true});window.scrollTo(0,0);}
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
        const rule=s.puzzle.rounds[0];
        $('friend-desc').textContent=rule.metric+' · '+rule.ruleLabel;
        if(s.today)document.querySelector('#friend a').textContent='Try the same challenge';
        if(Array.isArray(s.steps)&&s.steps.length){
          const detail=el('details',undefined,'fold');
          detail.append(el('summary','Show their ladder (spoilers)'));
          const order=el('ol',undefined,'ladder'); order.setAttribute('role','list'); ladderList(order,s.steps,s.unit||''); detail.append(order);
          $('friend').append(detail);
        }
        applyDiorama(s.scene,s.score,false); view('friend'); return;
      }
      const query=dayParam===null?'':'?day='+encodeURIComponent(dayParam);
      const state=await request('/api/run'+query);
      puzzle=state.puzzle;
      if(previewPath){
        $('reload-ladder').href=previewPath;
        $('reload-ladder').textContent='Reload preview';
      }
      run=state.run;
      if(previewPath){
        try{
          const saved=JSON.parse(sessionStorage.getItem('preview-'+run.day));
          if(saved?.status==='playing'&&saved.day===run.day)run=saved;
        }catch{}
      }
      if(!run)throw new Error('The ladder couldn’t be started.');
      render({restore:true});
    } catch(err) {
      $('load-status').textContent=err.message||'The daily ladder is unavailable.';
      const locked=(previewPath||dayParam!==null)&&[403,404].includes(err.httpStatus);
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
      if(previewPath)try{sessionStorage.setItem('preview-'+run.day,JSON.stringify(run));}catch{}
      if(!value.error&&path==='/api/guess'&&input.value===submitted&&!composing)input.value='';
      render({notice:value.error||value.notice||'',refocus:path!=='/api/timeout'||run.status!=='playing',fresh:run.score>before});
      if(oldStatus==='playing'&&run.status==='bust')animateSetback('scene-bust');
      if(value.error&&run.status==='playing'){
        if(input.value===submitted&&!composing)input.select();
        if(path==='/api/guess')animateSetback('scene-miss');
        announcement=value.error;
      }else if(run.status==='playing'&&run.score>before){
        announcement='Accepted. '+scoreText(run.score)+'. '+(run.timed?'15 seconds. ':'')+$('hint').textContent;
      }
    } catch (err) {
      const stale=err.httpStatus===409;
      if(path==='/api/timeout')clockBackoff=performance.now()+(stale?60000:2500);
      $('feedback').textContent=err.message||'Your answer wasn’t sent. Try again.';
      announcement=$('feedback').textContent;
      $('reload-ladder').hidden=!stale;
      if(stale)$('reload-ladder').focus({preventScroll:true});
      else if(path!=='/api/timeout')input.focus({preventScroll:true});
    } finally {
      setBusy(false);
      $('play-announce').textContent=announcement;
      tickClock();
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
      line.textContent=(ranked?'You outscored '+amount(r.betterThan)+'% of players today.':'')+(ranked&&local?' ':'')+local;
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
    if(recommendationsStarted||location.hostname!=='ladder.kytheros.app')return;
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
    button.disabled=true;status.textContent='';
    try {
      if(!shareData){
        if(!shareRequest)shareRequest=request('/api/share',{day:run.day}).finally(()=>shareRequest=null);
        shareData=await shareRequest;
      }
      if(!shareData?.url) throw new Error('The share link isn’t ready. Try again.');
      const cleanText=typeof shareData.text==='string'?shareData.text:'Ladder #'+puzzle.day+' · '+run.score+' points';
      status.textContent='';
      if(navigator.share){
        try {await navigator.share({text:cleanText.replace(shareData.url,'').trim(),url:shareData.url});await confirmShare('Result shared.');return;}
        catch(e){if(e.name==='AbortError')return;}
      }
      await copyValue(cleanText.includes(shareData.url)?cleanText:cleanText+'\n'+shareData.url);
      await confirmShare('Result and link copied.');
    }catch(err){
      status.textContent=err.message||'Couldn’t share this result.';
      if(shareData?.text){
        const manual=el('textarea');manual.readOnly=true;manual.value=shareData.text;
        manual.setAttribute('aria-label','Copy your result manually');status.append(manual);manual.select();
      }
    }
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
    if(!run?.score||!window.confirm('Finish with '+scoreText(run.score)+'? You won’t be able to add more.'))return;
    mutate('/api/advance',{});
  });
  $('retry').addEventListener('click',load);
  $('open-help').addEventListener('click',()=>$('help-dialog').showModal());
  for(const close of document.querySelectorAll('.close-dialog'))close.addEventListener('click',()=>close.closest('dialog').close());
  for(const dialog of document.querySelectorAll('dialog'))dialog.addEventListener('click',ev=>{if(ev.target===dialog){const r=dialog.getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)dialog.close();}});
  $('full-order').addEventListener('toggle',async()=>{
    const list=$('all-answers'), note=$('order-note');
    if(!$('full-order').open||list.childElementCount||list.ariaBusy==='true')return;
    list.ariaBusy='true';note.textContent='Loading the full order…';
    try{
      const {rows}=await request('/api/order?day='+run.day+(archiveMode?'&practice=1':''));
      const picked=new Set(run.steps.map(step=>step.name));
      const round=puzzle.rounds[0];
      note.textContent=round.metric+' · '+round.ruleLabel+'. Your answers have a check mark.';
      let rank=0;
      const items=rows.map(({name,value},i)=>{
        if(i===0||value!==rows[i-1].value)rank=i+1;
        const item=el('li',undefined,'rung');
        item.append(el('span',String(rank),'rung-n'),el('span',(picked.has(name)?'✓ ':'')+name,'rung-name'),el('span',rungValue(value,round.unit),'rung-val'));
        if(picked.has(name))item.classList.add('picked');
        return item;
      });
      list.replaceChildren(...items);
    }catch{note.textContent='Couldn’t load the order. Close and reopen to retry.';}
    finally{list.ariaBusy='false';}
  });
  $('share').addEventListener('click',shareRun);
  setInterval(tickFoot,30000);
  keepSceneWithKeyboard();
  load();
})();
</script><script>
${archive.js}
</script></body></html>`;
