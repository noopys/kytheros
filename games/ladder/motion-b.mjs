const pine = (x,y,s=1) => `<g transform="translate(${x} ${y}) scale(${s})" stroke-linejoin="round"><ellipse cx="4" cy="1" rx="12" ry="3" fill="#3e5548" opacity=".26"/><path d="M-1-2h4v-14h-4z" fill="#785c42"/><path d="M-13-5l13-27L14-5 2 0z" fill="#59735c" stroke="#53684f" stroke-width=".8"/><path d="M0-32 14-5 2 0z" fill="#8ca475"/><path d="M-9-12 1-25" stroke="#cbd4a7" stroke-opacity=".45" fill="none"/></g>`;
const house = (x,y,front,side,roof) => `<g transform="translate(${x} ${y})" stroke="#6c5848" stroke-width="1" stroke-linejoin="round"><path d="m0 0 19-6 13 4-19 7z" fill="#726050" opacity=".28" stroke="none"/><path d="m0-15 14 4v14L0-1z" fill="${front}"/><path d="m14-11 18-5v13L14 3z" fill="${side}"/><path d="m-2-14 8-12 11 14-3 3z" fill="#b27653"/><path d="m6-26 19-5 10 14-18 5z" fill="${roof}"/><path d="m4-11 4 1v5L4-6z" fill="#f2dfaa" stroke="none"/><path d="m20-10 5-2v5l-5 2z" fill="#617678" stroke="none"/><path d="m28-12 2-1v6l-2 1z" fill="#746552" stroke="none"/></g>`;

const scenes = {
  states: {
    label: 'A miniature paper neighborhood, with a cobalt streetcar crossing the block.',
    svg: `
<g aria-hidden="true">
<path d="m274 127 105-31 102 23-103 30z" fill="#51634f" opacity=".22" transform="translate(7 5)"/>
<path d="m274 123 103-32 98 24-97 30z" fill="#d6cc9e" stroke="#857a5d"/>
<path d="m274 123 104 22v6l-104-23zm104 22 97-30v6l-97 30z" fill="#a2936d"/>
<path d="m281 122 97-29 26 6-96 30zm61 15 96-30 30 8-92 28z" fill="#b5bb8c"/>
<path d="m309 130 97-30 31 8-96 30z" fill="#8f9185"/>
<path d="m315 131 98-29m-82 32 98-30" stroke="#e8dfb7" stroke-width="1" opacity=".7"/>
<path d="m326 133 94-29" stroke="#5c6f66" stroke-width="1"/>
${house(297,120,'#e7ca9d','#dbac78','#c67c56')}
${house(334,110,'#e6dbb3','#c6ba8d','#70868a')}
${house(368,100,'#e6c5a1','#d29c77','#bb7659')}
${house(378,134,'#e8d7ac','#c5b593','#a96857')}
${house(419,121,'#e8cf9b','#c8a36f','#728786')}
${pine(284,122,.56)}${pine(453,116,.53)}${pine(366,139,.59)}
<g class="lmb-streetcar">
<ellipse cx="369" cy="119" rx="24" ry="4" transform="rotate(-17 369 119)" fill="#4c5653" opacity=".39"/>
<path d="m344 118 0-13 34-10 16 4v12l-34 10z" fill="#415b76" stroke="#364957" stroke-width="1.3" stroke-linejoin="round"/>
<path d="m345 105 34-10 15 4-35 10z" fill="#ebdebb" stroke="#56616a" stroke-width="1"/>
<path d="m346 107 11 3v5l-11-3zm15 3 29-9v5l-29 9z" fill="#d6e4cb"/>
<path d="m368 108v6m7-8v6m7-8v6m7-8v6" fill="none" stroke="#364d67" stroke-width="1.2"/>
<path d="m345 114 14 4 34-10" fill="none" stroke="#ddad76" stroke-width="1.3"/>
<path d="m350 119 2 2m15-2 2 1m16-5 2 1" fill="none" stroke="#37434a" stroke-linecap="round" stroke-width="3"/>
</g>

<g class="scene-phase phase-0"><path d="m285 120 0-15m0 1 8-2v5l-8 2z" fill="#dd9262" stroke="#745b44" stroke-width="1"/></g>
<g class="scene-phase phase-1"><g class="lmb-stage"><path d="m402 125 17-5 11 3-17 5z" fill="#a87653"/><path d="m407 122 0-11m17 12v-12m-17 1 17-5 8 3-17 5z" fill="#dbac78" stroke="#765646" stroke-width="1.15"/><path d="m411 121 12-3" stroke="#695747" stroke-width="2" stroke-linecap="round"/></g></g>
<g class="scene-phase phase-2"><g class="lmb-stage"><ellipse cx="446" cy="103" rx="8" ry="2.5" fill="#627b60" opacity=".43"/><path d="m441 102 0-34 6-2v35z" fill="#a9896c" stroke="#6a6452" stroke-width="1"/><path d="m435 78 9-14 10 10-9 9z" fill="#e3bf87" stroke="#7c6957" stroke-width="1"/><path d="m438 74 7-13 11 12-9 2z" fill="#a8624d" stroke="#775241" stroke-width="1"/><circle cx="445" cy="74" r="2.2" fill="#495c69"/></g></g>
</g>`,
    css: `#daily-scene.scene-move .lmb-streetcar{animation:lmb-streetcar 1050ms cubic-bezier(.14,.75,.35,1) both}#daily-scene.scene-move .lmb-stage{animation:lmb-prop 690ms cubic-bezier(.2,.7,.3,1) both}@keyframes lmb-prop{0%{opacity:.22;transform:translateY(5px)}100%{opacity:1;transform:translateY(0)}}@keyframes lmb-streetcar{0%{transform:translate(-35px,10.5px)}72%{transform:translate(2px,-.6px)}100%{transform:translate(0,0)}}`
  },
  parks: {
    label: 'A paper mountain park with a tumbling waterfall and a tiny hiker.',
    svg: `
<g aria-hidden="true">
<ellipse cx="367" cy="145" rx="100" ry="12" fill="#53634d" opacity=".28"/>
<path d="m281 129 79-30 103 21-73 37z" fill="#9aab76" stroke="#637a5f"/>
<path d="m291 121 50-50 27 25 28-38 48 52-53 34z" fill="#86917a" stroke="#60715f" stroke-linejoin="round"/>
<path d="m341 71 7 46 20-21zm55-13 1 56 47-4z" fill="#647f72"/>
<path d="m321 91 20-20 16 15-10-3-6 6-5-3-8 9zm55-6 20-27 22 24-14-4-7 6-6-5z" fill="#eee9cf"/>
<path d="m287 132 55-10 25-16 29-4 5-24 12 24 24 4 12 15-48 20-37 1-25 12z" fill="#807e6f" stroke="#687164" stroke-linejoin="round"/>
<path d="m399 82 8 14v16l10 10 15 4-14 8-16-4-9-12 1-17z" fill="#789eab" stroke="#567d88" stroke-width="1"/>
<path d="m394 99 3 19 13 12 12 1m-20-36 1 23 13 11" stroke="#d0e1d6" stroke-width="2" fill="none" stroke-dasharray="3 4" class="lmb-falls"/>
<path d="m430 126-21 9-15 1 14 7 16-4 19-11z" fill="#a3c1ba" stroke="#6f9c96"/>
<path d="M294 141q31-10 52-10 18 0 27 8l13 8" stroke="#efe0ae" stroke-width="4" fill="none" stroke-linecap="round"/>
${pine(300,132,.85)}${pine(322,123,.68)}${pine(433,111,.78)}${pine(450,122,.91)}${pine(350,156,.58)}${pine(451,144,.57)}
<g class="lmb-hiker">
<ellipse cx="343" cy="134" rx="7" ry="2" fill="#5e634e" opacity=".37"/>
<path d="m343 122 1 7-4 5m4-5 4 4m-4-9 7 2 2 7" fill="none" stroke="#4d5a61" stroke-width="1.6" stroke-linecap="round"/>
<path d="m339 121 4-1 1 7-5 1z" fill="#b96943" stroke="#7b5b49" stroke-width=".6"/><circle cx="344" cy="119" r="2.4" fill="#e8bb84" stroke="#665444" stroke-width=".7"/>
</g>

<g class="scene-phase phase-0"><path d="m292 144 0-10 12-3v7l-12 3" fill="#c28a59" stroke="#775f49" stroke-width=".8"/></g>
<g class="scene-phase phase-1"><g class="lmb-stage"><path d="m315 143 17-5 13 6-18 5z" fill="#6d6454" opacity=".42"/><path d="m316 142 8-17 9 12-6 11z" fill="#dda26b" stroke="#95664b" stroke-width="1"/><path d="m324 125 12-3 10 19-13-4z" fill="#ad7050" stroke="#95664b" stroke-width="1"/><path d="m321 143 4-9 3 8z" fill="#755843"/></g></g>
<g class="scene-phase phase-2"><g class="lmb-stage"><path d="m310 120 32-10 13 5-31 10z" fill="#b78659" stroke="#826449" stroke-width="1"/><path d="m312 121 0-11m10 14v-12m17 8v-12m14 7v-12m-41 7 11 3 30-10" fill="none" stroke="#805c43" stroke-width="1.35" stroke-linecap="round"/><path d="m324 109 2-7 6-1 2 7z" fill="#627d84" stroke="#4e666e" stroke-width="1"/></g></g>
</g>`,
    css: `#daily-scene.scene-move .lmb-falls{animation:lmb-falls 1180ms linear both}#daily-scene.scene-move .lmb-hiker{animation:lmb-hiker 1120ms ease-out both}@keyframes lmb-falls{from{stroke-dashoffset:24}to{stroke-dashoffset:0}}@keyframes lmb-hiker{0%{transform:translate(-27px,5px)}25%{transform:translate(-20px,2px)}48%{transform:translate(-13px,3px)}72%{transform:translate(-6px,0)}100%{transform:translate(0,0)}}`
  },
  lakes: {
    label: 'A folded-paper sailboat gliding across a tiny recessed blue lake.',
    svg: `
<g aria-hidden="true">
<path d="m270 124 45-17 41-10 30 3 21-4 54 15 16 14-28 10-15 14-69 16-74-17z" fill="#cab986" stroke="#82906c" stroke-width="1.1"/>
<path d="m282 124 36-16 36-7 28 3 23-6 49 16 17 9-26 8-16 13-63 15-68-15z" fill="#53747c" stroke="#5f795e" stroke-width="1.4"/>
<path d="m290 127 29-14 36-8 28 5 23-7 45 14 12 6-22 6-15 13-59 13-66-15z" fill="#7fa9ac"/>
<path d="m311 124 30-9h26m33 2 18-3 18 5m-34 14 27-8m-100 12 24 6m22 4 27-6m-74-13 11-3" stroke="#c2d5c0" opacity=".75" stroke-width="1.2" fill="none" stroke-linecap="round"/>
${pine(300,104,.6)}${pine(317,101,.52)}${pine(443,103,.58)}${pine(459,114,.48)}${pine(291,145,.49)}
<g class="lmb-boat">
<path d="m322 141 27-8m-19 11 29-9" fill="none" stroke="#dce9ce" stroke-width="1.3" stroke-linecap="round" stroke-dasharray="4 4" class="lmb-wake"/>
<path d="m349 133 47-12-8 8-29 8z" fill="#9e6247" stroke="#644938" stroke-width="1.3" stroke-linejoin="round"/>
<path d="m352 132 42-11-25 4z" fill="#db8b65"/>
<path d="M370 127v-38" stroke="#735343" stroke-width="1.6"/>
<path d="m370 90 0 31-20 5z" fill="#f9e8bb" stroke="#9e855f" stroke-width="1" stroke-linejoin="round"/>
<path d="m373 94 17 23-17 3z" fill="#d5a879" stroke="#997759" stroke-width="1" stroke-linejoin="round"/>
<path d="m371 88 12-4-12-2z" fill="#ad6546"/>
</g>

<g class="scene-phase phase-0"><path d="m303 132-7 12m11-10-6 12m2-8 12-3" fill="none" stroke="#b9a373" stroke-width="1.8" stroke-linecap="round"/></g>
<g class="scene-phase phase-1"><g class="lmb-stage"><path d="m284 137 0-9 25 5v8l-5-1v-6l-15-3v7z" fill="#9c7657" stroke="#725746" stroke-width=".8"/><path d="m283 128 9-4 25 5-8 4z" fill="#c9a579" stroke="#8d6c4e" stroke-width=".9"/><path d="m290 127 7 2m1-4 7 2m1 0 7 2" stroke="#937253" fill="none" stroke-width=".8"/></g></g>
<g class="scene-phase phase-2"><g class="lmb-stage"><ellipse cx="436" cy="111" rx="14" ry="4" fill="#efe5c4" opacity=".52"/><path d="m427 108 4-29h9l4 29-9 4z" fill="#e5d5aa" stroke="#866c58" stroke-width="1"/><path d="m428 96 14-1 1 5-14 1zm2-9 12-1v5l-12 1z" fill="#b66f53"/><path d="m430 78 6-10 7 10-7 4z" fill="#6f8790" stroke="#5e6970" stroke-width="1"/><path d="m432 80 7 0-3 4z" fill="#f4cf83"/></g></g>
</g>`,
    css: `#daily-scene.scene-move .lmb-boat{animation:lmb-boat 1220ms cubic-bezier(.17,.62,.32,1) both}#daily-scene.scene-move .lmb-wake{animation:lmb-wake 1220ms ease-out both}@keyframes lmb-boat{0%{transform:translate(-27px,7px) rotate(-2deg);transform-origin:371px 126px}43%{transform:translate(-13px,2px) rotate(1.2deg);transform-origin:371px 126px}100%{transform:translate(0,0) rotate(0)}}@keyframes lmb-wake{from{stroke-dashoffset:18;opacity:.35}to{stroke-dashoffset:0;opacity:1}}`
  },
  basketball: {
    label: 'A miniature parquet basketball court where a terracotta ball drops through the hoop.',
    svg: `
<g aria-hidden="true">
<path d="m282 128 104-31 102 28-104 32z" fill="#5c6655" opacity=".32" transform="translate(2 4)"/>
<path d="m282 123 104-31 102 28-104 32z" fill="#cc9d68" stroke="#7d6b53" stroke-width="1.15"/>
<path d="m282 123 102 29v5l-102-29zm102 29 104-32v5l-104 32z" fill="#997552"/>
<path d="m287 125 104-31m-92 35 104-31m-94 34 104-31m-91 34 104-31m-92 34 104-31m-94 34 104-31m-91 34 104-31m-91 35 104-31" stroke="#aa7c53" stroke-width=".7" fill="none"/>
<path d="m291 123 95-28 92 25-94 29zM337 110l94 25m-92-25 15 4-19 6-16-4m121 15-18-4 18-6 24 3" stroke="#f5dfb0" stroke-width="1.15" stroke-linejoin="round" fill="none"/>
<ellipse cx="384" cy="122" rx="16" ry="5" transform="rotate(-16 384 122)" fill="none" stroke="#f5dfb0" stroke-width="1.15"/>
<path d="m306 118 0-21 7-9m146 32V82l-8-8" stroke="#506572" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
<path d="m308 86 13-4v9l-13 4zm135-15 18-5v12l-18 5z" fill="#e7debf" stroke="#586978" stroke-width="1.1" stroke-linejoin="round"/>
<path d="m447 74 9-3v6l-9 3z" fill="none" stroke="#9c704e" stroke-width=".7"/>
<g class="lmb-hoopnet"><path d="m444 82 4 10 6 2 4-13m-12 5 10 5m-8-8 7 9m-1-11-4 12m-5-4 12-5" fill="none" stroke="#f2e6cc" stroke-width=".9"/><ellipse cx="451" cy="82" rx="7" ry="3" fill="none" stroke="#a25037" stroke-width="1.65"/></g>
<ellipse class="lmb-shade" cx="434" cy="130" rx="6" ry="2.5" fill="#6f5741" opacity=".31"/>
<g class="lmb-ball">
<circle cx="434" cy="124" r="5.7" fill="#c4774c" stroke="#714b39" stroke-width="1"/>
<path d="M429 124q5-4 10-1m-5-5q-2 7 1 11m-6-7q2 1 4-3" fill="none" stroke="#774d3f" stroke-width=".75"/>
<path d="m431 121 2-1" stroke="#e5a576" stroke-width=".9" stroke-linecap="round"/>
</g>

<g class="scene-phase phase-0"><path d="m302 129 15-5m-5 8 16-5" stroke="#f0dbad" stroke-width=".8"/></g>
<g class="scene-phase phase-1"><g class="lmb-stage"><path d="m317 115 0-7 25-8 8 2v8l-25 8z" fill="#977253" stroke="#715648" stroke-width=".8"/><path d="m318 108 24-8 8 2-24 8zm-5 4 14-4 8 2-14 5z" fill="#d0a675" stroke="#9e7b58" stroke-width=".7"/><path d="m323 113 23-7" stroke="#e6c99a" stroke-width="1"/></g></g>
<g class="scene-phase phase-2"><g class="lmb-stage"><path d="m328 118v-12m8 13v-15m-9 3 10 0 18-6-11-3z" fill="#536983" stroke="#495971" stroke-width=".9"/><path d="m328 106 9 1 18-6-10-2z" fill="#789399"/><path d="m349 102 3-1m-8 3 3-1" stroke="#ebc987" stroke-width="1.3" stroke-linecap="round"/></g></g>
</g>`,
    css: `#daily-scene.scene-move .lmb-ball{animation:lmb-ball 1200ms linear both}#daily-scene.scene-move .lmb-hoopnet{animation:lmb-hoopnet 1200ms ease-out both;transform-origin:451px 82px}@keyframes lmb-ball{0%{transform:translate(-63px,-13px)}12%{transform:translate(-43px,-53px)}25%{transform:translate(-23px,-76px)}40%{transform:translate(-1px,-73px)}54%{transform:translate(17px,-43px)}70%{transform:translate(16px,-20px)}83%{transform:translate(12px,1px)}91%{transform:translate(6px,-8px)}100%{transform:translate(0,0)}}@keyframes lmb-hoopnet{0%,54%,100%{transform:scaleY(1)}65%{transform:scaleY(1.26)}79%{transform:scaleY(.95)}}`
  }
};

const vignette = (key,old,third,fourth,css) => {
  scenes[key].svg = scenes[key].svg.replace(/<\/g>\s*$/, `
    <g class="scene-phase phase-3">${third}</g>
    <g class="scene-phase phase-4">${fourth}</g>
  </g>`);
  scenes[key].css = scenes[key].css.replace('#daily-scene.scene-move .'+old, '#daily-scene.scene-move:not([data-phase="3"]):not([data-phase="4"]) .'+old)+css;
};
vignette('states','lmb-streetcar',`
  <path d="m413 107v-28l-10-4-9-13 32-8 11 14-15 6v31z" fill="#b88b6c" stroke="#765b4c" stroke-width="1.2" stroke-linejoin="round"/>
  <path d="m394 62 32-8 11 14-31 8z" fill="#d8b78a" stroke="#765b4c" stroke-width="1.2"/>
  <circle cx="415" cy="65" r="11" fill="#f6ead0" stroke="#665343" stroke-width="1.5"/>
  <path d="M415 56v2m0 14v2m-9-9h2m14 0h2" stroke="#a08063" stroke-width="1"/>
  <g class="lmb-clockspin"><path d="m415 58v7l5 2" stroke="#4d687a" stroke-width="1.7" fill="none" stroke-linecap="round"/><circle cx="415" cy="65" r="1.5" fill="#b57050"/></g>
`,`
  <path d="m397 124 49-15 13 4-48 15z" fill="#d6c6a3" stroke="#988669"/>
  <path d="m407 125 2-25 7-3-2 25z" fill="#b49b78" stroke="#766754" stroke-width="1.1"/>
  <path d="m407 100 4-10 7 4-3 7z" fill="#506772" stroke="#435d67"/>
  <g class="lmb-crossarm"><path d="m413 100 45-11 1 5-46 11z" fill="#f5e7c2" stroke="#765b4c"/><path d="m420 98 5-1 3 4-5 1zm11-3 5-1 3 4-5 1zm12-2 5-1 3 4-5 1z" fill="#c57957"/></g>
  <circle cx="413" cy="97" r="2.9" fill="#f4c484" class="lmb-crosslamp"/>
`,`
#daily-scene.scene-move .lmb-clockspin{transform-origin:415px 65px;animation:lmb-clockspin 970ms cubic-bezier(.22,.66,.6,1) both}
#daily-scene.scene-move .lmb-crossarm{transform-origin:414px 101px;animation:lmb-crossarm 1120ms ease-out both}
#daily-scene.scene-move .lmb-crosslamp{animation:lmb-crosslamp 1050ms linear both}
@keyframes lmb-clockspin{0%{transform:rotate(-195deg)}67%{transform:rotate(15deg)}100%{transform:rotate(0)}}
@keyframes lmb-crossarm{0%,23%{transform:rotate(0)}92%,100%{transform:rotate(-70deg)}}
@keyframes lmb-crosslamp{0%,39%,74%,100%{opacity:1}21%,58%,87%{opacity:.25}}
`);
vignette('parks','lmb-hiker',`
  <path d="m304 143 55-17m-50 22 52-17" stroke="#8fadad" stroke-width="1.8" stroke-linecap="round"/>
  <path d="m312 138 46-14 10 3-46 14z" fill="#c3976e" stroke="#87634c"/>
  <path d="m313 138v-9m9 12v-9m36-8v-9m10 12v-9m-55 11 45-14m-36 17 46-14m-47 20 7 2m0-5 7 3m-1-5 7 3m0-5 7 3m0-5 7 3" fill="none" stroke="#815f4b" stroke-width="1.15" stroke-linecap="round"/>
  <g class="lmb-bridgefolk"><path d="m353 116 1 6-4 4m4-4 4 2m-5-7 5 0" stroke="#415569" stroke-width="1.8" stroke-linecap="round" fill="none"/><path d="m349 114 5-1v7h-4z" fill="#b96c50"/><circle cx="353" cy="112" r="2.3" fill="#e9b086" stroke="#674c40" stroke-width=".6"/></g>
`,`
  <path d="m397 132 25-9 15 4-23 12z" fill="#a1a280" stroke="#6d7c63"/>
  <path d="m409 129 10-13 13 10-9 5z" fill="#c6b893" stroke="#807858"/>
  <g class="lmb-birdfly"><path d="m400 112 11 3 12-7-9 15-10 1-10-8z" fill="#bf7558" stroke="#6c5449" stroke-width="1.1"/><path class="lmb-birdflap" d="m407 117-5-14 9-10-2 12 8 9-4 6z" fill="#e4a876" stroke="#a67154" stroke-width=".9"/><path d="m421 109 6 0-5 3z" fill="#dca96e"/><circle cx="421" cy="110" r="1.15" fill="#51463f"/></g>
`,`
#daily-scene.scene-move .lmb-bridgefolk{animation:lmb-bridgefolk 1120ms ease-out both}
#daily-scene.scene-move .lmb-birdfly{animation:lmb-birdfly 1180ms cubic-bezier(.3,.6,.29,.95) both}
#daily-scene.scene-move .lmb-birdflap{transform-origin:411px 116px;animation:lmb-birdflap 1180ms ease-in-out both}
@keyframes lmb-bridgefolk{0%{transform:translate(-33px,10px)}25%{transform:translate(-25px,6px)}53%{transform:translate(-16px,5px)}76%{transform:translate(-8px,0)}100%{transform:translate(0,0)}}
@keyframes lmb-birdfly{0%{transform:translate(8px,6px)}45%{transform:translate(18px,-15px)}100%{transform:translate(58px,-45px)}}
@keyframes lmb-birdflap{0%,42%,73%,100%{transform:rotate(-20deg) scaleY(.48)}22%,58%,87%{transform:rotate(15deg) scaleY(1.16)}}
`);
vignette('lakes','lmb-boat',`
  <path d="m397 143 13-4m4 7 20-6m-3-9 13-4" fill="none" stroke="#dce6ca" stroke-width="1.25" stroke-linecap="round"/>
  <g class="lmb-rowboat"><path d="m390 135 14-9 17-1-10 9-15 4z" fill="#b57754" stroke="#735746" stroke-width="1.2"/><path d="m397 135 8-6 11-2-8 6z" fill="#dbb78c"/><circle cx="407" cy="125" r="2.4" fill="#e2b080" stroke="#685745" stroke-width=".55"/><path d="m406 128 3 4" stroke="#526779" stroke-width="2.1" stroke-linecap="round"/><path class="lmb-rowpaddle" d="m406 131 15 5m-2-1 5 1 2 2-4 1-3-2z" fill="#bc8c64" stroke="#785847" stroke-width="1.2" stroke-linecap="round"/></g>
`,`
  <ellipse cx="435" cy="113" rx="14" ry="4" fill="#dcd9b7" opacity=".63"/>
  <path d="m426 110 5-31h8l6 31-10 5z" fill="#e8d7af" stroke="#87705d" stroke-width="1.2"/>
  <path d="m428 97 14-1 1 5-16 2zm2-10 11-1 1 5-13 2z" fill="#b87156"/>
  <path d="m429 78 6-11 8 10-8 5z" fill="#667e8c" stroke="#556a74" stroke-width="1.1"/>
  <path class="lmb-beam" d="m435 82 64-20 5 15-68 7z" fill="#fff2ae" opacity=".58"/>
  <circle cx="435" cy="83" r="2.8" fill="#f6d581"/>
`,`
#daily-scene.scene-move .lmb-rowboat{animation:lmb-rowboat 1180ms ease-out both}
#daily-scene.scene-move .lmb-rowpaddle{transform-origin:406px 131px;animation:lmb-rowpaddle 1180ms ease-in-out both}
#daily-scene.scene-move .lmb-beam{transform-origin:435px 83px;animation:lmb-beam 1150ms ease-in-out both}
@keyframes lmb-rowboat{0%{transform:translate(-23px,7px)}22%{transform:translate(-18px,5px)}55%{transform:translate(-10px,3px)}71%{transform:translate(-9px,3px)}100%{transform:translate(0,0)}}
@keyframes lmb-rowpaddle{0%,57%,100%{transform:rotate(27deg)}29%,76%{transform:rotate(-27deg)}}
@keyframes lmb-beam{0%{transform:rotate(-44deg) scaleX(.35);opacity:0}55%{transform:rotate(14deg) scaleX(1.1);opacity:.83}100%{transform:rotate(0) scaleX(.83);opacity:.58}}
`);
vignette('basketball','lmb-ball',`
  <ellipse class="lmb-bounce-shadow" cx="374" cy="123" rx="10" ry="3" fill="#674f3f" opacity=".42"/>
  <g class="lmb-dribble"><circle cx="374" cy="114" r="9" fill="#cd8459" stroke="#784d38" stroke-width="1.35"/><path d="M366 113q8 7 16 0m-10-5q7 7 3 15m-7-12q2 3 0 5" stroke="#86523b" stroke-width="1.2" fill="none"/><path d="m369 111 2-2" stroke="#efad75" stroke-width="1.25" stroke-linecap="round"/></g>
`,`
  <g transform="translate(-53 -10)">
  <path d="m417 116v-35m38 33V80" stroke="#4c616e" stroke-width="2.2" stroke-linecap="round"/>
  <path d="m412 82 45-10V52l-45 10z" fill="#536c80" stroke="#3f5666" stroke-width="1.4"/>
  <path d="m415 78 39-8V55l-39 9z" fill="#394e60"/>
  <path d="m419 67 10-2v10l-10 2zm22-5 10-2v10l-10 2z" fill="#ca9e6e"/>
  <path class="lmb-scoreflip" d="m419 66 10-2v9l-10 2zm22-5 10-2v9l-10 2z" fill="#f4daa1" stroke="#a5825d" stroke-width=".8"/>
  <path d="m423 69 2 2 2-4m18-3 2 2 2-4" stroke="#6b6747" stroke-width=".9" stroke-linecap="round" fill="none"/>
  <path class="lmb-scorestar" d="m466 65 1 4 4 1-4 1-1 4-1-4-4-1 4-1z" fill="#f8d495"/></g>
`,`
#daily-scene.scene-move .lmb-dribble{transform-origin:374px 123px;animation:lmb-dribble 1170ms linear both}
#daily-scene.scene-move .lmb-bounce-shadow{transform-origin:374px 123px;animation:lmb-bounce-shadow 1170ms linear both}
#daily-scene.scene-move .lmb-scoreflip{transform-origin:434px 67px;animation:lmb-scoreflip 950ms ease both}
#daily-scene.scene-move .lmb-scorestar{animation:lmb-scorestar 950ms ease-out both}
@keyframes lmb-dribble{0%{transform:translate(-22px,-33px)}26%{transform:translate(-13px,4px) scale(1.17,.83)}50%{transform:translate(-7px,-18px)}69%{transform:translate(-2px,3px) scale(1.12,.88)}86%{transform:translate(0,-7px)}100%{transform:translate(0,0)}}
@keyframes lmb-bounce-shadow{0%,50%,86%{opacity:.26;transform:scale(1.28,.92)}26%,69%,100%{opacity:.5;transform:scale(1,1)}}
@keyframes lmb-scoreflip{0%,25%{transform:scaleY(1);fill:#ae895f}45%{transform:scaleY(.05)}72%,100%{transform:scaleY(1);fill:#f4daa1}}
@keyframes lmb-scorestar{0%,46%{opacity:0}67%{opacity:1}100%{opacity:.42}}
`);

// A two-sided bowl of folding seats, with a maple floor framed by the team colors.
// Its center line passes through (360, 150), coincident with the court at rest.
function arena() {
  const bleachers = (side) => `<g transform="matrix(${side} .315 0 1 360 0)">
    <path d="M0 10H184V91H0Z" fill="#263b50" stroke="#213245" stroke-width="2"/>
    <path d="M0 11H184V17H0Z" fill="#4c697e"/>
    <path d="M0 19H184M0 43H184" stroke="#c88752" stroke-width="2"/>
    <path d="M0 25H184" stroke="#ffe5a1" stroke-width="4" stroke-dasharray="7 7"/>
    ${[0,1,2].map(tier=>`<g transform="translate(0 ${tier*15})">
      <path d="M0 47H184V52H0Z" fill="#466178"/>
      ${Array.from({length:12},(_,i)=>i===3||i===8
        ? `<path d="M${i*15+2} 38h13m-13 6h13m-13 6h13" stroke="#acac9c" stroke-width="2"/>`
        : `<use href="#court-seat" x="${i*15+3}" y="35" fill="${tier===1?'#be6a46':'#964745'}"/>`).join('')}
    </g>`).join('')}
    <path d="M0 83H184V95H0Z" fill="#3d5971" stroke="#243646" stroke-width="1.5"/>
    <path d="M4 86H180" stroke="#e1b17c" stroke-dasharray="26 9" stroke-width="2"/>
  </g>`;
  return `<defs>
    <g id="court-seat" stroke-linejoin="round">
      <path d="M0 3Q0 0 3 0H8Q11 0 11 3V11H0Z" stroke="#593e39"/>
      <path d="M2 2H9M0 9H11" stroke="#f4b980" stroke-width="1.5"/>
    </g>
  </defs>
  <path d="M0 0H720V260H0Z" fill="url(#table)"/>
  <ellipse cx="363" cy="214" rx="171" ry="19" fill="#735435" opacity=".28" filter="url(#soft)"/>
  <g stroke-linejoin="round">
    <path d="M176 149L360 91L544 149V168L360 229L176 168Z" fill="#324c68" stroke="#233448" stroke-width="2"/>
    <path d="M360 206L544 149V168L360 229Z" fill="#243447"/>
    <path d="M176 158L360 217L544 158" fill="none" stroke="#d89557" stroke-width="4"/>
    <path d="M176 149L360 91L544 149L360 209Z" fill="#9e4940" stroke="#21364a" stroke-width="2"/>
    <path d="M188 149L360 95L532 149L360 204Z" fill="#c38a54" stroke="#ffdfaf" stroke-width="2"/>
    ${bleachers(-1)}${bleachers(1)}
    <path d="M344 12L360 7L376 12V53L360 64L344 53Z" fill="#ac5143" stroke="#5c3434" stroke-width="1.5"/>
    <path d="M350 15L360 12L370 15V50L360 57L350 50Z" fill="#2e465e" stroke="#eac483" stroke-width="2"/>
    <path d="M360 22L363 30L371 30L365 36L367 44L360 39L353 44L355 36L349 30L357 30Z" fill="#ffe4a7"/>
  </g>`;
}
const basketball=scenes.basketball;
basketball.backdrop=arena();
basketball.svg=`<g transform="translate(-170 -33) scale(1.38 1.5)">${basketball.svg}</g>`;
basketball.phaseLabels=[
  'A terracotta basketball drops through the hoop in a tiny indoor arena.',
  'A long shot arcs from the bench side of the court and swishes through the net.',
  'A shorter bank shot taps the backboard before dropping into the net.',
  'A basketball dribbles twice on the maple floor at center court.',
  'A scoreboard flips above the court and a little gold star flashes.'
];
basketball.css+=`
#daily-scene[data-scene="basketball"][data-phase="1"].scene-move .lmb-ball{animation-name:lmb-longshot}
#daily-scene[data-scene="basketball"][data-phase="2"].scene-move .lmb-ball{animation-name:lmb-bank}
#daily-scene[data-scene="basketball"]:is([data-phase="3"],[data-phase="4"]) .lmb-hoopnet{animation:none}
#daily-scene[data-scene="basketball"][data-phase="3"] :is(.lmb-ball,.lmb-shade){display:none}
@keyframes lmb-longshot{
  0%{transform:translate(-104px,-6px)}15%{transform:translate(-69px,-59px)}29%{transform:translate(-38px,-80px)}39%{transform:translate(-14px,-78px)}
  54%{transform:translate(17px,-42px)}70%{transform:translate(17px,-14px)}77%{transform:translate(15px,0)}88%{transform:translate(9px,-9px)}100%{transform:none}}
@keyframes lmb-bank{
  0%{transform:translate(-28px,5px)}17%{transform:translate(-12px,-49px)}31%{transform:translate(3px,-61px)}
  40%{transform:translate(11px,-55px)}46%{transform:translate(14px,-58px)}54%{transform:translate(17px,-42px)}
  72%{transform:translate(14px,-19px)}82%{transform:translate(10px,0)}92%{transform:translate(5px,-6px)}100%{transform:none}}
`;

export default scenes;
