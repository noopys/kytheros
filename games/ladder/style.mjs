import font from './fraunces.mjs';
export default `
@font-face{font-family:Fraunces;src:url(data:font/woff2;base64,${font}) format('woff2');font-style:normal;font-weight:100 900;font-display:swap}
:root{
  color-scheme:light;
  --ink:#15263d;--muted:#546172;--paper:#fffcf4;--paper-hi:#fffefa;--line:#dcdad1;--paper-deep:#c3c6c6;--paper-edge:var(--line);
  --rust:#c94021;--rust-deep:#a93319;--moss:#167262;--moss-soft:#e0f2eb;
  --body:-apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;
  --display:Fraunces,Georgia,serif;--round:var(--body);
}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;background:var(--paper);color:var(--ink)}
body{margin:0;font:16px/1.45 var(--body);min-width:280px}
button,input{font:inherit;color:inherit}
button{cursor:pointer;border:0;background:none;padding:0;-webkit-tap-highlight-color:transparent}
a{color:var(--ink);text-underline-offset:3px}
:focus-visible{outline:3px solid #3282ac;outline-offset:4px}
[hidden]{display:none!important}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}
.wrap{width:min(100% - 36px,640px);margin:auto;padding:0 0 44px}
.top,.brand,.icon-btn,.guess-row,.climb-head,.dialog-head{display:flex;align-items:center}
.top{justify-content:space-between;gap:12px;border-bottom:1px solid var(--line);padding:15px 0 13px}
.brand{gap:8px;color:var(--ink);text-decoration:none;font:850 30px/1 var(--display);letter-spacing:-.055em}
.brand svg{width:33px;height:33px}
.edition{font-size:13px;font-weight:550;color:var(--muted);margin-right:auto}
.icon-btn{justify-content:center;min-height:40px;min-width:40px;font-weight:650;font-size:14px;gap:7px}
.icon-btn svg{width:19px;height:19px}
.icon-btn:hover,.quiet:hover{color:var(--rust)}
.head{text-align:center;margin:32px 0 22px}
h1,h2,h3,p,figure{margin:0}
h1{font:730 clamp(28px,6.15vw,43px)/1.08 var(--display);letter-spacing:-.046em;text-wrap:balance}
.order{white-space:nowrap;display:inline-flex;align-items:baseline;gap:.2em}
.order svg{width:.95em;height:.65em;align-self:center;color:var(--rust)}
.byline{font:550 clamp(16px,3vw,20px)/1.35 var(--body);letter-spacing:-.018em;margin-top:9px;color:var(--muted);text-wrap:balance}
.diorama{position:relative;isolation:isolate;overflow:hidden;border-radius:14px;background:#f4ead7;margin:0}
#daily-art{width:100%;height:auto;display:block;aspect-ratio:2.28}
.diorama:after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;box-shadow:inset 0 0 0 1px #15263d13}
.subject{margin:22px 0 18px}
#title{font:740 clamp(24px,4.8vw,31px)/1.16 var(--display);letter-spacing:-.035em;text-wrap:balance}
#blurb,.hint{font-size:15px;line-height:1.42;color:var(--muted);margin-top:5px;text-wrap:pretty}
.hint{color:var(--ink);font-weight:600;font-size:16px;margin:0 0 9px}
.hint strong{color:var(--rust-deep);font-weight:750}
.turn-prompt:has(.turn-clock:not([hidden])){display:flex;align-items:center;gap:12px;margin-bottom:9px}
.turn-prompt:has(.turn-clock:not([hidden])) .hint{flex:1;min-width:0;margin:0}
.turn-clock{position:relative;flex:none;display:grid;place-items:center;width:38px;height:38px;margin-left:auto;color:var(--ink);font:720 14px/1 var(--body);font-variant-numeric:tabular-nums}
.turn-clock svg{position:absolute;inset:0;width:100%;height:100%;fill:none;stroke-width:2.25}
.clock-track{stroke:var(--line)}
#clock-sweep{stroke:var(--moss);stroke-dasharray:100;stroke-linecap:round;transform-origin:50% 50%;transform:rotate(-90deg)}
.turn-clock.is-urgent{color:var(--rust-deep)}
.turn-clock.is-urgent #clock-sweep{stroke:currentColor}
.guess-row{gap:9px}
#guess{flex:1;min-width:0;min-height:54px;border:1.5px solid #919ba5;border-radius:10px;background:var(--paper-hi);padding:11px 15px;line-height:1.25;font-size:18px}
#guess:focus{outline:2px solid var(--ink);outline-offset:-2px}
#guess::placeholder{color:#727c88;opacity:1}
.primary,.minor{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:54px;padding:10px 25px;border-radius:10px;font-size:17px;font-weight:700;text-decoration:none;color:white;background:var(--rust);transition:background .14s}
.primary:hover{background:var(--rust-deep)}
.primary:active{transform:translateY(1px)}
.primary svg{width:20px;height:20px}
.minor{background:var(--paper-hi);color:var(--ink);border:1px solid var(--line)}
button[disabled]{cursor:wait;opacity:.64}
.quiet{font-weight:600;text-decoration:underline;text-underline-offset:3px;font-size:14px;min-height:44px}
.note,.notice{color:var(--muted);font-size:14px;margin-top:12px;text-wrap:pretty}
.notice{font-weight:600;color:var(--rust-deep)}
.notice:empty,#feedback:not(:empty)~.note{display:none}
.loading{padding:55px 0;text-align:center;color:var(--muted)}
#guess-form.miss .guess-row{animation:nudge .3s}
@keyframes nudge{0%,100%{transform:none}25%{transform:translateX(-4px)}55%{transform:translateX(4px)}80%{transform:translateX(-1px)}}
.climb{margin-top:14px}
.climb-head{gap:8px;font-size:14px;color:var(--muted)}
.climb-head strong{color:var(--ink)}
.climb-head .quiet{margin-left:auto}
.ladder{list-style:none;margin:0;padding:0;text-align:left;border-top:1px solid var(--line)}
.rung{display:grid;grid-template-columns:26px minmax(0,1fr) auto;gap:10px;align-items:center;padding:11px 1px;border-bottom:1px solid var(--line);font-variant-numeric:tabular-nums}
.rung-n{font-size:14px;font-weight:650;color:var(--moss)}
.rung-name{font-weight:650;line-height:1.24;overflow-wrap:anywhere}
.rung-val{font-size:14px;color:var(--muted);text-align:right}
.rung.broke .rung-n,.rung.broke .rung-name,.rung.broke .rung-val{color:var(--rust-deep)}
.rung.fresh{animation:accepted .55s ease-out both}
@keyframes accepted{from{background:var(--moss-soft);transform:translateY(-4px)}}
#result,#friend{text-align:center}
body:is([data-view="result"],[data-view="friend"]) .head{display:none}
body:is([data-view="result"],[data-view="friend"]) .diorama{margin-top:20px}
body:is([data-view="result"],[data-view="friend"]) .subject{text-align:center;margin-bottom:8px}
body:is([data-view="result"],[data-view="friend"]) #title{font:650 16px/1.3 var(--body);letter-spacing:0;color:var(--muted)}
#result-title,#friend-title{font:760 clamp(36px,9vw,50px)/1.06 var(--display);letter-spacing:-.045em;margin:4px 0 9px}
#result-title:focus{outline:0}
#result-desc,#friend-desc{max-width:32em;margin:0 auto 18px;color:var(--muted);font-size:15px;text-wrap:pretty}
.share-row .primary{width:min(100%,340px)}
#share-status{color:var(--moss)}
#share-status textarea{display:block;width:100%;height:9em;margin-top:8px;font:inherit}
#all-answers{max-height:55vh;overflow:auto;overscroll-behavior:contain}
#all-answers .rung{grid-template-columns:4ch minmax(0,1fr) auto;content-visibility:auto;contain-intrinsic-size:auto 48px}
#all-answers .picked{background:var(--moss-soft)}
#order-note{margin:0 0 10px}
.comparison,.result-section{margin-top:24px}
.score-grid{display:grid;border-block:1px solid var(--line);padding:13px 0;margin:0;grid-auto-flow:column;grid-auto-columns:1fr}
.score-grid>div+div{border-left:1px solid var(--line)}
.score-grid dt{font-size:13px;font-weight:550;color:var(--muted)}
.score-grid dd{margin:3px 0 0;font:700 24px/1.1 var(--body);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
#comparison-line,#archive-run-note,.foot{color:var(--muted);font-size:14px;margin-top:14px}
.result-section,.fold{text-align:left}
.result-heading,.fold summary{font-size:16px;font-weight:700;padding:8px 0}
.fold{margin-top:10px;border-bottom:1px solid var(--line)}
.fold summary{min-height:46px;cursor:pointer}
.fold summary span{font-weight:500;color:var(--muted);float:right}
.foot{text-align:center;margin-top:24px}
.dialog{max-width:min(100% - 32px,430px);max-height:calc(100% - 40px);border:none;border-radius:18px;background:var(--paper);color:var(--ink);padding:20px 24px 24px}
.dialog::backdrop{background:#0c1d3677}
.dialog-head{justify-content:space-between}
.dialog h2{font:700 26px/1.2 var(--display);letter-spacing:-.04em}
.dialog .icon-btn{font-size:26px}
.how{padding-left:1.2em}
.how li{padding:6px 0 6px 5px}
.how li::marker{font-weight:750;color:var(--rust)}
.how-foot{color:var(--muted);padding-top:16px;border-top:1px solid var(--line);font-size:14px}
@media(max-width:620px){
  .top{gap:10px;padding:10px 0}.edition{font-size:12px}.brand{font-size:26px}.brand svg{width:29px;height:29px}
  .head{margin:22px 0 18px}
  h1{font-size:clamp(26px,9.6vw,43px)}
  .lead{display:block;font-size:.68em;margin-bottom:4px}
  #daily-art{aspect-ratio:2/1}
  .subject{margin:19px 0 16px}
  .primary{padding-inline:19px}
  .icon-btn{font-size:13px}
  .rung{gap:6px;grid-template-columns:21px minmax(0,1fr) auto}
}
@media(max-width:370px){.wrap{width:calc(100% - 26px)}.primary{padding-inline:14px}.edition{font-size:11px}.icon-btn svg{display:none}#guess{font-size:16px;padding-inline:11px}}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
`;
