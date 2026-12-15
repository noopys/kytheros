// The small props are original folded-paper SVG, composited on Ladder's shared plot.
const cinema = {
  label: 'A miniature film camera turning on a velvet-curtained stage',
  svg: `<g stroke-linejoin="round">
    <ellipse cx="367" cy="153" rx="62" ry="11" fill="#5b5035" opacity=".24"/>
    <path d="M321 150l44-13 49 12-43 16z" fill="#d9b681" stroke="#775944" stroke-width="1.2"/>
    <path d="m321 150 50 15v4l-50-15z" fill="#a97552"/>
    <path d="m371 165 43-16v4l-43 16z" fill="#865c48"/>
    <g fill="none" stroke-linecap="round"><path d="m356 108-18 43m22-41 18 44m-19-44 30 34" stroke="#714a36" stroke-width="5"/><path d="m356 108-18 43m22-41 18 44m-19-44 30 34" stroke="#d1925e" stroke-width="2"/></g>
    <path d="m380 88 66-25 5 40-68-2z" class="lm-c-beam" fill="#fff2af" opacity=".62"/>
    <path d="m331 81 37-10 17 8-37 12z" fill="#738594" stroke="#364754" stroke-width="1.5"/>
    <path d="m331 81 17 10v23l-17-10z" fill="#425769" stroke="#364754" stroke-width="1.5"/>
    <path d="m348 91 37-12v24l-37 11z" fill="#293e55" stroke="#364754" stroke-width="1.5"/>
    <path d="m381 87 12-4 11-7v26l-11-3-12 4z" fill="#ad744c" stroke="#604437" stroke-width="1.5"/>
    <ellipse cx="404" cy="89" rx="5" ry="13" fill="#536b7d" stroke="#293545" stroke-width="1.5"/>
    <path d="m356 97 10-3m-10 7 17-5" stroke="#a8b2a8" stroke-width="1.3" stroke-linecap="round"/>
    <g class="lm-c-reel1"><circle cx="343" cy="65" r="16" fill="#d19668" stroke="#6b493c" stroke-width="1.5"/><circle cx="343" cy="65" r="11.3" fill="none" stroke="#edbb83"/><path d="M343 55v5m8 4-4 2m-2 7-2-5m-7 2 4-3m-4-7 4 3" fill="none" stroke="#805440" stroke-linecap="round" stroke-width="3"/><circle cx="343" cy="65" r="2.2" fill="#724c3d"/></g>
    <g class="lm-c-reel2"><circle cx="367" cy="59" r="13" fill="#deb17a" stroke="#6b493c" stroke-width="1.5"/><circle cx="367" cy="59" r="9" fill="none" stroke="#f6d09b"/><path d="M367 51v4m6 4-4 1m-2 7v-4m-7-4 4-1" stroke="#8b624b" stroke-linecap="round" stroke-width="2.6"/><circle cx="367" cy="59" r="1.8" fill="#724c3d"/></g>
  </g>`,
  css: `
#daily-scene[data-scene="cinema"].scene-move .lm-c-reel1{transform-origin:343px 65px;animation:lm-c-crank .94s cubic-bezier(.22,.65,.32,1) both}
#daily-scene[data-scene="cinema"].scene-move .lm-c-reel2{transform-origin:367px 59px;animation:lm-c-crank .94s cubic-bezier(.22,.65,.32,1) reverse both}
#daily-scene[data-scene="cinema"].scene-move .lm-c-beam{animation:lm-c-beam 1.05s linear both}
@keyframes lm-c-crank{from{transform:rotate(0)}to{transform:rotate(360deg)}}
@keyframes lm-c-beam{0%,100%{opacity:.62}10%,42%,73%{opacity:.2}16%,54%,80%{opacity:.84}}`
};
const airports = {
  label: 'A miniature paper airplane lifts off beside an airport terminal',
  svg: `<g stroke-linejoin="round">
    <path d="m281 144 137-55 36 12-140 60z" fill="#717b6e" stroke="#546455" stroke-width="1.5"/>
    <path d="m281 144 33 17v4l-33-17zm33 17 140-60v4l-140 60z" fill="#4e6059"/>
    <path d="m296 146 134-55m-115 67 132-56" fill="none" stroke="#d9d1ab" stroke-width="1.4"/>
    <path d="m305 149 136-55" fill="none" stroke="#f5dab0" stroke-width="2.3" stroke-dasharray="11 8"/>
    <path d="M305 128v-35l13-6v36zm13-5V87l15 4v36z" fill="#676d60" stroke="#4b5b4e" stroke-width="1.3"/>
    <path d="m302 94-3-13 16-7 23 6-4 14-16 4z" fill="#304c65" stroke="#334759" stroke-width="1.6"/>
    <path d="m299 81 16-7 23 6-19 8zm20 7 19-8-1 5-18 8-19-7-1-5z" fill="#78959c"/>
    <path d="m319 90 14-6" stroke="#c9dcce" stroke-width="1.3"/><path d="M319 76V62m0 4 8-2" fill="none" stroke="#4b5149" stroke-width="1.5"/>
    <ellipse class="lm-a-shadow" cx="375" cy="132" rx="34" ry="6" fill="#39483c" opacity=".31"/>
    <g class="lm-a-plane" stroke-linejoin="round" stroke-width="1.5">
      <path d="m337 110 81-29-24 39-22-8-13 14-1-16z" fill="#e7ce99" stroke="#765a43"/>
      <path d="m337 110 81-29-60 29z" fill="#fff0c6" stroke="#a17b56"/>
      <path d="m358 110 60-29-46 31-13 14z" fill="#c28d60" stroke="#8b6648"/>
      <path d="m372 112 46-31-24 39z" fill="#f7e0ab" stroke="#a17b56"/>
      <path d="m385 115 29-31" stroke="#c77c53" stroke-width="2.1"/>
    </g>
  </g>`,
  css: `
#daily-scene[data-scene="airports"].scene-move .lm-a-plane{transform-origin:374px 108px;animation:lm-a-taxi 1.2s cubic-bezier(.31,.04,.25,1) both}
#daily-scene[data-scene="airports"].scene-move .lm-a-shadow{transform-origin:375px 132px;animation:lm-a-shadow 1.2s ease-out both}
@keyframes lm-a-taxi{0%{transform:translate(-38px,21px) rotate(4deg)}36%{transform:translate(-18px,10px)}64%{transform:translate(2px,-9px) rotate(-8deg)}85%{transform:translate(8px,-6px) rotate(-2deg)}100%{transform:none}}
@keyframes lm-a-shadow{0%{transform:translate(-38px,17px)}68%{transform:translate(7px,-2px) scale(.72);opacity:.12}100%{transform:none;opacity:.31}}`
};
const animation = {
  label: 'A clothbound flipbook turns on a lamp-lit animator’s desk',
  svg: `<g stroke-linejoin="round">
    <ellipse cx="369" cy="150" rx="72" ry="12" fill="#63513a" opacity=".22"/>
    <path d="m302 124 65-31 67 20-61 37z" fill="#a4624e" stroke="#754737" stroke-width="1.7"/>
    <path d="m302 124 71 26v8l-71-26zm71 26 61-37v9l-61 36z" fill="#744c44" stroke="#694738" stroke-width="1.3"/>
    <path d="m307 123 60-29 62 20-56 33z" fill="#efe0b7" stroke="#aa8e65" stroke-width="1.4"/>
    <path d="m309 128 64 22 53-29m-115 11 62 22 52-29" fill="none" stroke="#d6ae7d" stroke-width="1.2"/>
    <path d="m308 120 54-26 11 49zm65 23-11-49 64 18z" fill="#fbebc5" stroke="#af9165" stroke-width="1.4"/>
    <path d="M363 99l11 39m-48-18 31 9m-24-13 22 7m27 11 31-19m-30 14 21-12" stroke="#bcab7f" opacity=".84" fill="none" stroke-linecap="round"/>
    <path d="m392 109 2 4 5 1-4 3-1 6-4-4-5 1 3-4-2-4 4 1z" class="lm-f-spark" fill="#d78c50" stroke="#9b6748" stroke-width=".9"/>
    <g class="lm-f-page">
      <path d="M363 96q-9-31 3-60 17 23 32 36-14 36-25 71z" fill="#e5c99e" stroke="#9c7a58" stroke-width="1.6"/>
      <path d="M363 96q-9-31 3-60 20 8 35 31-16 33-28 76z" fill="#ffefc6" stroke="#9c7a58" stroke-width="1.4"/>
      <path d="M366 41q-6 23-1 46m11 41 17-46" fill="none" stroke="#d9bd92" stroke-width="1.1"/>
      <path d="m377 66 3 7 7 1-5 5 1 7-6-3-6 5 1-7-5-3 7-2z" fill="#b77550" stroke="#8b5d46" stroke-width="1"/>
      <path d="m376 96 8-6m-9 13 6-4" stroke="#65838b" stroke-width="1.6" stroke-linecap="round"/>
    </g>
    <path d="M301 144l54-12 3 4-53 14-8-1z" fill="#365470" stroke="#304559" stroke-width="1.1"/><path d="m297 149 8 1-7 3z" fill="#e4c891"/>
  </g>`,
  css: `
#daily-scene[data-scene="animation"].scene-move .lm-f-page{transform-origin:370px 132px;animation:lm-f-page 1.12s ease-in-out both}
#daily-scene[data-scene="animation"].scene-move .lm-f-spark{transform-origin:393px 115px;animation:lm-f-spark 1.12s ease both}
@keyframes lm-f-page{0%,100%{transform:none}19%,50%{transform:skewX(-24deg) scaleY(.84)}33%,66%{transform:skewX(12deg) scaleY(.72)}83%{transform:skewX(-7deg) scaleY(.94)}}
@keyframes lm-f-spark{0%,100%{opacity:1}20%,50%{opacity:.18;transform:scale(.75)}38%,72%{opacity:1;transform:scale(1.24)}}`
};

const phase = (n,svg) => `<g class="scene-phase phase-${n}" stroke-linejoin="round">${svg}</g>`;
const staged = (opening, second, third, css) => ({
  ...opening,
  svg: phase(0,opening.svg) + phase(1,second) + phase(2,third),
  css: opening.css + css
});

const cinemaScenes = staged(cinema,
  `<ellipse cx="367" cy="151" rx="61" ry="10" fill="#57523a" opacity=".24"/>
   <path d="m314 149 65-20 49 11-63 24z" fill="#c79667" stroke="#775944" stroke-width="1.5"/><path d="m314 149 51 15v5l-51-15zm51 15 63-24v5l-63 24z" fill="#986851"/>
   <path d="m324 86 9-4 72-6-1 57-72 16-9-6z" fill="#263c53" stroke="#283542" stroke-width="1.7"/><path d="m323 86 9 8v55l-9-6z" fill="#596a76"/>
   <path d="m332 94 72-16-1 55-71 16z" fill="#344c60" stroke="#29394b" stroke-width="1.4"/>
   <path d="m338 108 59-13m-59 24 59-13m-52 24 16-4m5-1 28-6" fill="none" stroke="#c5ccaa" stroke-width="1.2"/>
   <g class="lm-c-clap"><path d="m330 96-8-13 69-41 10 13z" fill="#34485e" stroke="#303f53" stroke-width="1.4"/><path d="m333 79 7-4 11 8-7 4zm14-8 7-4 12 8-7 4zm15-9 7-4 12 8-7 4zm15-9 7-4 12 8-7 4z" fill="#ebcc9c"/></g>
   <circle cx="332" cy="94" r="4" fill="#c18754" stroke="#7a513d" stroke-width="1.5"/>
   <path d="m408 147 14-5 4 4-14 6z" fill="#c68655"/>`,
  `<ellipse cx="363" cy="151" rx="72" ry="11" fill="#57523a" opacity=".25"/>
   <path d="m308 146 74-19 55 14-73 23z" fill="#a7a375" stroke="#697256" stroke-width="1.5"/>
   <path d="m363 119-3 27m59-33 5 23" stroke="#79583f" stroke-width="3" stroke-linecap="round"/>
   <path d="m346 65 80-13 2 72-81 18z" fill="#986a50" stroke="#63483e" stroke-width="1.5"/>
   <path d="m351 69 71-12 1 63-72 14z" fill="#eed8ab" stroke="#b5956e" stroke-width="1.3"/>
   <path class="lm-c-screen" d="m356 75 60-11 1 50-61 12z" fill="#f9ebc5"/>
   <path class="lm-c-screen-spark" d="m386 76 3 12 10 4-10 6-3 13-4-12-9-3 9-6z" fill="#d59055"/>
   <path d="m315 132 13-5 14 4-12 7zm0 0 15 6v10l-15-5zm15 6 12-7v10l-12 7z" fill="#365469" stroke="#374457" stroke-width="1.4"/>
   <path d="m342 134 20-28 .5 15-20.5 18z" fill="#fff0b7" opacity=".65"/><circle cx="322" cy="128" r="4" fill="#cb955f" stroke="#724d3d"/>`,
  `
#daily-scene[data-scene="cinema"].scene-move .lm-c-clap{transform-origin:332px 94px;animation:lm-c-clap .88s ease-in-out both}
#daily-scene[data-scene="cinema"].scene-move .lm-c-screen{animation:lm-c-beam 1.05s linear both}
#daily-scene[data-scene="cinema"].scene-move .lm-c-screen-spark{transform-origin:385px 93px;animation:lm-film-title 1.15s ease both}
@keyframes lm-c-clap{0%,100%{transform:none}33%{transform:rotate(23deg)}55%{transform:rotate(-19deg)}70%{transform:rotate(5deg)}}
@keyframes lm-film-title{0%{opacity:0;transform:scale(.35)}64%{opacity:1;transform:scale(1.2)}100%{transform:none}}`
);

const airportScenes = staged(airports,
  `<path d="m292 144 103-47 54 17-105 51z" fill="#838a7d" stroke="#626e60" stroke-width="1.4"/>
   <path d="m310 148 103-47m-88 51 103-48" stroke="#ebd8a8" stroke-width="1.4" opacity=".65"/>
   <path d="m383 96 28-12 27 8-26 12z" fill="#d7ae80" stroke="#826044" stroke-width="1.3"/>
   <path d="m383 96 29 8v32l-29-8zm29 8 26-12v32l-26 12z" fill="#aa8165" stroke="#826044" stroke-width="1.3"/>
   <path d="m414 128 23-10v-18l-23 10z" fill="#506475" stroke="#455465" stroke-width="1.3"/>
   <g class="lm-a-tug">
    <ellipse cx="351" cy="145" rx="38" ry="5" fill="#485543" opacity=".3"/>
    <path d="m338 131 29-12 12 5-30 12zm0 0 11 5v12l-11-5zm11 5 30-12v11l-30 13z" fill="#c98854" stroke="#6c5142" stroke-width="1.3"/>
    <path d="m359 123 4-13 10-4 6 6v12l-15 6z" fill="#e7b177" stroke="#805844" stroke-width="1.3"/><path d="m363 114 11-5 3 4-13 5z" fill="#6a8c98"/>
    <path d="m340 138-11 6" fill="none" stroke="#625345" stroke-width="2"/>
    <path d="m308 141 16-7 11 4-16 8zm0 0 11 5v8l-11-4zm11 5 16-8v8l-16 8z" fill="#60788b" stroke="#3d5464" stroke-width="1.3"/>
    <ellipse cx="355" cy="145" rx="3.8" ry="4.7" fill="#46514c"/><ellipse cx="373" cy="138" rx="3.8" ry="4.7" fill="#46514c"/><ellipse cx="326" cy="150" rx="3" ry="3.6" fill="#46514c"/>
    <path d="m334 135 8-3m-24 11 7-4" stroke="#eed0a0" stroke-width="1.25"/>
   </g>`,
  `<path d="m291 146 139-50 31 13-138 53z" fill="#596f79" stroke="#48616b" stroke-width="1.5"/>
   <path d="m291 146 32 16v5l-32-16zm32 16 138-53v5l-138 53z" fill="#3b5361"/>
   <path d="m309 150 138-51" stroke="#c9d2bd" stroke-width="1.35" stroke-dasharray="8 7"/>
   <g class="lm-a-lights" fill="#f3cb84" stroke="#a46d46" stroke-width="1"><circle cx="307" cy="141" r="2.8"/><circle cx="321" cy="136" r="2.8"/><circle cx="336" cy="131" r="2.8"/><circle cx="350" cy="126" r="2.8"/><circle cx="329" cy="156" r="2.8"/><circle cx="344" cy="150" r="2.8"/><circle cx="359" cy="145" r="2.8"/><circle cx="375" cy="139" r="2.8"/></g>
   <path d="m311 124 16-19 16 8-13 22z" fill="#547565" opacity=".75"/>
   <g class="lm-a-arrival" fill="#f5deab" stroke="#a37c57" stroke-width="1.5">
    <path d="m333 77 57-17 13-15 4 1-6 15 26 4 1 4-26 3-18 10-31 10-6-2 20-12-26 4z"/>
    <path d="m369 79 11 7-7 2-20 4-6-2z" fill="#c29263"/>
    <path d="m357 77 29-9" stroke="#c57d53"/><path d="m409 70 12-1" stroke="#688795"/>
   </g>`,
  `
#daily-scene[data-scene="airports"].scene-move .lm-a-tug{animation:lm-a-tug .95s cubic-bezier(.25,.6,.4,1) both}
#daily-scene[data-scene="airports"].scene-move .lm-a-lights{animation:lm-a-lights 1.22s ease both}
#daily-scene[data-scene="airports"].scene-move .lm-a-arrival{transform-origin:386px 77px;animation:lm-a-arrival 1.18s cubic-bezier(.25,.6,.4,1) both}
@keyframes lm-a-tug{from{transform:translate(-28px,13px)}65%{transform:translate(3px,-2px)}to{transform:none}}
@keyframes lm-a-lights{0%,29%{opacity:.35}20%,60%,100%{opacity:1}49%{opacity:.62}}
@keyframes lm-a-arrival{from{transform:translate(31px,-21px) rotate(-10deg)}66%{transform:translate(-8px,11px) rotate(-5deg)}to{transform:none}}`
);

const animationScenes = staged(animation,
  `<ellipse cx="366" cy="155" rx="67" ry="10" fill="#625137" opacity=".25"/>
   <path d="m313 146 73-28 50 19-71 30z" fill="#b88158" stroke="#775742" stroke-width="1.4"/>
   <path d="m313 146 52 21v5l-52-20zm52 21 71-30v6l-71 29z" fill="#855a47"/>
   <path d="m327 133 11-58 65-19 19 57-64 36z" fill="#d4a779" stroke="#805e47" stroke-width="1.5"/>
   <path d="m338 75 65-19 19 57-65 35z" fill="#644d40"/><path d="m344 79 56-17 17 49-56 31z" fill="#f5e4bc" stroke="#a58463" stroke-width="1.4"/>
   <path d="m351 83 45-14 14 40-44 24z" fill="#efdbb0" stroke="#bf9a70" stroke-width="1.2"/>
   <path d="m364 117 12-11 15-7 9 1m-19 15 15-7" fill="none" stroke="#a58265" stroke-width="1.1" stroke-linecap="round"/>
   <path class="lm-f-ink" d="M367 103q10-16 22-15-4 10 8 11-14 8-20 5-6 4-10-1z" fill="#708b87" stroke="#546e6e" stroke-width="1.3"/>
   <g class="lm-f-pencil"><path d="m379 98 27-25 5 6-26 25-9 3z" fill="#be7f54" stroke="#8b5b48" stroke-width="1.3"/><path d="m379 98 6 6-9 3z" fill="#e8c991"/><path d="m376 107 5-2" stroke="#594838" stroke-width="1.4"/></g>
   <ellipse cx="335" cy="147" rx="5" ry="3" fill="#527182"/><ellipse cx="344" cy="151" rx="5" ry="3" fill="#b17651"/>`,
  `<ellipse cx="364" cy="153" rx="63" ry="10" fill="#5f5138" opacity=".27"/>
   <path d="m333 140 28-13 35 8-28 17zm0 0 35 12v6l-35-12zm35 12 28-17v6l-28 17z" fill="#a87853" stroke="#795740" stroke-width="1.4"/>
   <path d="M367 126v18m2-18v18" stroke="#526361" stroke-width="2.2"/>
   <path d="M317 92v31a51 15 0 0 0 102 0V92z" fill="#466579" stroke="#344d60" stroke-width="1.6"/>
   <path d="M318 116q51 27 100 0v10q-51 23-100 0z" fill="#c98b5c" stroke="#765941" stroke-width="1.15"/>
   <ellipse cx="368" cy="92" rx="51" ry="15" fill="#d3a473" stroke="#795643" stroke-width="1.6"/>
   <ellipse cx="368" cy="92" rx="44" ry="11" fill="#34495b" stroke="#9d7959" stroke-width="1.2"/>
   <g class="lm-f-slots" fill="#efe4bc"><path d="M323 103l4 1v14l-4-1zm10 4 4 1v14l-4-1zm11 3 4 1v14l-4-1zm11 2h4v14h-4zm11 1h4v14h-4zm11-1h4v14h-4zm11-1 4-1v14l-4 1zm11-3 4-1v14l-4 1zm11-4 4-1v14l-4 1z"/></g>
   <g class="lm-f-rotor"><ellipse cx="368" cy="91" rx="35" ry="8" stroke="#bf8761" fill="none" stroke-width="2" stroke-dasharray="7 4"/><path d="m340 90 29-1 23-4" fill="none" stroke="#f6d191" stroke-width="1.65" stroke-linecap="round"/></g>
   <path d="m398 140 18 5 5-3" fill="none" stroke="#655241" stroke-width="2"/><circle cx="423" cy="141" r="3" fill="#c68856" stroke="#715540"/>`,
  `
#daily-scene[data-scene="animation"].scene-move .lm-f-pencil{animation:lm-f-draw 1.15s ease both}
#daily-scene[data-scene="animation"].scene-move .lm-f-ink{animation:lm-f-ink 1.15s ease both}
#daily-scene[data-scene="animation"].scene-move .lm-f-slots{animation:lm-f-slots .9s ease-out both}
#daily-scene[data-scene="animation"].scene-move .lm-f-rotor{animation:lm-f-rotor .98s ease-out both}
@keyframes lm-f-draw{0%{transform:translate(-14px,13px)}28%{transform:translate(5px,-6px)}50%{transform:translate(-5px,1px)}68%{transform:translate(4px,-3px)}100%{transform:none}}
@keyframes lm-f-ink{0%{opacity:0}45%{opacity:.5}100%{opacity:1}}
@keyframes lm-f-slots{0%{transform:translate(-5px,-1px);opacity:.35}35%{transform:translate(5px,1px);opacity:.6}63%{transform:translate(-2px,-1px)}100%{transform:none}}
@keyframes lm-f-rotor{from{stroke-dashoffset:32;opacity:.45}to{stroke-dashoffset:0;opacity:1}}`
);

cinemaScenes.phaseLabels = [cinema.label, 'A miniature film clapperboard snaps shut', 'A tiny projector flickers onto a screen between velvet curtains'];
airportScenes.phaseLabels = [airports.label, 'A tiny baggage tug hauls a cart beside the terminal', 'A paper airplane approaches a miniature runway with lights'];
animationScenes.phaseLabels = [animation.label, 'A pencil draws a shape on an animator’s tilted desk', 'A miniature zoetrope spins on a wooden stand'];

function extra(scene, n, label, art, css) {
  scene.svg += phase(n, art);
  scene.css += css;
  scene.phaseLabels.push(label);
}

extra(cinemaScenes,3,'A brass stamp presses a ticket in a miniature cinema booth',
`<ellipse cx="363" cy="155" rx="62" ry="9" fill="#5b5035" opacity=".25"/>
  <path d="m301 142 68-24 57 16-67 31z" fill="#b98257" stroke="#76543e" stroke-width="1.5"/><path d="m301 142 58 23v7l-58-22zm58 23 67-31v7l-67 31z" fill="#8f6049"/>
  <path d="m316 135 33-13q3 6 8 4l13 4q-2 4 4 7l-31 13q-5-4-11-2l-16-5q4-4 0-8z" fill="#f8e8bc" stroke="#a3825e" stroke-width="1.2"/>
  <path d="m322 138 25-10m-19 15 26-10" stroke="#a98b66" stroke-width="1.1" stroke-dasharray="2 2"/>
  <g class="lm-c-ticket"><ellipse cx="345" cy="139" rx="10" ry="4" transform="rotate(-13 345 139)" fill="none" stroke="#a45246" stroke-width="1.6"/><path d="m341 139 3 1 6-3" fill="none" stroke="#a45246" stroke-width="1.3"/></g>
  <g class="lm-c-stamp"><path d="m328 112 17-8 19 6-17 10zm0 0 19 8v8l-19-7zm19 8 17-10v8l-17 10z" fill="#596b77" stroke="#415060" stroke-width="1.2"/>
  <path d="M342 107V92q-10-3-9-10 1-8 12-8 13 0 12 9-1 5-8 9v15q-3 3-7 0z" fill="#d6a166" stroke="#8d6547" stroke-width="1.4"/><path d="M337 82q2-4 8-4" fill="none" stroke="#fae0aa" stroke-width="1.4"/></g>
  <path d="m379 140 15-5 13 4-14 6zm0 0 14 5v5l-14-5z" fill="#677e84" stroke="#4a6267" stroke-width="1.2"/><path d="m383 140 12-4" stroke="#b6bda5" stroke-width="1.2"/>`,
`#daily-scene[data-scene="cinema"].scene-move .lm-c-stamp{animation:lm-c-stamp .96s ease-in-out both}#daily-scene[data-scene="cinema"].scene-move .lm-c-ticket{animation:lm-c-ticket .96s steps(1,end) both}@keyframes lm-c-stamp{0%,100%{transform:none}52%,61%{transform:translateY(13px)}}@keyframes lm-c-ticket{0%{opacity:0}54%,100%{opacity:1}}`);

extra(cinemaScenes,4,'A little film canister opens and a strip of film unfurls',
`<ellipse cx="365" cy="157" rx="56" ry="9" fill="#5b5035" opacity=".25"/>
  <path d="m314 151 52-19 57 13-50 20z" fill="#ccaa76" stroke="#8f7050" stroke-width="1.4"/>
  <path d="M325 123v19a35 11 0 0 0 70 0v-19z" fill="#6e8590" stroke="#435d6a" stroke-width="1.6"/>
  <ellipse cx="360" cy="123" rx="35" ry="11" fill="#435c6c" stroke="#536c78" stroke-width="1.5"/><ellipse cx="360" cy="123" rx="29" ry="8" fill="#273d51"/>
  <path d="M325 137q35 17 70 0" fill="none" stroke="#abc0b1" stroke-width="1.1"/>
  <g class="lm-c-strip"><path d="M356 119q30-18 40-5t18 15l-8 10q-14-1-18-16t-32 6z" fill="#414b54" stroke="#293c4b" stroke-width="1.2"/><path d="M360 119q28-14 35 0t15 14" fill="none" stroke="#e3bd88" stroke-width="2" stroke-dasharray="2 4"/></g>
  <g class="lm-c-lid"><ellipse cx="347" cy="106" rx="29" ry="10" transform="rotate(-19 347 106)" fill="#c3976d" stroke="#795640" stroke-width="1.5"/><ellipse cx="346" cy="104" rx="29" ry="9" transform="rotate(-19 346 104)" fill="#e2be87" stroke="#9e7551" stroke-width="1.3"/><ellipse cx="346" cy="104" rx="23" ry="6" transform="rotate(-19 346 104)" fill="none" stroke="#b98a5b" stroke-width="1.1"/></g>`,
`#daily-scene[data-scene="cinema"].scene-move .lm-c-lid{transform-origin:347px 106px;animation:lm-c-lid 1.11s ease-out both}#daily-scene[data-scene="cinema"].scene-move .lm-c-strip{transform-origin:360px 121px;animation:lm-c-strip 1.11s ease both}@keyframes lm-c-lid{from{transform:translate(13px,15px) rotate(19deg)}65%{transform:translate(-4px,-5px) rotate(-7deg)}to{transform:none}}@keyframes lm-c-strip{0%,24%{transform:scale(.45);opacity:.1}75%{transform:scale(1.08);opacity:1}100%{transform:none}}`);

extra(airportScenes,3,'A small suitcase rounds the bend of the baggage carousel',
`<ellipse cx="365" cy="154" rx="70" ry="11" fill="#526047" opacity=".24"/>
  <path d="m300 140 78-31 58 15-74 40z" fill="#b4a482" stroke="#6b6f5f" stroke-width="1.4"/>
  <path d="M318 134q-8-10 12-16l57-20q21-7 40 7 9 8-11 16l-59 25q-23 7-39-12z" fill="#3f5966" stroke="#4a605d" stroke-width="2"/>
  <path d="M331 128q-1-5 10-8l48-18q12-4 23 2 6 5-6 10l-53 23q-14 4-22-9z" fill="#b9ad82" stroke="#778474" stroke-width="1.2"/>
  <path d="m322 126 7-1m-1 13 8-5m4 12 4-7m13 5-2-7m18 1-2-7m19 0-3-7m20 0-4-6m18-1-7-3m12-6-9 1" fill="none" stroke="#82988d" stroke-width="1.2"/>
  <g class="lm-a-bag"><path d="m367 112 12-5 10 4-12 6zm0 0 10 5v12l-10-4zm10 5 12-6v13l-12 5z" fill="#c98656" stroke="#744f3c" stroke-width="1.35"/><path d="M372 110v-4l5-2 4 2v2m-5 10 10-4" fill="none" stroke="#82533e" stroke-width="1.15"/><path d="m383 116 4-2v4l-4 2z" fill="#fae8ba"/></g>
  <path d="m337 112 6-11 12-5-4 12z" fill="#b9ad82" stroke="#7a806d" stroke-width="1.2"/>`,
`#daily-scene[data-scene="airports"].scene-move .lm-a-bag{transform-origin:378px 120px;animation:lm-a-bag 1.18s cubic-bezier(.25,.5,.4,1) both}@keyframes lm-a-bag{from{transform:translate(-34px,18px) rotate(-12deg)}42%{transform:translate(-23px,10px) rotate(-5deg)}to{transform:none}}`);

extra(airportScenes,4,'A tiny terminal extends its concertina jet bridge to a parked airplane',
`<path d="m295 146 108-48 54 17-102 51z" fill="#7b8a80" stroke="#566c60" stroke-width="1.4"/><path d="m321 150 103-48m-54 59 76-40" stroke="#e2d6ae" stroke-width="1.3" stroke-dasharray="8 5"/>
  <path d="m302 88 53-20 27 10-52 23zm0 0 28 13v38l-28-13zm28 13 52-23v41l-52 20z" fill="#a48768" stroke="#715d4d" stroke-width="1.4"/>
  <path d="m306 97 18 8v16l-18-8zm29 9 42-19v16l-42 18z" fill="#577788" stroke="#4d6370" stroke-width="1.25"/>
  <path d="m307 104 15 6m15 1 39-18m-24 9 v14" stroke="#a8bcb0" stroke-width="1.2"/>
  <g class="lm-a-bridge"><path d="m355 115 34-14 22 8-34 16zm0 0 22 10v9l-22-10zm22 10 34-16v9l-34 16z" fill="#be9a72" stroke="#76614e" stroke-width="1.2"/>
  <path d="m382 126 5-12m1 10 5-13m1 10 5-13m1 11 5-13" fill="none" stroke="#826953" stroke-width="1.35"/><path d="M380 133v13" stroke="#6b6959" stroke-width="2"/></g>
  <path d="m393 139 16-23 30-14 9-1 4 4-7 8-26 12-14 20-5 1 5-17-10 13z" fill="#f6dfaf" stroke="#a58665" stroke-width="1.3"/>
  <path d="m421 119 5 8-6 3-10-3zm21-9 7-4" fill="#d8ab7b" stroke="#a3896b" stroke-width="1.2"/>
  <path d="m418 121 22-11" stroke="#657f88" stroke-width="1.6" stroke-dasharray="2 2"/>`,
`#daily-scene[data-scene="airports"].scene-move .lm-a-bridge{transform-origin:357px 119px;animation:lm-a-bridge 1.2s ease-in-out both}@keyframes lm-a-bridge{0%{transform:scaleX(.42) translateY(-5px)}70%{transform:scaleX(1.06)}100%{transform:none}}`);

extra(animationScenes,3,'An animator toggles a miniature light box beneath a translucent drawing',
`<ellipse cx="365" cy="150" rx="67" ry="11" fill="#5b5035" opacity=".23"/>
  <path d="m312 138 57-21 55 13-54 25zm0 0 58 17v8l-58-17zm58 17 54-25v8l-54 25z" fill="#7b6851" stroke="#685244" stroke-width="1.4"/>
  <path d="m318 129 13-45 57-16 29 47-54 28z" fill="#597584" stroke="#405764" stroke-width="1.5"/>
  <path d="m336 89 50-14 23 39-48 23z" fill="#c3c3a1" stroke="#77877a" stroke-width="1.25"/>
  <path class="lm-f-glow" d="m339 92 45-13 21 34-43 20z" fill="#fff0bb"/>
  <path d="m344 91 40-10 21 34-41 15z" fill="#e9d5ab" opacity=".54" stroke="#a68f6c" stroke-width="1.05"/>
  <path class="lm-f-line" d="M360 118q7-12 18-13 6-7 12-5-2 4-3 9l6 1q-6 9-12 9l-7 5-4-2z" fill="none" stroke="#a56e54" stroke-width="1.5"/>
  <path d="m330 131 11 4" stroke="#6d5041" stroke-width="5" stroke-linecap="round"/><circle class="lm-f-switch" cx="334" cy="132.5" r="2.3" fill="#f1be71"/><path d="m414 127 8-4" stroke="#b8c094" stroke-width="1.6"/>`,
`#daily-scene[data-scene="animation"].scene-move .lm-f-glow{animation:lm-f-switch .95s steps(1,end) both}#daily-scene[data-scene="animation"].scene-move .lm-f-switch{animation:lm-f-switch .95s steps(1,end) both}#daily-scene[data-scene="animation"].scene-move .lm-f-line{stroke-dasharray:55;animation:lm-f-trace 1.18s ease-out both}@keyframes lm-f-switch{0%,26%{opacity:.14}27%,100%{opacity:1}}@keyframes lm-f-trace{0%,27%{stroke-dashoffset:55}100%{stroke-dashoffset:0}}`);

extra(animationScenes,4,'A brush paints a tiny ink stroke beside a bottle and sheets of paper',
`<ellipse cx="368" cy="154" rx="64" ry="10" fill="#5b5035" opacity=".23"/>
  <path d="m303 134 62-24 68 18-63 32zm0 0 67 26v7l-67-26zm67 26 63-32v7l-63 32z" fill="#a97857" stroke="#805b43" stroke-width="1.45"/>
  <path d="m317 133 54-20 46 14-48 23z" fill="#f7e8bd" stroke="#bb956f" stroke-width="1.35"/>
  <path d="m327 133 18-7m-12 10 18-7m15 15 11-5" fill="none" stroke="#c2aa82" stroke-width="1.15"/>
  <path class="lm-f-stroke" d="M357 137q10-12 22-14 2 3 5 4-9 6-19 5-1 5-8 5z" fill="#475d72" stroke="#485b6a" stroke-width="1.15"/>
  <path d="M387 106v13q12 8 23-2v-15z" fill="#536c7f" stroke="#405268" stroke-width="1.3"/><ellipse cx="398" cy="104" rx="11" ry="5" fill="#9ea896" stroke="#4b6474" stroke-width="1.2"/><ellipse cx="398" cy="104" rx="6" ry="2.3" fill="#374a62"/>
  <g class="lm-f-brush"><path d="m379 124 25-26 12-10 2 3-12 12-24 25z" fill="#bb8057" stroke="#805c47" stroke-width="1.2"/><path d="m379 124 6 3-4 5-9 3 4-8z" fill="#6f8a90" stroke="#536c76" stroke-width="1.1"/><path d="m376 129 4 2-8 4z" fill="#384b63"/></g>
  <path d="m409 141 12-6 6 2-12 7z" fill="#d2a46c" stroke="#9a704e"/>`,
`#daily-scene[data-scene="animation"].scene-move .lm-f-brush{transform-origin:398px 109px;animation:lm-f-brush 1.21s ease-in-out both}#daily-scene[data-scene="animation"].scene-move .lm-f-stroke{transform-origin:360px 136px;animation:lm-f-stroke 1.21s ease both}@keyframes lm-f-brush{0%{transform:translate(15px,-24px) rotate(23deg)}46%{transform:translate(-13px,8px) rotate(-8deg)}69%{transform:translate(1px,0)}100%{transform:none}}@keyframes lm-f-stroke{0%,43%{transform:scale(.2);opacity:0}70%{transform:scale(1.02);opacity:1}100%{transform:none}}`);

// A studio stage cut out like a toy theater. The footlights follow the curved apron.
function soundstage() {
  const wing=side=>`<g transform="translate(360 0) scale(${side} 1)">
    <path d="M0 13L174 45V152L0 111Z" fill="#28374b" stroke="#463135" stroke-width="2"/>
    <path d="M0 32L170 62M0 104L142 134" fill="none" stroke="#607082" stroke-width="2"/>
    <path d="M0 12L178 45V71Q156 79 137 63Q111 75 86 52Q60 62 42 43Q20 49 0 33Z" fill="#943e3a" stroke="#652d30" stroke-width="2"/>
    <path d="M0 29Q20 45 42 39Q60 58 86 48Q111 71 137 59Q156 75 172 69" stroke="#e0af61" stroke-width="2" fill="none"/>
    <path d="M0 11L179 44V53L0 20Z" fill="#d69856" stroke="#714136" stroke-width="2"/>
    <path d="M118 44Q114 79 144 101Q126 116 111 142Q120 151 131 145Q141 156 154 151Q162 159 180 154L175 53Z" fill="#a9433e" stroke="#642d31" stroke-width="2"/>
    <path d="M129 47Q130 77 150 101Q135 120 132 144M155 52Q156 76 162 100L157 150M176 54L173 100L178 153" fill="none" stroke="#732d35" stroke-width="7"/>
    <path d="M139 47Q137 74 155 101Q145 121 142 146M165 54L168 100L166 150" fill="none" stroke="#d17151" stroke-width="3"/>
    <path d="M140 95L177 101V109L142 104Z" fill="#ffce79" stroke="#965834" stroke-width="1.5"/>
    <path d="M145 100Q133 102 131 116" stroke="#f2bd6c" stroke-width="2.5" fill="none"/>
    <path d="M131 110L136 121L127 121Z" fill="#efbd71" stroke="#925837"/>
    <path d="M113 78L103 76L93 84L90 73L97 66L114 69Z" fill="#172935" stroke="#e2ab6b" stroke-width="1.4"/>
    <path d="M92 74L96 83L35 153L-12 132Z" fill="url(#film-light)"/>
    <ellipse cx="94" cy="78" rx="3.7" ry="7.5" transform="rotate(-25 94 78)" fill="#ffe9ad"/>
  </g>`;
  return `<defs><linearGradient id="film-light" x1="1" y1="0" x2=".3" y2="1">
    <stop stop-color="#fff0ac" stop-opacity=".48"/><stop offset="1" stop-color="#fff0ac" stop-opacity=".05"/>
  </linearGradient></defs>
  <path d="M0 0H720V260H0Z" fill="url(#table)"/>
  <ellipse cx="360" cy="213" rx="166" ry="21" fill="#65472c" opacity=".27" filter="url(#soft)"/>
  <g stroke-linejoin="round">
    <path d="M180 151Q197 218 360 218T540 151V169Q520 236 360 236T180 169Z" fill="#633737" stroke="#462c31" stroke-width="2"/>
    <path d="M181 163Q202 228 360 228T539 163" fill="none" stroke="#cf8d4c" stroke-width="2"/>
    <path d="M181 151L360 96L539 151Q520 219 360 219T181 151Z" fill="#ae6744" stroke="#633a32" stroke-width="2"/>
    <path d="M191 149L360 102L529 149Q510 211 360 211T191 149Z" fill="#d79d66" stroke="#edc483" stroke-width="2"/>
    <path d="M217 169H503M244 182H476M270 193H450" fill="none" stroke="#bf8458" stroke-width="1.6"/>
    ${wing(-1)}${wing(1)}
    <ellipse cx="360" cy="163" rx="108" ry="32" fill="#fbe5a7" opacity=".58"/>
    ${Array.from({length:13},(_,i)=>{
      const angle=(i-6)*.191;
      return `<g transform="translate(${Math.round(360+164*Math.sin(angle))} ${Math.round(148+66*Math.cos(angle))})">
        <ellipse rx="7.5" ry="3.5" fill="#6c3b31"/><circle cy="-3" r="4" fill="#fff3bb" stroke="#d6934d"/>
      </g>`;
    }).join('')}
    <path d="M360 10L366 22L379 24L369 34L372 46L360 40L348 46L351 34L341 24L354 22Z" fill="#ffc968" stroke="#924c37" stroke-width="2"/>
  </g>`;
}
cinemaScenes.backdrop=soundstage();
cinemaScenes.svg=`<g transform="translate(-75 1) scale(1.19 1.1)">${cinemaScenes.svg}</g>`;

function apron() {
  return `<path d="M0 0H720V260H0Z" fill="url(#table)"/>
  <ellipse cx="360" cy="213" rx="171" ry="20" fill="#694b33" opacity=".28" filter="url(#soft)"/>
  <g stroke-linejoin="round">
    <path d="M175 147L360 80L545 147V166L360 234L175 166Z" fill="#696a64" stroke="#434a47" stroke-width="2"/>
    <path d="M360 213L545 147V166L360 234Z" fill="#474f51"/>
    <path d="M175 147L360 80L545 147L360 213Z" fill="#afb1a2" stroke="#555f59" stroke-width="2"/>
    <path d="M179 156L360 221L541 156" stroke="#d2b67d" fill="none" stroke-width="2"/>
    <!-- Painted taxiways and edge lamps. -->
    <path d="M221 151L357 199L505 147" fill="none" stroke="#737c79" stroke-width="16"/>
    <path d="M221 151L357 199L505 147M390 187Q374 182 384 166M315 184Q301 178 306 162" stroke="#ffdc78" stroke-width="2.2" fill="none"/>
    <path d="M200 150L358 205L519 148" stroke="#fdf6bb" stroke-width="4" stroke-dasharray="4 14" fill="none"/>
    <!-- Terminal with a glazed concourse and control tower. -->
    <g transform="matrix(1 -.35 0 1 201 106)">
      <path d="M0 0H153V36H0Z" fill="#93765b" stroke="#625344" stroke-width="2"/>
      <path d="M0 0L23 -14H176L153 0Z" fill="#f0cf92" stroke="#947052" stroke-width="2"/>
      <path d="M153 0L176 -14V22L153 36Z" fill="#80634e" stroke="#615144" stroke-width="2"/>
      <path d="M3 5H150V25H3Z" fill="#446c7d" stroke="#364758" stroke-width="2"/>
      <path d="M8 11H148" stroke="#91b7b6" stroke-width="6"/>
      <path d="M4 15H149" stroke="#c5b899" stroke-width="20" stroke-dasharray="3 13"/>
      <path d="M2 30H152" stroke="#f1d5a6" stroke-width="4"/>
    </g>
    <g transform="translate(235 69)">
      <path d="M-12 40L-8 -4H8L13 40L0 46Z" fill="#dfbd86" stroke="#725642" stroke-width="1.6"/>
      <path d="M0 1L8 -4L13 40L0 46Z" fill="#94765d"/>
      <path d="M-20 -17L0 -24L21 -16L15 1L0 7L-15 0Z" fill="#547989" stroke="#3c515c" stroke-width="2"/>
      <path d="M-19 -16L0 -9L20 -16M0 -9V6M-10 -13L-8 2M10 -13L8 2" fill="none" stroke="#bdc4ab" stroke-width="2.5"/>
      <path d="M-22 -17L0 -26L22 -17L0 -9Z" fill="#f6d799" stroke="#986043" stroke-width="1.8"/>
      <path d="M0 -17V-40" stroke="#4c5656" stroke-width="2.7"/><circle cy="-40" r="3.5" fill="#bc4b38"/>
    </g>
    <ellipse cx="479" cy="131" rx="17" ry="5" fill="#5d5d4b" opacity=".36"/>
    <path d="M471 130H487M479 130V70" stroke="#4f5d5c" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M479 75L488 68V85Z" fill="none" stroke="#6e5146" stroke-width="1.5"/>
    <path d="M488 68L529 81V90L488 85Z" fill="#be4b37" stroke="#893f31"/>
    <path d="M496 71L504 73V87L496 86ZM512 76L519 78V89L512 88Z" fill="#fff1ce"/>
    <ellipse cx="488" cy="76.5" rx="3.2" ry="8.5" fill="#81372d" stroke="#ffe1bd"/>
  </g>`;
}
airportScenes.backdrop=apron();
airportScenes.svg=`<g transform="translate(-36 7) scale(1.08)">${airportScenes.svg}</g>`;

// Five pinned studies show a complete bounce without spelling out a movie title.
function animationDesk() {
  return `<defs>
    <linearGradient id="ink-lamp" x1="0" y1="0" x2=".4" y2="1">
      <stop stop-color="#fff2a0" stop-opacity=".52"/><stop offset="1" stop-color="#fff1ac" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <path d="M0 0H720V260H0Z" fill="url(#table)"/>
  <ellipse cx="362" cy="208" rx="172" ry="23" fill="#634633" opacity=".29" filter="url(#soft)"/>
  <g stroke-linejoin="round">
    <!-- Desk legs, maple edge, drawer, green cutting mat. -->
    <path d="M193 149L219 156V190L206 194L193 190ZM492 151L519 147V183L506 188L492 184ZM322 191L350 190V227L336 232L322 228Z" fill="#ae704c" stroke="#754635" stroke-width="2"/>
    <path d="M206 158L219 156V190L206 194ZM506 156L519 150V183L506 188ZM336 196H350V227L336 232Z" fill="#714435"/>
    <path d="M179 133L338 174L541 125V153L338 218L179 164Z" fill="#9e6040" stroke="#653d33" stroke-width="2"/>
    <path d="M338 191L541 127V153L338 218Z" fill="#734638"/>
    <path d="M190 148L325 193V208L190 162Z" fill="#bf8357" stroke="#804236" stroke-width="1.5"/>
    <path d="M237 169L277 182" stroke="#643b36" stroke-width="6" stroke-linecap="round"/>
    <path d="M237 167L277 180" stroke="#ecc381" stroke-width="4" stroke-linecap="round"/>
    <path d="M178 133L381 66L542 125L339 194Z" fill="#dda66b" stroke="#894f36" stroke-width="2"/>
    <path d="M179 138L338 193L541 129" fill="none" stroke="#edc584" stroke-width="3"/>
    <path d="M223 135L379 86L502 126L344 181Z" fill="#466f6c" stroke="#744737" stroke-width="2"/>
    <path d="M238 136L380 91L487 126L344 176Z" fill="none" stroke="#adc3a0" stroke-width="2" stroke-dasharray="2 5"/>
    <!-- Corkboard. -->
    <g transform="matrix(1 -.09 0 1 275 39)">
      <path d="M0 0H214V65H0Z" fill="#925538" stroke="#72412c" stroke-width="2"/>
      <path d="M5 5H209V60H5Z" fill="#ba8054" stroke="#e5ab71" stroke-width="2"/>
      ${[0,12,24,12,0].map((y,i)=>`<g transform="translate(${i*40+10} 9) rotate(${[1,-2,3,-3,1][i]} 17 23)">
        <rect x="1" y="2" width="34" height="46" fill="#71402e" opacity=".38"/>
        <rect width="34" height="46" fill="#fff0c6" stroke="#bc8255"/>
        <path d="M4 40H30" stroke="#879887" stroke-width="1.3"/>
        <ellipse cx="17" cy="39" rx="${y===24?10:6}" ry="1.5" fill="#dabc86"/>
        <ellipse cx="17" cy="${10+y}" rx="${y===24?10:6}" ry="${y===24?4:6}" fill="#ca5c46" stroke="#954534"/>
        <circle cx="17" cy="1" r="2.8" fill="#396171"/>
      </g>`).join('')}
    </g>
    <!-- Adjustable lamp with a pool of light on the desktop. -->
    <ellipse cx="222" cy="132" rx="21" ry="7" fill="#71422f" opacity=".35"/>
    <ellipse cx="222" cy="128" rx="19" ry="8" fill="#28565c" stroke="#283f42" stroke-width="2"/>
    <path d="M221 126L199 71L240 39L250 50" fill="none" stroke="#213e44" stroke-width="8"/>
    <path d="M221 126L199 71L240 39L250 50" fill="none" stroke="#6e9892" stroke-width="3"/>
    <g fill="#f6bd6e" stroke="#42443e" stroke-width="2"><circle cx="199" cy="71" r="6"/><circle cx="240" cy="39" r="5"/></g>
    <path d="M241 76L274 52L353 154L251 158Z" fill="url(#ink-lamp)"/>
    <path d="M238 48Q253 30 279 54L239 81Q224 60 238 48Z" fill="#327071" stroke="#27484a" stroke-width="2"/>
    <path d="M237 77L276 51" stroke="#8db3a1" stroke-width="3"/>
    <ellipse cx="259" cy="67" rx="24" ry="5" transform="rotate(-34 259 67)" fill="#ffecad" stroke="#835339" stroke-width="1.5"/>
    <!-- Pencil cup. -->
    <ellipse cx="492" cy="124" rx="19" ry="7" fill="#6b382b" opacity=".35"/>
    <ellipse cx="488" cy="95" rx="16" ry="6" fill="#593c32"/>
    ${['#bc5547','#40878b','#d4953d','#334967'].map((color,i)=>`<g transform="translate(${480+i*6} 105) rotate(${-21+i*15})">
      <rect x="-2.8" y="-34" width="5.6" height="34" fill="${color}" stroke="#563e35"/>
      <path d="M-3-34L0-43L3-34Z" fill="#ffe6b2" stroke="#795544"/>
      <path d="M-1-40L0-44L1-40Z" fill="#45343a"/>
    </g>`).join('')}
    <path d="M472 95Q488 104 504 95L501 123Q488 131 475 123Z" fill="#ab503e" stroke="#753f33" stroke-width="2"/>
    <path d="M474 100Q488 108 502 100M475 119Q488 126 501 119" fill="none" stroke="#edbc74" stroke-width="2"/>
  </g>`;
}
animationScenes.backdrop=animationDesk();
animationScenes.svg=`<g transform="translate(-51 -1) scale(1.11 1.03)">${animationScenes.svg}</g>`;

export default { cinema: cinemaScenes, airports: airportScenes, animation: animationScenes };
