// Cut-paper stages. Only the small foreground pieces animate. Store the settled
// pose in the phase selector so a restored run doesn't need to replay a beat.
const repeat = (n, draw) => Array.from({length:n}, (_,i)=>draw(i)).join('');
const gradient = (id, ...colors) => `<linearGradient id="${id}" x2="0" y2="1">${colors.map((color,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${color}"/>`).join('')}</linearGradient>`;
const use = (id,x,y,scale=1) => `<use href="#${id}" transform="translate(${x} ${y}) scale(${scale})"/>`;
const markers = (n,draw) => repeat(n,i=>`<g class="scene-phase phase-${i}">${draw(i)}</g>`);
const sky = id => `<rect width="720" height="260" fill="url(#${id})"/>`;
const clouds = (x,y,s) => `<path transform="translate(${x} ${y}) scale(${s})" fill="#fff5cf" opacity=".76" d="M0 0q4-7 17-6Q26-18 36-13Q55-38 75-9Q90-11 93-6L125 0Z"/>`;

// Narrow rim lights on the paper edges and an offset shadow between layers.
// Restrict the grain filter to a small, repeated, motionless piece of paper.
function finish(scene){
  const edges=`<defs>
    <radialGradient id="ld-edge" r=".67"><stop offset=".48" stop-color="#0b152c" stop-opacity="0"/><stop offset="1" stop-color="#0b152c" stop-opacity=".29"/></radialGradient>
    <filter id="ld-tooth" x="0" y="0" width="1" height="1">
      <feTurbulence type="fractalNoise" baseFrequency=".57" numOctaves="2" stitchTiles="stitch"/>
      <feColorMatrix type="saturate" values="0"/>
    </filter>
    <pattern id="ld-grain" width="96" height="96" patternUnits="userSpaceOnUse">
      <rect width="96" height="96" filter="url(#ld-tooth)"/>
    </pattern>
  </defs>
  ${sky('ld-edge')}
  <rect width="720" height="260" fill="url(#ld-grain)" opacity=".1"/>`;
  return {...scene,svg:scene.svg+edges};
}

function city(){
  const tower = (x,top,w,color,delay) => `<g transform="translate(${x} ${top})">
    <path fill="${color}" d="M0 0h${w}v202H0Z"/>
    <path fill="#182648" opacity=".6" d="M${w} 0l10 5v194h-10Z"/>
    <path stroke="#f8b37a" stroke-width="2" d="M0 1h${w}"/>
    <rect x="4" y="6" width="${w-8}" height="${202-top}" fill="url(#ld-block)"/>
    <rect class="ld-windows" style="--d:${delay}s" x="4" y="6" width="${w-8}" height="${202-top}" fill="url(#ld-rooms)"/>
  </g>`;
  const locations=[135,225,315,405,495,585];
  return {
    label:'An American flag above a busy elevated train at dusk',
    phaseLabels:locations.map((_,i)=>i?'Another station lamp shines as the commuter train moves along the viaduct.':'Commuters ride a red train through the evening skyline.'),
    backdrop:`<defs>
      ${gradient('ld-dusk','#36466b','#fe9871','#fee5a0','#915d62')}
      ${gradient('ld-flat','#405179','#24274d')}
      <pattern id="ld-block" width="18" height="12" patternUnits="userSpaceOnUse"><path d="M1 0h5v7H1zm9 0h5v7h-5z" fill="#152949" opacity=".67"/><path d="M1 0h5v7H1Z" fill="#f7c776" opacity=".27"/></pattern>
      <pattern id="ld-rooms" width="54" height="48" patternUnits="userSpaceOnUse"><path d="M10 0h5v7h-5zM19 12h5v7h-5zM28 12h5v7h-5zM46 12h5v7h-5zM1 24h5v7H1zM37 36h5v7h-5z" fill="#ffcf7e"/><path d="M1 0h5v7H1zM46 36h5v7h-5zM28 24h5v7h-5z" fill="#fff1bc"/></pattern>
      <g id="ld-rider"><circle r="4"/><path d="M-8 14q0-10 8-10t8 10Z"/></g>
      <g id="ld-car">
        <path d="M1 1H139L144 10V44H0V9Z" fill="#1a2441"/>
        <rect x="3" width="138" height="40" rx="6" fill="#f0d2a4"/>
        <path d="M4 6Q4 0 11 0H133Q141 0 141 6Z" fill="#fff1be"/>
        <path d="M3 27H141V39H3Z" fill="#eb5740"/><path d="M3 35H141V39H3Z" fill="#aa3730"/>
        <path d="M53 7H85V39H53Z" fill="#b83e33"/><path stroke="#fdb36b" d="M69 8v31"/>
        <path d="M2 6h139" stroke="#633b43" stroke-width="3"/>
        ${[8,30,56,72,91,115].map((x,i)=>`<rect x="${x}" y="10" width="${[2,3].includes(i)?10:19}" height="14" rx="2" fill="#ffcf73" stroke="#653948" stroke-width="2"/>`).join('')}
        <g fill="#55354a">${use('ld-rider',18,18,.64)}${use('ld-rider',36,17,.72)}${use('ld-rider',44,19,.52)}${use('ld-rider',102,17,.69)}</g>
        <path stroke="#fbe9a4" stroke-width="2" d="M9 30h35m50 0h40"/>
        <circle cx="23" cy="42" r="5" fill="#16233a"/><circle cx="114" cy="42" r="5" fill="#16233a"/>
      </g>
    </defs>
    ${sky('ld-dusk')}
    <circle cx="343" cy="105" r="60" fill="#ffd48a" opacity=".25"/><circle cx="343" cy="105" r="48" fill="#fff2ae"/>
    ${clouds(61,62,1.1)}${clouds(367,84,.69)}${clouds(485,47,.93)}
    <path fill="#ab7070" d="M0 173${repeat(28,i=>`V${92+(i*31)%48}h26`)}V220H0Z"/>
    <path fill="#765576" d="M0 180${repeat(22,i=>`V${106+(i*17)%47}h33`)}V226H0Z"/>
    <g fill="#364568"><path d="M226 73V56H234V43H240L244 14L248 43H255V56H262V73ZM450 105V84H460V64H478V84H490V105Z"/>
      <path d="M244 54V23M469 64V43" stroke="#ffe394" stroke-width="2"/>
      <path fill="#ffac77" d="M226 56H262V60H226ZM234 43H255V47H234ZM450 84H490V89H450Z"/></g>
    <g style="filter:drop-shadow(4px 5px 2px #18244052)">
    ${tower(12,77,62,'#4e5071',.05)}${tower(173,118,60,'#644b62',.3)}
    ${tower(218,69,52,'#405076',.2)}${tower(278,137,41,'#643f57',.4)}
    ${tower(403,113,50,'#60465d',.25)}${tower(441,96,57,'#405074',.1)}${tower(492,126,58,'#774e5b',.39)}
    ${tower(645,60,60,'#45577b',.15)}
    </g>
    <g fill="url(#ld-flat)">
      <path d="M-5 125H80V93H144V135H208V156H260V143H301V164H395V141H482V146H552V94H620V137H720V260H0Z"/>
      <path fill="url(#ld-rooms)" d="M0 135H92V110H138V143H200V260H0ZM507 154H558V105H612V147H720V260H507Z"/>
    </g>
    <g style="filter:drop-shadow(3px 4px 1px #2632555c)" transform="translate(550 51)">
      <path d="M3 22L8 53M30 22L27 53M7 48L30 23M29 47L3 24" stroke="#2a334e" stroke-width="3"/>
      <path d="M0 0H34V27H0Z" fill="#6a424e"/><path d="M0 0H12V27H0Z" fill="#c67754"/>
      <path d="M-5 2L17-9L39 2Z" fill="#283552"/><path d="M0 6h34M0 21h34" stroke="#392e4a" stroke-width="3"/>
    </g>
    <path d="M0 211H720V260H0Z" fill="#354465"/>
    <path d="M0 231H720" stroke="#fa8357" stroke-width="2" opacity=".5"/>
    <path d="M0 241H720M0 259H720" stroke="#141e38" stroke-width="4"/>
    <path d="M0 249H720" stroke="#f9c079" opacity=".68" stroke-dasharray="4 15 22 8" stroke-width="3"/>
    <path stroke="#f19b6f" stroke-width="2" stroke-dasharray="24 13 5 16" d="M0 245H720M12 254H693"/>`,
    svg:`<g class="ld-commute">${repeat(6,i=>use('ld-car',i*144,162))}</g>
    <g fill="#1d2944"><path d="M0 208H720V224H0Z"/>
      ${repeat(5,i=>`<path transform="translate(${i*180} 223)" d="M-56-2Q-17 3-13 39H13Q17 3 56-2Z"/>`)}
    </g>
    <path d="M0 209H720" stroke="#ffb172" stroke-width="3"/>
    <path d="M0 217H720" stroke="#435477" stroke-dasharray="12 4" stroke-width="5"/>
    ${locations.map(x=>`<path d="M${x} 220v-67" stroke="#14253b" stroke-width="4"/><circle cx="${x}" cy="151" r="5.5" fill="#e89757" stroke="#14253b" stroke-width="2"/>`).join('')}
    ${markers(locations.length,i=>`<g transform="translate(${locations[i]} 151)"><circle r="15" fill="#ffe79a" opacity=".3"/><circle r="6" fill="#fff1b0"/></g>`)}
    <g style="filter:drop-shadow(3px 3px 1px #11274466)" transform="translate(155 54)">
      <path d="M0 168V-6" stroke="#18253e" stroke-width="5"/><circle cy="-6" r="5" fill="#ffd98a"/>
      <g class="ld-flag" transform="skewY(-4)">
        <path d="M0 0H58V33H0Z" fill="#fff1bd"/>
        <path d="M0 1H58M0 6H58M0 11H58M0 16H58M0 21H58M0 26H58M0 31H58" stroke="#ca3b41" stroke-width="2.6"/>
        <path d="M0 0H26V18H0Z" fill="#273d68"/>
        <path d="M4 4H24M6 9H24M4 14H24" stroke="#ffefb9" stroke-dasharray="2 3" stroke-width="2.6"/>
        <path d="M31 0L40 0L38 33L26 33Z" fill="#82263a" opacity=".2"/>
      </g>
    </g>`,
    css:`
      .ld-commute{filter:drop-shadow(2px 3px 2px #0b203973)}
      .ld-windows{opacity:.5;transition:opacity .5s var(--d)}
      svg:has(#daily-scene[data-phase="1"]) .ld-windows,
      svg:has(#daily-scene[data-phase="3"]) .ld-windows,
      svg:has(#daily-scene[data-phase="5"]) .ld-windows{opacity:1}
      .scene-move .ld-commute{animation:ld-train 1.38s cubic-bezier(.34,.02,.28,1) both}
      .scene-move .ld-flag{animation:ld-wind 1.33s .14s ease-in-out}
      @keyframes ld-train{from{transform:translateX(-144px)}to{transform:translateX(0)}}
      @keyframes ld-wind{0%,100%{transform:skewY(-4deg)}34%{transform:skewY(8deg) scaleX(.91)}62%{transform:skewY(-10deg)}86%{transform:skewY(2deg)}}
    `
  };
}

function lookout(){
  const flight=[[388,75,-13],[487,46,-6],[521,100,24],[363,119,10],[315,91,-17],[371,41,-3]];
  const forest=(n,x,y,size,id='ld-fir')=>repeat(n,i=>use(id,x+i*15,y-((i*47)%14),(size+(i%4)*.08).toFixed(2)));
  return {
    label:'An eagle glides past a wilderness fire lookout above a river canyon.',
    phaseLabels:['An eagle rides a thermal above a river canyon.','The eagle climbs above the ridge.','The eagle banks in front of the rock face.','The eagle swoops down over the river valley.','The eagle passes by the lookout tower.','The eagle rises into the sunlight.'],
    backdrop:`<defs>
      ${gradient('ld-summit','#e7814f','#ffcb7d','#fff6c7')}
      ${gradient('ld-rock','#df7242','#913f3d','#572f40')}
      ${gradient('ld-haze','#577765','#123937')}
      <path id="ld-fir" d="M0-85L-12-54L-6-56L-19-36L-11-37L-24-16L-13-19L-26 0H26L13-19L24-16L11-37L19-36L6-56L12-54Z"/>
      <g id="ld-near"><use href="#ld-fir" fill="#143934"/><path d="M0-85L-12-54L-6-56L-19-36L-11-37L-24-16L-13-19L-26 0L0-9Z" fill="#285648"/></g>
    </defs>
    ${sky('ld-summit')}
    <circle cx="309" cy="73" r="63" fill="#ffdc87" opacity=".57"/><circle cx="309" cy="73" r="48" fill="#fff7c3"/>
    ${clouds(37,37,.86)}${clouds(269,89,.78)}${clouds(405,47,1.12)}
    <path fill="#ec975b" d="M0 118L140 68L232 123L285 97L346 112L399 71L437 85L457 67L520 110L720 122V237H0Z"/>
    <path fill="#ce694a" d="M0 157L122 111L270 147L317 123L374 142L428 106L477 114L554 80L720 125V240H0Z"/>
    <path fill="url(#ld-rock)" d="M720 0H649L629 59L610 58L605 89L585 98L570 46L542 36L519 47L514 82L502 86L474 124L434 140L375 174L720 249Z"/>
    <path fill="#ffc26c" d="M628 73L649 0H662L643 94L638 40ZM550 47L542 36L519 47L514 82L501 86L476 126L501 106L530 54Z"/>
    <path fill="#933f3f" d="M513 122L531 57L523 117ZM547 109L551 47L572 122L556 94ZM583 147L614 84L610 120L654 46L655 118Z"/>
    <path fill="#ae4e39" d="M0 25L102 51L132 89L165 124L216 161L329 183L0 227Z"/>
    <path fill="#ec854c" d="M68 44L102 51L132 89L165 124L216 161L132 128L94 71L112 110Z"/>
    <path fill="#bd8246" d="M0 167L248 161L357 168L551 149L720 148V260H0Z"/>
    <path fill="#fbd98d" d="M333 165Q437 172 363 181T423 199Q552 212 379 223L434 260H295Q279 215 387 213T378 201Q259 188 346 180T333 165Z"/>
    <path fill="#87b5a0" d="M352 181Q297 189 408 202T366 219L353 234L379 235Q356 220 436 216T402 200Q312 191 352 181Z"/>
    <g fill="#786040">${forest(18,38,175,.29)}${forest(22,432,170,.32)}</g>
    <path fill="url(#ld-haze)" d="M0 125L147 161L300 197L375 260H0ZM720 141L529 172L405 194L506 215L379 260H720Z"/>
    <g fill="#3f6043">${forest(17,62,202,.33)}${forest(17,459,194,.38)}</g>
    <g transform="translate(225 81)" style="filter:drop-shadow(4px 4px 1.5px #40263585)">
      <path d="M13 2L29 89M18 7L34 91M16 13L22 14M18 25L24 26M20 37L26 38M22 49L28 50M24 61L30 62M26 73L32 74" fill="none" stroke="#593029" stroke-width="2"/>
      <path d="M-26 0L-41 107M26 0L41 107M-30 49H30M-27 4L34 50L-40 100M27 4L-34 50L36 104" stroke="#533627" stroke-width="6" fill="none"/>
      <path d="M-24 0L-39 107M28 0L43 107M-30 46H30" stroke="#f5a857" stroke-width="2"/>
      <path d="M-27-38H25V-4H-27Z" fill="#703c2c"/><path d="M-20-38H25V-4H-20Z" fill="#d24b2b"/>
      <path d="M-19-35H25V-19H-19Z" fill="#ffe8a0"/>
      <path d="M-11-36V-18M1-36V-18M13-36V-18" stroke="#7c3c2d" stroke-width="3"/>
      <path d="M-36-35L-6-51L35-35Z" fill="#423533"/><path d="M-6-51L35-35H-24Z" fill="#943e28"/>
      <path d="M-43-3H43V3H-43Z" fill="#573227"/>
      <path d="M-40-2V-15H40V-2M-31-2V-14M-15-2V-14M0-2V-14M15-2V-14M31-2V-14" stroke="#482d29" stroke-width="2" fill="none"/>
      <path d="M4-29h4v10H4ZM11-27h8v8h-8Z" fill="#835038"/>
      <path d="M-43-16H43M-36-35H35" stroke="#ffc069" stroke-width="2.2"/>
    </g>
    <g style="filter:drop-shadow(4px 5px 2px #0a1e2a66)">
    ${use('ld-near',129,222,1.51)}${use('ld-near',168,212,1.02)}${use('ld-near',303,246,.72)}
    ${use('ld-near',571,220,1.39)}${use('ld-near',629,214,1.86)}${use('ld-near',497,248,.86)}
    <path fill="#153e38" d="M0 186L122 198L188 176L259 182L386 260H0ZM720 151L520 219L433 260H720Z"/>
    <path fill="#cc7645" d="M155 190L187 175L263 182L287 207L228 191Z"/>
    <g fill="#0f2a2b">${forest(11,0,268,1)}${forest(11,561,271,.94)}${use('ld-fir',70,211,2.8)}${use('ld-fir',683,223,2.72)}
      <path d="M0 214L162 202L247 231L328 260H0ZM720 196L597 224L498 260H720Z"/></g>
    </g>
    ${repeat(14,i=>`<path d="M${154+i*9} ${220+i*2-(i*7)%15}q-8-4 -4-7l3 3 2-6 2 6 5-2-3 6Z" fill="${i%3?'#fabe4a':'#dd6036'}"/>`)}`,
    svg:`<g class="ld-eagle">
      <g class="ld-wing"><path d="M0 0Q-11-25-42-22L-33-17L-44-16L-34-12L-42-9Q-22-8-6 7Z" fill="#281f21"/>
      </g><g class="ld-wing ld-right"><path d="M0 0Q12-25 42-22L33-17L44-16L34-12L42-9Q22-8 6 7Z" fill="#281f21"/></g>
      <path d="M-4 6L-8 15Q0 19 8 15L4 6Z" fill="#fff7d3"/><ellipse cy="3" rx="7" ry="10" fill="#322327"/>
      <circle cy="-4" r="5.5" fill="#fffbe4"/><path d="M-4-6L-1-5M4-6L1-5" stroke="#392427" stroke-width="1.6"/><path d="M-3-3H3L0 2Z" fill="#ec8a24"/>
    </g>
    ${markers(flight.length,i=>`<path d="M${348+i*2} 195l13 2m30 10 28 1" stroke="#fff8d4" stroke-width="2.5"/>`)}`,
    css:`
      .ld-eagle{filter:drop-shadow(2px 3px 1.5px #4e263573);transition:transform 1.55s cubic-bezier(.29,.05,.22,1)}
      ${flight.map(([x,y,r],i)=>`#daily-scene[data-phase="${i}"] .ld-eagle{transform:translate(${x}px,${y}px) rotate(${r}deg)}`).join('\n')}
      .scene-move .ld-wing{--wing:-53deg;animation:ld-beat .68s ease-in-out 2}
      .scene-move .ld-right{--wing:53deg}
      @keyframes ld-beat{0%,100%{transform:rotate(0)}43%{transform:rotate(var(--wing)) scale(.95)}}
    `
  };
}

function harbor(){
  const berths=[-63,-12,30,77,123,168];
  const wave=(y,c1,c2,phase)=>`<g transform="translate(${phase} ${y})">
    <path fill="${c1}" d="M-70 0${'q10-6 20 0t20 0'.repeat(22)}v90H-70Z"/>
    <path stroke="${c2}" stroke-width="2" fill="none" d="M-70 0${'q10-6 20 0t20 0'.repeat(22)}"/>
  </g>`;
  return {
    label:'A striped lighthouse guides a red ore freighter across the Great Lakes.',
    phaseLabels:berths.map((_,i)=>i===5?'The lighthouse welcomes the freighter into harbor.':'A red freighter passes the lighthouse, leaving a foamy wake.'),
    backdrop:`<defs>
      ${gradient('ld-dawn','#35799a','#8dc2ca','#ffe2b5','#fff2ce')}
      ${gradient('ld-water','#59a5b7','#1b4882')}
      <linearGradient id="ld-beam"><stop stop-color="#fff8b3" stop-opacity="0"/><stop offset="1" stop-color="#ffffd8" stop-opacity=".9"/></linearGradient>
      <g id="ld-gull" fill="none" stroke="#fff4d4" stroke-width="3.5" stroke-linecap="round"><path d="M-18-4Q-8-7 0 2Q6-9 15-10"/></g>
      <g id="ld-break"><path d="M0 0L12-15L29-13L39 0Z" fill="#384967"/><path d="M0 0L12-15L29-13L16-9L11 0Z" fill="#77888c"/></g>
    </defs>
    ${sky('ld-dawn')}
    <circle cx="254" cy="90" r="44" fill="#fff7cf"/>
    ${clouds(35,71,1.1)}${clouds(209,110,.72)}${clouds(392,77,.93)}${clouds(593,52,1.3)}
    <path fill="#5b8c99" d="M0 109Q57 111 104 133T204 150L337 155Q388 151 440 132T520 133L720 125V174H0Z"/>
    <path fill="#356677" d="M0 139Q79 131 123 149L220 157L464 148L720 121V182H0Z"/>
    <rect y="156" width="720" height="116" fill="url(#ld-water)"/>
    <path d="M0 158H720" stroke="#fbe6ba" stroke-width="2"/>
    <path stroke="#f9e8ba" stroke-width="3" stroke-dasharray="19 7 6 5" d="M211 164H288M227 172H311M206 182H255M201 194H296M229 205H309M187 219H259"/>
    <g style="filter:drop-shadow(4px 4px 1px #21425a75)" transform="translate(534 56)">
      <path d="M-14-11H14V11H-14Z" fill="#fb974d"/>
      <path d="M0-14V-29M-20 8V0M20 8V0M-10 9V-10M10 9V-10" stroke="#233852" stroke-width="3"/>
      <path d="M-20-10L0-25L20-10ZM-24 8H24L17 16H-17Z" fill="#233852"/>
      <path d="M-21 0H21" stroke="#223951" stroke-width="2"/>
      <path d="M-17 16H17L31 107H-31Z" fill="#fff2cb"/>
      <path d="M-19 31H19L22 52H-22ZM-25 70H25L28 92H-28Z" fill="#d34d39"/>
      <path d="M3 16H17L31 107H11Z" fill="#253b5f" opacity=".32"/>
      <path d="M-8 21h6v8h-6ZM-8 55h6v10h-6ZM-10 94h10v15h-10Z" fill="#243953"/>
      <path d="M38 79H90V110H38Z" fill="#ffdca0"/>
      <path d="M31 80L43 64H86L97 80Z" fill="#ae3a30"/>
      <path d="M43 85h8v12h-8ZM68 84h11v24H68Z" fill="#344660"/>
    </g>
    <path d="M478 163L720 156V184H446Z" fill="#243a56"/>
    ${repeat(10,i=>use('ld-break',440+i*30,181-(i*5)%16,1.14))}
    ${wave(201,'#247594','#83bac0',0)}`,
    svg:`<g class="ld-lantern">
      <path d="M534 56L0 120V27Z" fill="url(#ld-beam)"/>
      <circle cx="534" cy="56" r="17" fill="#ffed95" opacity=".44"/>
      <circle cx="534" cy="56" r="7" fill="#fffed0"/>
    </g>
    <g class="ld-seagulls">${use('ld-gull',344,52,.92)}${use('ld-gull',379,32,.55)}${use('ld-gull',369,69,.54)}</g>
    <g class="ld-laker">
      <g transform="translate(294 217)"><g class="ld-pitch">
        <g transform="translate(-67 -82)">
          ${repeat(3,i=>`<circle class="ld-steam" style="--delay:${i*.22}s" cx="-3" r="${8+i}" fill="#fff6df" opacity="0"/>`)}
          <path d="M-9 5H6L9 32H-6Z" fill="#252f49"/><path d="M-9 10H7L8 17H-8Z" fill="#df5a3b"/>
        </g>
        <path d="M-98-35V-54H-47V-35ZM59-36V-64H93V-36Z" fill="#f8e6c2"/>
        <path d="M56-69H97V-59H56Z" fill="#fff1d6"/>
        <path d="M53-69H100M-102-55H-45M75-69V-91M66-82H85M-87-55V-73" stroke="#263650" stroke-width="3"/>
        <path d="M-94-48H-49M62-64H94M65-52H89" stroke="#2f4252" stroke-width="5" stroke-dasharray="5 3"/>
        <path d="M-42-38H53" stroke="#393545" stroke-width="14" stroke-dasharray="16 3"/>
        <path d="M-42-45H53" stroke="#cba883" stroke-width="2" stroke-dasharray="16 3"/>
        <path d="M-113-39H56L63-45H118L99-3L71 3H-92Z" fill="#c53727"/>
        <path d="M-113-39H56L63-45H118L109-27H-108Z" fill="#8f2e2c"/>
        <path d="M-113-39H56L63-45H118" fill="none" stroke="#ffe5ad" stroke-width="4"/>
        <path d="M-101-12H103L99 3H-93Z" fill="#293954"/>
        <path d="M-97-12H101" stroke="#fb6b3d" stroke-width="2" stroke-dasharray="13 1"/>
        <path d="M-67-27V-14M-32-27V-14M3-27V-14M38-27V-14M73-27V-14" stroke="#a32e2b" stroke-width="2"/>
        <path d="M-99-32H-60M57-33H89" stroke="#ffd571" stroke-width="4" stroke-dasharray="4 5"/>
        <path d="M101-35L93-21M96-31L101-29M90-26Q91-16 99-21" stroke="#fff0d4" stroke-width="2" fill="none"/>
      </g></g>
      <g fill="none" stroke="#d7eddb" stroke-width="3" stroke-linecap="round" class="ld-wake">
        <path d="M120 214q18-9 37-4t56-4M164 203h22M136 205h13M389 212q8-7 18-12m-6 14 14-6"/>
      </g>
    </g>
    <g style="filter:drop-shadow(0 -3px 2px #0c2d4d66)">
    ${wave(217,'#186283','#b6ddd6',9)}
    ${wave(233,'#175376','#3d90a5',-8)}
    ${wave(254,'#15385c','#36839d',6)}
    </g>
    ${markers(berths.length,i=>`<path stroke="#a5cec5" stroke-width="3" d="M${224+i*13} 239h64m9 0h18"/>`)}`,
    css:`
      .ld-laker{filter:drop-shadow(3px 5px 1px #10244470);transition:transform 1.55s cubic-bezier(.28,.09,.32,1)}
      ${berths.map((x,i)=>`#daily-scene[data-phase="${i}"] .ld-laker{transform:translateX(${x}px)}`).join('\n')}
      .ld-lantern{opacity:.35;transform-origin:534px 56px}
      .scene-move .ld-lantern{animation:ld-signal 1.52s ease-in-out}
      .scene-move .ld-steam{animation:ld-whistle 1.2s var(--delay) ease-out both}
      .scene-move .ld-pitch{animation:ld-swell 1.5s ease-in-out}
      .scene-move .ld-wake{animation:ld-foam .64s .16s ease-in-out 2}
      .scene-move .ld-seagulls{animation:ld-soar 1.65s ease-in-out}
      @keyframes ld-signal{0%,100%{opacity:.35}42%{opacity:1;transform:rotate(-6deg)}78%{opacity:.8;transform:rotate(3deg)}}
      @keyframes ld-whistle{0%{opacity:0;transform:scale(.45)}20%{opacity:.87}100%{opacity:0;transform:translate(-45px,-25px) scale(1.6)}}
      @keyframes ld-swell{29%{transform:translateY(-3px) rotate(-2deg)}67%{transform:translateY(1px) rotate(1.2deg)}}
      @keyframes ld-foam{45%{transform:translate(-4px,-3px);stroke-width:5}}
      @keyframes ld-soar{45%{transform:translate(-12px,-10px)}}
    `
  };
}

// The resting ball is the origin of the next shot. Phase four returns it
// to the opening position, so the loop also starts from the right spot.
function arena(){
  const positions=[213,373,476,303,213];
  const rim=426;
  const shots=positions.map((x,i)=>{
    const start=positions[i-1]??x;
    return `#daily-scene[data-phase="${i}"] .ld-play{
      --start:${start}px;--rim:${rim}px;
      --late:${Math.round(rim*.35+x*.65)}px;--end:${x}px;
      --spin:${x>rim?215:-238}deg
    }`;
  }).join('\n');
  const fans = (i)=>`<g transform="translate(${i*96} 0)"><g class="ld-fans" style="--d:${.71+.06*(i%3)}s"><use href="#ld-crowd"/></g></g>`;
  const jersey=['#c24b3d','#31528b','#efd48d','#476fab','#ac4138','#e38548'];
  const fan=(i)=>`<g transform="translate(${i*16} ${i%2?3:0})">
    <path d="M-6-4Q-9-13 0-14Q9-13 6-4Z" fill="${jersey[i]}"/>
    <circle cy="-20" r="5" fill="${i%3===0?'#ffce94':i%3===1?'#b67756':'#7f4938'}"/>
    <path d="M-5-20q-1-7 5-6 6 0 5 6l-4-3Z" fill="#172d48"/>
    ${i%3===0?'<path d="M-5-10L-8-22M4-9L8-19" stroke="#ffce94" stroke-width="2.5"/>':''}
  </g>`;
  const lights=x=>`<g transform="translate(${x} 15)">
    <path d="M-6-8H84V9H-6Z" fill="#14233e"/>
    <path d="M0 0H84" stroke="#fff3c8" stroke-dasharray="9 5" stroke-width="10"/>
    <path d="M0 6H76L171 200H-94Z" fill="#ffeba1" opacity=".09"/>
  </g>`;
  return {
    label:'A basketball rests on a polished maple court under the lights.',
    phaseLabels:['A basketball sits at the free throw line.','A long shot swishes through the net.','A short shot rolls underneath the backboard.','The ball bounces back out into the lane.','The ball returns to the free throw line.'],
    backdrop:`<defs>
      ${gradient('ld-roof','#141e38','#45658c','#152338')}
      ${gradient('ld-maple','#bf6f3f','#ffcd7d','#cf7e3f')}
      <radialGradient id="ld-ball" cx=".3" cy=".23" r=".82"><stop stop-color="#ffc463"/><stop offset=".55" stop-color="#f67024"/><stop offset="1" stop-color="#b5331f"/></radialGradient>
      <g id="ld-crowd">${repeat(6,fan)}</g>
      <pattern id="ld-bleachers" width="96" height="23" patternUnits="userSpaceOnUse"><use href="#ld-crowd" x="8" y="25"/></pattern>
    </defs>
    ${sky('ld-roof')}
    <path fill="#2a425f" d="M0 25Q360 136 720 25V164H0Z"/>
    <path fill="url(#ld-bleachers)" opacity=".47" d="M0 37Q360 145 720 37V163H0Z"/>
    <path d="M0 35Q360 143 720 35" stroke="#d35334" stroke-width="15" fill="none"/>
    <path d="M0 35Q360 143 720 35" stroke="#ffe7ab" stroke-width="4" stroke-dasharray="31 6" fill="none"/>
    <path d="M0 54L720 54M0 29H720" stroke="#213452" stroke-width="3" opacity=".68"/>
    ${lights(23)}${lights(176)}${lights(475)}${lights(624)}
    <path fill="#14283e" d="M0 165H720V260H0Z"/>
    <path fill="url(#ld-maple)" d="M0 180H720V260H0Z"/>
    <path d="M0 188H720M0 199H720M0 211H720M0 228H720M0 249H720" stroke="#a9683e" stroke-width="2" opacity=".48"/>
    <path d="M0 202L590 202L468 238H0Z" fill="#d45636" opacity=".85" stroke="#ffe6b0" stroke-width="3"/>
    <ellipse cx="213" cy="220" rx="102" ry="32" fill="#e88745" stroke="#fff2c5" stroke-width="3"/>
    <path d="M0 183H720M640 183L451 260M212 188V252" stroke="#fff2c5" stroke-width="3"/>
    <ellipse cx="541" cy="225" rx="81" ry="9" fill="#8e462e" opacity=".47"/>`,
    svg:`<g transform="translate(0 168)">${repeat(8,fans)}</g>
      <path d="M0 166H720V180H0Z" fill="#1c3457"/><path d="M0 170H720" stroke="#63879f" stroke-width="2"/>
      <path d="M509 83H558L596 215H543Z" fill="#1f3a5b"/><path d="M544 85H562L596 215H573Z" fill="#0c213f"/>
      <path d="M529 170H592L609 225H540Z" fill="#234d78"/><path d="M580 170H596L612 225H595Z" fill="#183054"/>
      <g style="filter:drop-shadow(4px 4px 2px #11244373)">
      <path d="M409 25L540 16V133L409 120Z" fill="#e4eee4" fill-opacity=".79" stroke="#183956" stroke-width="7" stroke-linejoin="round"/>
      <path d="M416 32L533 24V125L416 113Z" fill="none" stroke="#fff9d9" stroke-width="4"/>
      <path d="M419 107V68L481 67V111Z" fill="none" stroke="#c14731" stroke-width="5"/>
      <path d="M393 104C394 92 455 92 459 104" fill="none" stroke="#982818" stroke-width="6"/>
      <path d="M458 104L483 106" stroke="#982818" stroke-width="8"/>
      </g>
      <g class="ld-play">
        <ellipse class="ld-foot" cy="231" rx="28" ry="5.8" fill="#632833" opacity=".52"/>
        <g class="ld-travel"><g class="ld-leather"><g class="ld-spin">
          <circle r="25" fill="url(#ld-ball)" stroke="#552c28" stroke-width="2.6"/>
          <path d="M-25 0H25M0-25V25M-16-19Q6 0-16 19M16-19Q-6 0 16 19" stroke="#522e28" stroke-width="2.3" fill="none"/>
          <path d="M-22-5Q-20-14-13-18" stroke="#ffd273" stroke-width="2.4" stroke-linecap="round" fill="none"/>
        </g></g></g>
      </g>
      <g class="ld-net" fill="none" style="filter:drop-shadow(1px 1px 1px #152045)" stroke="#fff6d6" stroke-width="2.4">
        <path d="M396 106L407 146Q426 155 445 146L456 106M409 108L443 146M422 110L446 135M438 109L451 122M444 108L409 146M430 109L405 136M415 108L401 123"/>
        <path d="M400 120Q426 129 452 120M405 134Q426 141 447 134"/>
      </g>
      <path d="M393 104C394 115 457 115 459 104" stroke="#8e2b22" stroke-width="8" fill="none" stroke-linecap="round"/>
      <path d="M393 102C394 112 457 112 459 102" stroke="#ff6834" stroke-width="5" fill="none" stroke-linecap="round"/>
      ${markers(5,i=>`<g transform="translate(${124+i*62} 39)"><path d="M0-13L3-3L13 0L3 3L0 13L-3 3L-13 0L-3-3Z" fill="#fff1be"/></g>`)}`,
    css:`
      ${shots}
      .ld-leather{filter:drop-shadow(0px 3px 0px #291d315e);transform:translateY(205px)}
      .ld-travel,.ld-foot{transform:translateX(var(--end))}
      .ld-net{transform-origin:426px 107px}
      .scene-move .ld-leather{animation:ld-swish 1.6s linear both}
      .scene-move .ld-spin{animation:ld-turn 1.6s ease-out both}
      .scene-move .ld-travel,.scene-move .ld-foot{animation:ld-follow 1.6s linear both}
      .scene-move .ld-foot{animation-name:ld-follow,ld-light}
      .scene-move .ld-net{animation:ld-netting 1.6s ease-in-out}
      .scene-move .ld-fans{animation:ld-cheer .61s var(--d) ease-out both}
      @keyframes ld-swish{
        0%{transform:translateY(205px);animation-timing-function:cubic-bezier(.33,.67,.67,1)}
        29%{transform:translateY(34px);animation-timing-function:cubic-bezier(.33,0,.67,.33)}
        64%{transform:translateY(205px)}
        66%{transform:translateY(208px) scale(1.09,.89);animation-timing-function:ease-out}
        76%{transform:translateY(166px);animation-timing-function:ease-in}
        86%{transform:translateY(205px);animation-timing-function:ease-out}
        92%{transform:translateY(196px);animation-timing-function:ease-in}
        100%{transform:translateY(205px)}
      }
      @keyframes ld-turn{from{transform:rotate(var(--spin))}to{transform:rotate(0)}}
      @keyframes ld-follow{
        0%{transform:translateX(var(--start));animation-timing-function:cubic-bezier(.3,.35,.7,.88)}
        49%,66%{transform:translateX(var(--rim))}
        86%{transform:translateX(var(--late))}
        100%{transform:translateX(var(--end))}
      }
      @keyframes ld-light{29%{opacity:.16}65%{opacity:.65}76%{opacity:.4}}
      @keyframes ld-netting{
        0%,48%{transform:none}56%{transform:scale(1.08,1.31)}66%{transform:scale(.97,.81) skewX(6deg)}
        73%{transform:scale(1,1.08) skewX(-4deg)}85%,100%{transform:none}
      }
      @keyframes ld-cheer{0%,100%{transform:none}29%{transform:translateY(-13px)}60%{transform:translateY(1px)}74%{transform:translateY(-3px)}}
    `
  };
}

export default {states:finish(city()), parks:finish(lookout()), lakes:finish(harbor()), basketball:finish(arena())};
