// The printed sky and the theatre's cut edges stay put. The explorer, its trace,
// and each beacon use one arc measured in path length, so the sparks meet the
// nozzle even if a second answer comes in while the explorer is in flight.
const route = 'M150 126 C250 253 459 238 558 82';
const stops = 8;
const interval = 100 / stops;
const firstLight = 4; // Percent of the route. Leave space for the rocket exhaust.
const stars = Array.from({length:stops},(_,i)=>firstLight+i*interval);
const repeat = (n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');

function nightSky() {
  // A repeatable sky on every visit. Group the faint pinholes by ink.
  let seed=1234;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0) / 4294967296);
  const dust=['#7faad0','#a5d5e0','#ffdfa7','#fff5cd'].map((color,i)=>
    `<path stroke="${color}" stroke-width="${1+i*.5}" stroke-linecap="round" opacity="${.6+i*.11}" d="${repeat(140-i*40,()=>`M${Math.floor(random()*720)} ${Math.floor(random()*218)}h.01`)}"/>`).join('');
  const bright=[[30,64,5],[76,144,4],[98,30,8],[217,79,5],[271,21,7],[418,26,4],[495,35,7],[480,128,5],[541,59,4],[633,111,9],[683,34,5]];
  return `<defs>
    <linearGradient id="sp-night" x2="0" y2="1">
      <stop stop-color="#0d1938"/><stop offset=".45" stop-color="#1b3d62"/>
      <stop offset=".82" stop-color="#5186a0"/><stop offset="1" stop-color="#ffd495"/>
    </linearGradient>
    <linearGradient id="sp-dust" x2="1" y2=".35">
      <stop stop-color="#414786" stop-opacity="0"/><stop offset=".55" stop-color="#8092bb" stop-opacity=".68"/>
      <stop offset="1" stop-color="#49638c" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="sp-aura">
      <stop stop-color="#ffe4a6"/><stop offset="1" stop-color="#fbb963" stop-opacity="0"/>
    </radialGradient>
    <path id="sp-star" d="M0-10 Q1-1 8 0 Q1 1 0 10 Q-1 1-8 0 Q-1-1 0-10" fill="#fff1c1"/>
    <filter id="sp-pulp" x="0" y="0" width="100%" height="100%">
      <feTurbulence baseFrequency=".85" numOctaves="3" stitchTiles="stitch"/>
      <feColorMatrix type="saturate" values="0"/>
    </filter>
    <pattern id="sp-grain" width="128" height="128" patternUnits="userSpaceOnUse">
      <path d="M0 0h128v128H0z" filter="url(#sp-pulp)"/>
    </pattern>
  </defs>
  <path d="M0 0H720V260H0Z" fill="url(#sp-night)"/>
  <path fill="url(#sp-dust)" opacity=".32" d="M-20 166Q66 88 147 95Q216 71 242 46Q335 24 397 32L488 16L530-6H688Q593 63 501 66Q439 112 369 103Q251 173 84 161Z"/>
  <path fill="url(#sp-dust)" opacity=".24" d="M-10 182Q96 106 185 102Q353 41 383 57Q446 26 502 31Q557 11 618-10H732L602 38Q552 80 483 79Q374 94 313 146Z"/>
  ${dust}
  ${bright.map(([x,y,r],i)=>`<g transform="translate(${x} ${y}) scale(${r/10})">
    <g class="sp-twinkle" style="animation-delay:-${i*.73}s">
      <circle r="18" fill="url(#sp-aura)" opacity=".36"/><use href="#sp-star"/>
    </g></g>`).join('')}`;
}

function moon(x,y,r,light,dark) {
  return `<g transform="translate(${x} ${y}) scale(${r/24}) rotate(-25)">
    <circle r="24" cy="3.5" fill="#101531" opacity=".7"/>
    <circle r="24" fill="${dark}"/>
    <path fill="${light}" d="M-4-23.67A24 24 0 0 0 -4 23.67Q20 0-4-23.67Z"/>
    <g fill="#0b2142" opacity=".34">
      <ellipse cx="-11" cy="-7" rx="5" ry="5.8"/><ellipse cx="-1" cy="8" rx="3.6" ry="4"/>
      <circle cx="-13" cy="3" r="1.4"/><ellipse cx="13" cy="-1" rx="4" ry="6"/>
      <circle cx="1" cy="-16" r="1.6"/><ellipse cx="10" cy="14" rx="2" ry="2.6"/>
    </g>
    <path d="M-16-6q3 8 9 3m3 13q3 5 6 0" fill="none" stroke="#fff4d2" stroke-width="1.3"/>
    <path fill="#fff5cf" d="M0-24A24 24 0 0 0 -20 13Q-28-14 0-24"/>
  </g>`;
}

// Split the ring at its line of nodes, with the far band behind the globe
// and a curved umbra below the near edge. Each printed band has a cut edge.
function giant() {
  const rings=`<g fill="none">
    <ellipse rx="149" ry="32" stroke="#321e37" stroke-width="10"/>
    <ellipse rx="149" ry="32" stroke="url(#sp-gold)" stroke-width="7"/>
    <ellipse rx="139" ry="29" stroke="#fff0bf" stroke-width="2"/>
    <ellipse rx="128" ry="26" stroke="#f4b270" stroke-width="2"/>
    <ellipse rx="123" ry="24" stroke="#e78351" stroke-width="1.5"/>
    <ellipse rx="160" ry="36" stroke="#ffda93" stroke-width="1.8"/>
  </g>`;
  return `<defs>
    <clipPath id="sp-world"><circle r="78"/></clipPath>
    <clipPath id="sp-front"><rect x="-170" y="0" width="340" height="55"/></clipPath>
    <linearGradient id="sp-gold">
      <stop stop-color="#eaa655"/><stop offset=".26" stop-color="#fff4c2"/>
      <stop offset=".7" stop-color="#ffc472"/><stop offset="1" stop-color="#e48f4c"/>
    </linearGradient>
    <radialGradient id="sp-shade" cx=".27" cy=".23" r=".76">
      <stop stop-color="#ffffc4" stop-opacity=".38"/><stop offset=".5" stop-color="#e4823c" stop-opacity="0"/>
      <stop offset=".85" stop-color="#992737" stop-opacity=".27"/><stop offset="1" stop-color="#421e43" stop-opacity=".58"/>
    </radialGradient>
  </defs>
  <g transform="translate(357 99) rotate(-15)">
    <circle r="155" fill="url(#sp-aura)" opacity=".22"/>
    <g transform="translate(0 3)" opacity=".45"><ellipse rx="150" ry="32" stroke="#17132f" stroke-width="11" fill="none"/></g>
    ${rings}
    <circle cy="5" r="78" fill="#1d1b36" opacity=".69"/>
    <g clip-path="url(#sp-world)">
      <circle r="78" fill="#f7b256"/>
      <path fill="#f48842" d="M-80-65Q-7-44 80-67V1H-80Z"/>
      <path fill="#ffcf77" d="M-80-56Q-8-23 80-54V1H-80Z"/>
      <path fill="#ffea9c" d="M-80-48Q-27-30 18-33T80-48V1H-80Z"/>
      <path fill="#eca053" d="M-80-44C-34-28-10-24 24-28Q57-32 80-41V1H-80Z"/>
      <path fill="#e4773c" d="M-80-32C-33-9-10-26 5-17Q17-11 29-19Q48-24 80-31V1H-80Z"/>
      <path fill="#f9b760" d="M-80-25Q-65-16-27-15T27-14Q58-16 80-24V3H-80Z"/>
      <path d="M-80-11Q-15 7 80-10V80H-80Z" fill="#e46f3d"/>
      <path fill="#ffd889" d="M-80-16Q-45-6-10-7Q19-12 24-7T80-15V-10Q16 5 3-2Q-44 0-80-12Z"/>
      <path fill="#a84738" d="M-80-2Q-30 9 13 6T80-1V80H-80Z"/>
      <path fill="#e98b47" d="M-80 3Q-69 10-28 12Q21 7 29 12T80 6V80H-80Z"/>
      <path fill="#ffe287" d="M-80 12Q-30 28 80 15L80 20Q-48 28-80 15Z"/>
      <path fill="#df613e" d="M-80 29Q-14 51 80 32V80H-80Z"/>
      <path fill="#faa452" d="M-80 41Q-12 54 80 40V80H-80Z"/>
      <path fill="#dc643e" d="M-80 44Q-12 59 80 44V80H-80Z"/>
      <path fill="#feaa62" d="M-80 54Q-32 65 80 56Q24 69-80 56Z"/>
      <path fill="#f6924e" d="M-80 62Q-23 71 80 62V90H-80Z"/>
      <path d="M18-56q10 .2 21-3M-42-43l18 4m-18 14 19 2m39 13 13-2M-35 2h13m-18 49 15 2" stroke="#fff6b6" opacity=".69" fill="none" stroke-width="1.2" stroke-linecap="round"/>
      <circle r="78" fill="url(#sp-shade)"/>
      <path d="M-5-80Q71-45 42 29Q26 68-26 78L90 85V-80Z" fill="#351c46" opacity=".48"/>
      <path d="M-76 21Q-83-65 13-78L-90-92Z" fill="#fff6be"/>
      <path d="M-80 20Q-37 39 80 26V40Q-20 55-80 28Z" fill="#402342" opacity=".62"/>
    </g>
    <g clip-path="url(#sp-front)">${rings}</g>
    <path d="M-47-62A78 78 0 0 0-77 13" fill="none" stroke="#fff6ba" stroke-width="2"/>
    <g transform="translate(-117 20)"><use class="sp-twinkle" href="#sp-star"/></g>
  </g>`;
}

const ridges=`
  <defs>
    <linearGradient id="sp-rock" x2="0" y2="1">
      <stop stop-color="#456184"/><stop offset="1" stop-color="#293655"/>
    </linearGradient>
    <linearGradient id="sp-dome">
      <stop stop-color="#ffebba"/><stop offset=".52" stop-color="#dec9a6"/>
      <stop offset=".54" stop-color="#748ba2"/><stop offset="1" stop-color="#445979"/>
    </linearGradient>
  </defs>
  <path fill="#97b8bf" stroke="#f7e6c2" d="M-2 138l27 7 38 14 20 15 28 3 25 19 44 1 32 14 14-4 52 16 34 4 19 9 60-6 42-14 28-2 42-19 18 4 16-6 32-46 29 9 38-18 23-26 12 3 55-30v188H-2Z"/>
  <path fill="#5a7790" d="M167 197l13 0 32 14 14-4 52 16-50-8-6 6ZM416 226l17-10 28-2 42-19-14 17-23 12zM569 147l29 9 38-18 23-26 12 3-46 51z"/>
  <path fill="url(#sp-rock)" stroke="#cbdbcc" stroke-width="1.5" d="M-4 111Q37 121 67 158L116 178L139 183L181 203L222 223L270 232L312 241L351 242L393 236L440 225L494 219L565 183L600 179L632 151L663 150L699 134L723 128V270H-4Z"/>
  <path fill="#192442" d="M0 119L38 138L62 163L105 180L170 197L113 189L68 194L0 157ZM470 222L535 201L607 172L679 157L720 141V240Z"/>
  <path fill="#7191a1" d="M92 170L137 185L181 196L201 209L169 198L119 187ZM272 227L304 237L245 228ZM429 231L482 214L497 211L450 229Z"/>
  <path fill="#131d38" d="M-1 132Q67 189 122 199L171 205L229 230L302 244L365 253L439 239L472 230L493 228L555 201L613 184L662 167L722 154V268H-1Z"/>
  <path fill="#293755" d="M19 162L91 198L145 207L182 220L239 233L173 226L125 215L84 211ZM501 228L577 201L614 197L687 166L660 191L623 203Z"/>
  <path fill="#476080" d="M16 209l10-16 17-1 12 11 31 10zM96 232l6-9 16 4 5 8zM243 249l17-7 28 9zM436 256l29-10 15-1 3 4zM632 223l18-12 16-1 8 4z"/>
  <path fill="#111730" d="M-2 249L132 245L204 260L527 260L704 216L724 221V270H-2Z"/>
  <path stroke="#6895af" fill="none" d="M204 238l23 4m-96-15 21 3m-78-24 21 2m494 6 31-10m42-8 19-5M566 238l60-16"/>
  <g transform="translate(135 201)" stroke-linejoin="round">
    <path d="M-7 0L0-38L8 2M-2-24L5-11M3-24L-4-12" fill="none" stroke="#0c2136" stroke-width="2"/>
    <path d="M0-38V-42" stroke="#ffe9c2" stroke-width="1.5"/>
    <circle class="sp-twinkle" cy="-42" r="3" fill="#fa6e3e"/>
    <path d="M-25-10L-15-15H-4L2-9V1L-25-2Z" fill="#15253f"/>
    <path d="M-25-10L-15-15H-4L2-9Z" fill="#efa761"/>
    <path stroke="#ffe9a3" stroke-dasharray="4 3" stroke-width="3.5" d="M-19-6H-1"/>
  </g>`;

// Track the explorer with a telescope that pivots on the equatorial mount.
// The rim hides the back of the barrel as the instrument swings upright.
const observatory=`
  <g transform="translate(584 196)" stroke-linejoin="round">
    <path d="M-34 32V0L-18-14H28L35 0V14Z" fill="#162544"/>
    <path d="M-31 10H-14V22L-31 29Z" fill="#d9b488"/>
    <path d="M-31 10H-14V16L-31 19Z" fill="#654c58"/>
    <path d="M-30 8V-2A30 30 0 0 1 30-2V8Z" fill="url(#sp-dome)" stroke="#172942" stroke-width="1.6"/>
    <path d="M-30-3H30M10-29Q18-21 19-3M2-30Q8-19 8-3" stroke="#253654" stroke-width="1.4" fill="none"/>
    <path d="M-23-3Q-22-21-10-29Q-4-32 0-31Q-8-20-7-3Z" fill="#162745"/>
    <g transform="translate(-13 -8)"><g class="sp-barrel">
      <path d="M0-6H-39V6H0Z" fill="url(#sp-dome)" stroke="#17243e" stroke-width="2"/>
      <path d="M-40-5H-3" stroke="#ffe9b4" stroke-width="2"/>
      <path d="M-36-6H-31V6H-36ZM-23-6H-19V6H-23Z" fill="#d66b44"/>
      <path d="M-39-8H-44V8H-39Z" fill="#192942"/>
      <path d="M-44-6V6" stroke="#72d9e9" stroke-width="2"/>
      <circle cx="-44" r="10" fill="url(#sp-aura)" class="sp-lens"/>
    </g></g>
    <path d="M-33 1H33V8H-33Z" fill="#263556"/>
    <path d="M-33 0H33" stroke="#95a4ab" stroke-width="2"/>
    <path d="M-28 5H30" stroke="#ffcf80" stroke-width="3.5" stroke-dasharray="5 4"/>
    <path d="M-45 31L-23 20L-4 16L22 15L33 7L55 0" fill="none" stroke="#718da2" stroke-width="2"/>
  </g>`;

// Ground crew follows the pass. Shoulders and helmet move independently of
// the planted boots; the flag unfurls only on the eighth successful move.
const lookout=`
  <g transform="translate(166 229)" stroke="#111d37" stroke-width="1.6" stroke-linejoin="round">
    <ellipse cy="1" cx="5" rx="15" ry="3" fill="#0b1431"/>
    <path d="M-28 3L-12 1M-35-1L-30-2M-40 5L-32 4" stroke="#547395" stroke-width="2.5" stroke-linecap="round"/>
    <path fill="#ffedc1" d="M-6-10L-7 0L-1 0L0-6L2 0H10L8-3L6-10Z"/>
    <path fill="#db5037" stroke="none" d="M-6-5H-2V-3H-6ZM2-5H7V-3H2Z"/>
    <g>
      <path fill="#849cad" d="M-8-20H-12V-9H-5V-20Z"/>
      <path fill="#ffedc1" d="M-7-19H6V-8H-6Z"/>
      <path d="M-2-10H5" stroke="#677889"/>
      <g transform="translate(5 -15)">
        <g class="sp-hand">
          <path d="M0 0L5 2L9-1" fill="none" stroke-width="6" stroke-linecap="round"/>
          <path d="M0 0L5 2L9-1" fill="none" stroke="#fff1ce" stroke-width="3.5" stroke-linecap="round"/>
          <circle cx="9" cy="-1" r="2.4" fill="#ff7143" stroke-width=".8"/>
        </g>
      </g>
      <g transform="translate(0 -18)">
        <g class="sp-helmet">
          <circle cy="-6" r="9.5" fill="#ffefca"/>
          <ellipse fill="#18203b" cx="3" cy="-7" rx="6.3" ry="5.6"/>
          <path fill="#e78436" d="M-3-8Q0-14 6-11L8-8Q0-8 0-4Z" stroke="none"/>
          <path d="M1-9L3-10" stroke="#ffedcb" stroke-linecap="round"/>
          <circle cx="-7" cy="-6" r="2.4" fill="#738fb0" stroke-width="1"/>
        </g>
      </g>
    </g>
    <g transform="translate(14 -16)"><g class="sp-pole">
      <path d="M0-15V16" stroke="#ffebbb" stroke-width="1.8"/>
      <g class="sp-flag">
        <path d="M0-15L18-12L12-8L18-4L0-6Z" fill="#ff6942"/>
        <path d="M4-12L8-11L5-9Z" fill="#ffefca" stroke="none"/>
      </g>
    </g></g>
  </g>`;

const explorer=`
  <g class="sp-route sp-craft">
    <g class="sp-bank">
      <g transform="translate(-21 0)">
        <g class="sp-exhaust">
          <ellipse cx="-7" rx="27" ry="19" fill="url(#sp-aura)" opacity=".7"/>
          <path fill="#fb7835" d="M0-5Q-7-7-15 0Q-7 7 0 5Z"/>
          <path fill="#fff1a7" d="M0-3Q-6-4-10 0Q-6 3 0 3Z"/>
        </g>
      </g>
      <g stroke="#18213a" stroke-width="1.5" stroke-linejoin="round">
        <path d="M-16-5H-22V5H-16Z" fill="#c8c4af"/>
        <path d="M-17-4Q-23-10-25-17Q-9-15-1-6V6Q-9 15-25 17Q-23 10-17 4Z" fill="#ec5437"/>
        <path d="M-18-6Q9-17 28 0Q9 17-18 6Z" fill="#fff2cb"/>
      </g>
      <path d="M-17 0Q7 8 27 0Q10 15-17 5Z" fill="#9fb4c3"/>
      <path d="M13-8Q22-5 27.7 0Q22 5 13 8Q16 0 13-8Z" fill="#e85537"/>
      <path d="M14 4Q21 3 27 0L20 5L13 8Z" fill="#932e2e"/>
      <circle cx="3" r="6.3" fill="#2a3850"/>
      <circle cx="3" r="4.6" fill="#66adaf"/>
      <path d="M0-1Q1-4 5-3" stroke="white" fill="none" stroke-width="1.7" stroke-linecap="round"/>
      <path d="M-9-2L-22 0L-10 2L-4 0Z" fill="#e85537"/>
      <path d="M-15-6L-15 6" stroke="#c38757" stroke-width="2"/>
    </g>
  </g>`;

function lights(){
  return stars.map((where,i)=>`
    <g class="sp-route" style="offset-distance:${where}%">
      <circle r="3.2" fill="#97bdcf" stroke="#d6e7df" stroke-width="1"/>
      <g class="sp-lit sp-lit-${i}" style="--spark:${(720+i*70)}ms">
        <circle r="18" fill="url(#sp-aura)" opacity=".78"/>
        <use href="#sp-star"/>
      </g>
      <g class="scene-phase phase-${i+1}">
        <g class="sp-response">
          <circle r="15" fill="none" stroke="#ffe6a0" stroke-width="1.5"/>
          <path stroke="#ffe6a0" stroke-width="2.4" d="M0-18V-24M0 18V24M18 0H24M-18 0H-24"/>
        </g>
      </g>
    </g>`).join('');
}

const label='An astronaut watches a little rocket fly beneath a ringed planet. A telescope follows its path.';
const phaseLabels=[label,...stars.map((_,i)=>label+' '+(i+1)+' of 8 stars lit.')];
const backdrop=nightSky()+moon(157,51,23,'#98d8de','#376791')+moon(604,57,12,'#f49759','#a44444')+giant()+ridges;
const svg=`
  ${observatory}
  ${lookout}
  <path d="${route}" fill="none" stroke="#b8deea" stroke-width="1.5" stroke-dasharray="2 5"/>
  <path class="sp-trace" d="${route}" pathLength="100" stroke="#ffd585" fill="none" stroke-width="2.2"/>
  ${lights()}
  <g class="scene-phase phase-0"><circle cx="135" cy="159" r="10" fill="url(#sp-aura)"/></g>
  ${explorer}
  <path d="M0 0H720V260H0Z" fill="url(#sp-grain)" opacity=".3" style="mix-blend-mode:overlay"/>
`;

// Corresponding head and optical tube angles at rest, aimed at the rocket.
const poses=[[-42,9],[-31,4],[-13,0],[-6,-4],[0,-5],[0,-1],[-5,13],[-9,44],[-12,84]];
const positions=poses.map(([helmet,scope],i)=>{
  const stage='#daily-scene[data-score="'+i+'"]';
  const travel=i*interval;
  // Begin the golden line at the first star, ending it just behind the nozzle.
  return `${stage} .sp-craft{offset-distance:${travel}%}
${stage} .sp-helmet{transform:rotate(${helmet}deg)}
${stage} .sp-barrel{transform:rotate(${scope}deg)}
${stage} .sp-trace{stroke-dasharray:0 ${firstLight} ${Math.max(0,travel-firstLight-5)} 100}
${i?stars.slice(0,i).map((_,n)=>stage+' .sp-lit-'+n).join(',')+'{opacity:1}':''}`;
}).join('\n');

const css=`
.sp-route{offset-path:path("${route}");offset-anchor:0px 0px}
.sp-route:not(.sp-craft){offset-rotate:0deg}
.sp-response,.sp-lit,.sp-lens{opacity:0}
#daily-scene:not([data-score="8"]) .sp-pole{display:none}
${positions}
@media (prefers-reduced-motion:no-preference){
  .sp-craft{transition:offset-distance .97s .08s cubic-bezier(.37,.08,.16,1)}
  .sp-trace{transition:stroke-dasharray .97s .08s cubic-bezier(.37,.08,.16,1)}
  .sp-barrel{transition:transform 1.12s .15s cubic-bezier(.42,0,.19,1.035)}
  .sp-helmet{transition:transform 1s .2s ease-in-out}
  .sp-lit{transition:opacity .18s .52s ease-out}
  .sp-twinkle{animation:sp-pulse 4.8s ease-in-out infinite}
  #daily-scene.scene-move .sp-exhaust{animation:sp-thrust 1.13s ease-in-out both}
  #daily-scene.scene-move .sp-bank{animation:sp-angle 1.1s ease-in-out both}
  #daily-scene.scene-move .sp-response{animation:sp-contact .68s .49s ease-out both}
  #daily-scene.scene-move .sp-lens{animation:sp-contact .49s 1s ease-out both}
  #daily-scene.scene-move:is([data-score="1"],[data-score="2"]) .sp-hand{animation:sp-wave 1.37s ease-in-out}
  #daily-scene.scene-move[data-score="8"] .sp-pole{animation:sp-plant .52s ease-in-out both}
  #daily-scene.scene-move[data-score="8"] .sp-flag{animation:sp-unfurled .84s .45s ease-in-out both}
  #daily-scene.scene-move[data-score="8"] .sp-lit{animation:sp-chase .46s var(--spark) ease-in-out}
  @keyframes sp-chase{50%{transform:scale(1.55) rotate(45deg)}}
  @keyframes sp-plant{0%{transform:scaleY(0)}55%{transform:translateY(-5px)}88%{transform:translateY(1px)}}
  @keyframes sp-unfurled{0%{transform:scaleX(0)}60%{transform:scaleX(1.07) skewY(-5deg)}78%{transform:scaleX(.97) skewY(3deg)}}
  @keyframes sp-wave{0%,100%{transform:none}21%,60%{transform:rotate(-69deg)}44%,81%{transform:rotate(-24deg)}}
  @keyframes sp-pulse{0%,100%{opacity:.56}50%{opacity:1}}
  @keyframes sp-thrust{0%,100%{transform:none}9%{transform:scale(.57,.81)}26%{transform:scale(2.1,1.21)}64%{transform:scale(1.6,1.03)}84%{transform:scale(.84,.9)}}
  @keyframes sp-angle{0%,100%{transform:none}12%{transform:rotate(3deg)}47%{transform:rotate(-6deg)}83%{transform:rotate(1.5deg)}}
  @keyframes sp-contact{0%{opacity:0;transform:scale(.24)}23%{opacity:1}100%{opacity:0;transform:scale(1.2)}}
}`;

export default {backdrop,svg,label,phaseLabels,css};
