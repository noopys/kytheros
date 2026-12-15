const geography = {
  label:'A folded miniature map of North America, with a vermilion route tracing across it',
  svg:`<ellipse cx="367" cy="148" rx="106" ry="20" fill="#48705a" opacity=".24"/>
  <g class="la-map">
    <path d="m268 122 47-24 48 7 51-21 55 13-45 28-55-7-48 27z" fill="#aa754e" stroke="#654c39" stroke-width="1.6" stroke-linejoin="round" transform="translate(0 10)"/>
    <path d="m268 122 47-24 48 7 51-21 55 13-45 28-55-7-48 27z" fill="#faf0cf" stroke="#735b45" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="m268 122 47-24 6 47zm95-17 51-21 10 41-55-7z" fill="#e5cd9e"/>
    <g transform="translate(330 101) rotate(-8) scale(1.04 .54)">
      <path d="m-27 10 9-16 14 2 6-7 13 1 7-8 13 2 7-7 9 6 11-1 7 5-2 10 10 6-5 7-9-2-3 10-10 2-6 8-8 4 1 8-7-5-3-7-10 4-5 10-10 1-5-5-8-1-4-7-9-8-5-9-9 3-7 7-12 3 7-8 5-7Z" fill="#88a474" stroke="#56795e" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="m62-18 12-5 12-1 8 3-3 6-6 2-4 8-9-2 1-8z" fill="#97aaa0" stroke="#68817a" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="m-7 31 1 8 6 7 3-2-5-7-3-8m16 15 6 5 6 3 5 6 8 0 2 4-10 2-9-6-5-6-9-5m33 1 7-2 7 2m4 4 6 1 5-1" fill="none" stroke="#56795e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <path class="la-route" pathLength="1" d="M-14 4C0 1 20 0 34 9s-21 14-24 24c-2 7 5 17 17 21" stroke="#a6533f" stroke-width="3" fill="none" stroke-linecap="round"/>
      <circle cx="-14" cy="4" r="3" fill="#f4dca8" stroke="#a6533f" stroke-width="1.3"/>
      <circle class="la-route-end" cx="27" cy="54" r="3" fill="#f4dca8" stroke="#a6533f" stroke-width="1.3"/>
    </g>
    <path d="m316 135 5-35m48 16-6-9m55 16-4-38" fill="none" stroke="#725843" stroke-opacity=".47" stroke-width="1.2" stroke-linecap="round"/>
  </g>
  <g transform="translate(35 -8) scale(.96)"><g class="la-flag">
    <ellipse cx="368" cy="117" rx="9" ry="3" fill="#3d5147" opacity=".22"/>
    <path d="M368 115V69" stroke="#594131" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M369 71q11-4 22 3l-7 7 8 7q-11-4-23-1z" fill="#cb7753" stroke="#79513b" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="M371 73q9-2 16 2" fill="none" stroke="#edb78b" stroke-width="1.2" stroke-linecap="round"/>
  </g></g>`,
  css:`#daily-scene.scene-move .la-map{animation:la-map-open .74s cubic-bezier(.2,.75,.25,1) both;transform-box:fill-box;transform-origin:center 75%}
#daily-scene.scene-move .la-flag{animation:la-flag-drop .68s .2s cubic-bezier(.25,.7,.2,1) both;transform-box:fill-box;transform-origin:center bottom}
#daily-scene.scene-move .la-route{stroke-dasharray:1;animation:la-route-trace .79s .13s both}
#daily-scene.scene-move .la-route-end{animation:la-route-dot .31s .69s both}
@keyframes la-route-trace{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes la-route-dot{0%{opacity:0}70%,100%{opacity:1}}
@keyframes la-map-open{0%{transform:scaleX(.71) skewY(-5deg);opacity:.25}70%{transform:scaleX(1.025) skewY(.8deg);opacity:1}100%{transform:none;opacity:1}}
@keyframes la-flag-drop{0%{transform:translateY(-17px) rotate(-13deg);opacity:0}65%{transform:translateY(1px) rotate(8deg);opacity:1}100%{transform:none;opacity:1}}`
};

const coin = (x,y,delay) => `<g transform="translate(${x} ${y})"><g class="la-coin" style="--coin-delay:${delay}ms">
  <path d="M-11 0v4c0 7 22 7 22 0V0" fill="#b87b3f" stroke="#795533" stroke-width="1.2"/>
  <ellipse rx="11" ry="4.4" fill="#e8b75e" stroke="#8f6337" stroke-width="1.2"/>
  <ellipse rx="7.2" ry="2.6" fill="none" stroke="#f4d893" stroke-width=".9"/>
</g></g>`;

const tabletop=`<path d="M0 0H720V260H0Z" fill="url(#table)"/>
  <ellipse cx="362" cy="214" rx="169" ry="18" fill="#624023" opacity=".32" filter="url(#soft)"/>`;

// The setting stays put as the camera moves the day's five props on the counter.
// Coordinates are in daily-art's 720×260 viewBox, centered for the narrow phone crop.
function vaultRoom() {
  const copies = (id, count, place) => Array.from({length:count}, (_,i) =>
    `<use href="#vault-${id}" transform="${place(i)}"/>`).join('');
  return `<defs>
    <linearGradient id="vault-steel" x2=".52" y2="1"><stop stop-color="#a5b6ab"/><stop offset="1" stop-color="#526668"/></linearGradient>
    <linearGradient id="vault-brass" x2="0" y2="1"><stop stop-color="#ffe4a2"/><stop offset="1" stop-color="#bf7c38"/></linearGradient>
    <radialGradient id="vault-glow"><stop stop-color="#ffdc84" stop-opacity=".66"/><stop offset="1" stop-color="#ffcf7e" stop-opacity="0"/></radialGradient>
    <g id="vault-drawer">
      <rect width="30" height="18" rx="1.4" fill="#627878" stroke="#354244"/>
      <path d="M1 17V1H29" fill="none" stroke="#9fada0"/>
      <rect x="8" y="6" width="14" height="6" rx="1" fill="#273d42"/>
      <path d="M10 10V7H20V10" fill="none" stroke="#e3bb71" stroke-width="2"/>
    </g>
    <circle id="vault-rivet" cy="-36" r="1.65" fill="#f8d797" stroke="#5a5145"/>
    <g id="vault-sconce">
      <ellipse cy="11" rx="15" ry="27" fill="url(#vault-glow)"/>
      <path d="M-6-5H6V2H-6Z M-5 20H5V23H-5Z" fill="#a67240" stroke="#553f32"/>
      <rect x="-4" y="1" width="8" height="19" rx="2" fill="#fff2ba" stroke="#e6b866"/>
    </g>
    <g id="vault-bar" stroke="#8c582e" stroke-linejoin="round">
      <path d="M-16 0L-13-9L3-15L14-12L17-4L0 3Z" fill="#d99137"/>
      <path d="M-13-9L3-15L14-12L-2-6Z" fill="#ffe798"/>
      <path d="M-16 0L-13-9L-2-6L0 3Z" fill="#f8c557"/>
    </g>
  </defs>
  ${tabletop}
  <g stroke-linejoin="round">
    <!-- Layered base and marble floor. -->
    <path d="M168 161V178L360 238L552 178V161Z" fill="#82503a" stroke="#5b3928" stroke-width="1.5"/>
    <path d="M360 218V237L551 177V161Z" fill="#543731"/>
    <path d="M169 172L360 232L551 172" fill="none" stroke="#dca151" stroke-width="2"/>
    <path d="M168 161L360 101L552 161L360 221Z" fill="#e6c794" stroke="#855a3f" stroke-width="1.6"/>
    <path d="M184 161L360 106L536 161L360 216Z" fill="#f1dbad" stroke="#b88454" stroke-width="2"/>
    <path d="M216 146L408 206M264 131L456 191M312 116L504 176M216 176L408 116M264 191L456 131M312 206L504 146" fill="none" stroke="#bb976a" opacity=".68"/>
    <!-- The two cut walls share the floor's perspective. -->
    <path d="M168 161V61L360 6L552 61V161L542 164L360 108L178 164Z" fill="#654334" stroke="#52362b" stroke-width="1.6"/>
    <path d="M178 159V66L360 12V104Z" fill="#586562"/>
    <path d="M360 12L542 66V159L360 104Z" fill="#394e50"/>
    <path d="M169 61L360 6L551 61L542 66L360 13L178 66Z" fill="#c99461" stroke="#704332"/>
    <path d="M179 69L360 16L541 69M178 154L360 99L542 154" fill="none" stroke="#c99c61" stroke-width="2"/>
    <path d="M174 66V160M546 66V160M360 15V105" stroke="#ad7549" stroke-width="3"/>
    <!-- Steel door with a recessed brass handwheel. -->
    <g transform="matrix(.96 -.288 0 .96 265 86)">
      <circle cx="4" cy="3" r="45" fill="#293f41"/>
      <circle r="44" fill="url(#vault-steel)" stroke="#243939" stroke-width="2"/>
      <circle r="40" fill="#425455" stroke="#d4b97d" stroke-width="1.7"/>
      ${copies('rivet',12,i=>'rotate('+i*30+')')}
      <clipPath id="vault-inside"><circle r="32"/></clipPath>
      <g clip-path="url(#vault-inside)">
        <circle r="32" fill="#263638"/>
        <path d="M-31 0L-15-20H19L32-5V29H-30Z" fill="#17282a"/>
        <g transform="translate(1 6) scale(.76)">
          <use href="#vault-bar" x="-9" y="-3"/>
          <use href="#vault-bar" x="11" y="-1"/>
          <use href="#vault-bar" y="-13"/>
        </g>
        <path d="M-32 4H32V8H-32Z" fill="#a16c43" stroke="#f2cd8a"/>
        <use href="#vault-bar" x="-8" y="26"/><use href="#vault-bar" x="12" y="26"/>
      </g>
      <g class="la-hatch">
      <circle r="31" fill="url(#vault-steel)" stroke="#253637" stroke-width="2"/>
      <path d="M-32-11H-23M-32 11H-23M23-11H32M23 11H32M-11-30V-24M11-30V-24M-11 30V24M11 30V24" stroke="#3e5356" stroke-width="4"/>
      <path class="la-bolts" d="M27-14H41V-7H27ZM27 7H41V14H27Z" fill="url(#vault-brass)" stroke="#5f4228" stroke-width="1.6"/>
      <path d="M-46-23H-36V-10H-46ZM-46 10H-36V23H-46Z" fill="url(#vault-brass)" stroke="#634632" stroke-width="1.5"/>
      <circle cy="2" r="20" stroke="#354445" stroke-width="4" fill="none"/>
      <g class="la-handwheel" fill="none" stroke="url(#vault-brass)" stroke-width="3.8">
        <circle r="20"/>
        <path d="M0-20V20M-17-10L17 10M17-10L-17 10" stroke="#e8b467"/>
        <circle r="6" fill="#ffdf91" stroke="#895830" stroke-width="2"/>
      </g>
      </g>
    </g>
    <g transform="matrix(1 .3 0 1 378 29)">
      <rect x="-3" y="-3" width="132" height="84" rx="2" fill="#2d3c3c" stroke="#ac8053" stroke-width="2"/>
      ${copies('drawer',16,i=>'translate('+i%4*32+' '+Math.floor(i/4)*20+')')}
    </g>
    ${copies('sconce',3,i=>['translate(197 93)','translate(334 52)','translate(524 93)'][i])}
    <!-- Gold reserves, then the walnut counting desk with its inlaid felt top. -->
    <ellipse cx="241" cy="158" rx="44" ry="8" fill="#664a35" opacity=".29"/>
    ${copies('bar',5,i=>['translate(245 145)','translate(228 153)','translate(247 157)','translate(237 145)','translate(253 138)'][i])}
    <ellipse cx="367" cy="178" rx="102" ry="23" fill="#5c3927" opacity=".23"/>
    <path d="M267 151V167L335 194H391L461 167V151Z" fill="#734331" stroke="#58392b" stroke-width="1.4"/>
    <path d="M391 194L461 167V151L391 175Z" fill="#54362c"/>
    <path d="M268 163L335 190H391L460 163" fill="none" stroke="#dca258" stroke-width="2"/>
    <path d="M265 148L334 123H402L463 145V156L391 182H335L265 156Z" fill="#a96141" stroke="#5b3526" stroke-width="2"/>
    <path d="M265 148L334 123H402L463 145L391 174H335Z" fill="#cc8f55" stroke="#5b3526" stroke-width="1.6"/>
    <path d="M275 148L335 126H401L453 145L390 170H336Z" fill="#496860" stroke="#f4cc86" stroke-width="1.5"/>
  </g>`;
}

const money = {
  backdrop:vaultRoom(),
  pose:'translate(39 23) scale(.88 .94)',
  label:'Three coins on a brass counting tray',
  svg:`<ellipse cx="367" cy="148" rx="107" ry="17" fill="#50654d" opacity=".24"/>
  <path d="m281 126 96-30 74 18-82 38-89-17z" fill="#795741" stroke="#674838" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="m281 126 96-32 73 19-81 33z" fill="#dda968" stroke="#795a3b" stroke-width="1.6"/>
  <path d="m301 124 79-25 51 14-64 27z" fill="#8d7050" stroke="#aa8052" stroke-width="1.2"/>
  <path d="m314 119 50-16 43 13-43 17z" fill="#586d68" stroke="#404e49" stroke-width="1.35"/>
  <path d="m316 121 49 14 43-17m-91 6 47 14 43-17" fill="none" stroke="#e4dba6" stroke-width="1.2" stroke-linejoin="round"/>
  <g class="la-ledger">
    <path d="M355 108v-38l51 9v38z" fill="#b57e52" stroke="#6e5039" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="m358 70 43 7 3 4-49-8z" fill="#fff1cb"/>
    <path d="m360 76 42 8v30l-42-9z" fill="#e9d8aa" stroke="#8a7250" stroke-width="1.1"/>
    <path d="m367 85 27 5m-27 2 27 5m-27 2 15 3" stroke="#a78962" stroke-width="1.2" stroke-linecap="round"/>
  </g>
  ${coin(341,122,0)}${coin(366,128,100)}${coin(389,121,200)}`,
  css:`/* The inner door stays open on later answers, restored games and reduced motion. */
#daily-art:has(#daily-scene[data-scene="money"]:not([data-rung="0"])) .la-hatch{transform-box:fill-box;transform-origin:14% center;transform:scaleX(.28) skewY(13deg)}
#daily-art:has(#daily-scene[data-scene="money"]:not([data-rung="0"])) .la-bolts{transform:translateX(-14px)}
@media (prefers-reduced-motion:no-preference){
  #daily-art:has(.scene-move[data-scene="money"][data-rung="1"]) .la-handwheel{animation:la-vault-turn .45s both;transform-box:fill-box;transform-origin:center}
  #daily-art:has(.scene-move[data-scene="money"][data-rung="1"]) .la-bolts{animation:la-unbolt .21s .45s both}
  #daily-art:has(.scene-move[data-scene="money"][data-rung="1"]) .la-hatch{animation:la-open-vault .58s .68s both}
}
@keyframes la-unbolt{from{transform:translateX(0)}}
@keyframes la-open-vault{from{transform:none}80%{transform:scaleX(.25) skewY(14deg)}}
#daily-scene.scene-move .la-ledger{animation:la-ledger-stand .64s both;transform-box:fill-box;transform-origin:center bottom}
#daily-scene.scene-move .la-coin{animation:la-coin-land .76s var(--coin-delay,0ms) both;transform-box:fill-box;transform-origin:center}
@keyframes la-ledger-stand{0%{transform:scaleY(.45) skewX(-12deg);opacity:.55}72%{transform:scaleY(1.03)}100%{transform:none;opacity:1}}
@keyframes la-coin-land{0%{opacity:0;transform:translateY(-44px) scaleY(.6) rotate(27deg)}47%{opacity:1;transform:translateY(1px) scaleY(.8) rotate(-12deg)}65%{transform:translateY(-7px) scaleY(.92) rotate(7deg)}83%{transform:translateY(0) scaleY(.9)}100%{transform:none}}`
};

// Folded night sky behind a cratered lunar cross-section. All sky cut-outs
// stay outside the central camera track so the satellite and comet read cleanly.
const moonBase = `${tabletop}
  <defs>
    <linearGradient id="la-night" x2="0" y2="1">
      <stop stop-color="#263451"/><stop offset=".52" stop-color="#455b78"/><stop offset="1" stop-color="#dd9d7b"/>
    </linearGradient>
    <path id="la-spark" d="M0-6L1-1L6 0L1 1L0 6L-1 1L-6 0L-1-1Z" fill="#ffe4a4"/>
    <g id="la-crater">
      <ellipse rx="17" ry="5.6" fill="#807b82" stroke="#f7e2b7" stroke-width="1.6"/>
      <path d="M-14 2Q-5-4 16 0Q12 7-9 4Z" fill="#afa49b"/>
    </g>
  </defs>
  <g stroke-linejoin="round">
    <path d="M181 158C182-38 538-38 539 158Z" fill="url(#la-night)" stroke="#373e54" stroke-width="3"/>
    <path d="M185 158C186-33 534-33 535 158" fill="none" stroke="#e4bb82" stroke-width="1.6"/>
    <g fill="#fbedd0">
      <circle cx="237" cy="86" r="1.8"/><circle cx="287" cy="74" r="1.6"/><circle cx="342" cy="40" r="2"/>
      <circle cx="365" cy="56" r="1.3"/><circle cx="442" cy="83" r="1.8"/><circle cx="491" cy="110" r="1.6"/>
      <path d="M263 64L299 48L335 58L396 38L430 54" fill="none" stroke="#f6dbaa" stroke-dasharray="1 13" stroke-width="2" stroke-linecap="round"/>
    </g>
    <use href="#la-spark" x="260" y="68"/><use href="#la-spark" x="315" y="35"/><use href="#la-spark" x="402" y="53"/>
    <use href="#la-spark" x="485" y="90"/><use href="#la-spark" x="214" y="111"/>
    <g transform="rotate(-18 452 72)">
      <circle cx="452" cy="72" r="17" fill="#dea175" stroke="#674d4d" stroke-width="1.3"/>
      <path d="M438 63Q452 70 465 61M436 78Q454 86 468 77" fill="none" stroke="#f7ce88" stroke-width="4"/>
      <path d="M435 68C394 78 511 79 469 68" fill="none" stroke="#ffe5b3" stroke-width="3"/>
    </g>
    <path d="M182 153L228 114L250 119L295 90L334 119L409 111L462 122L487 102L535 143L521 167H198Z" fill="#a09ca2" stroke="#55556a" stroke-width="1.3"/>
    <path d="M221 139L295 90L274 133L340 112L371 129L452 141L487 102L482 134L510 123L530 144Z" fill="#686977"/>
    <path d="M171 167Q173 210 361 239Q541 218 549 167Z" fill="#545166" stroke="#433e4b" stroke-width="2"/>
    <path d="M176 176Q200 209 361 230Q520 211 543 176" fill="none" stroke="#caa583" stroke-width="4"/>
    <ellipse cx="360" cy="164" rx="189" ry="54" fill="#c8bdb0" stroke="#75676a" stroke-width="2"/>
    <ellipse cx="360" cy="163" rx="184" ry="51" fill="#e8d8bd" stroke="#f4e7cb" stroke-width="1.5"/>
    <use href="#la-crater" x="481" y="144"/><use href="#la-crater" x="499" y="169"/>
    <use href="#la-crater" x="305" y="195"/><use href="#la-crater" x="230" y="177"/>
    <path d="M262 182Q292 174 327 186M356 202Q399 202 416 190M442 189Q465 183 487 186" fill="none" stroke="#c6b49d" stroke-width="3" stroke-linecap="round"/>
    <!-- Airmail-gold radio dish with a weighted foot. -->
    <g transform="translate(241 146)">
      <ellipse cy="10" rx="23" ry="5" fill="#99857b" opacity=".4"/>
      <path d="M-13 6L0-20L13 6Z" fill="#74828b" stroke="#394658" stroke-width="2"/>
      <path d="M-16 6H16L12 11H-12Z" fill="#c9935a" stroke="#735542" stroke-width="1.5"/>
      <g transform="rotate(-28 0 -20)">
        <path d="M-20-30Q0-3 20-30Z" fill="#c9845d" stroke="#643d39" stroke-width="1.6"/>
        <ellipse cy="-30" rx="20" ry="5.5" fill="#fff1c9" stroke="#80594c" stroke-width="1.4"/>
        <path d="M0-29V-44" stroke="#694b46" stroke-width="2.2"/>
        <circle cy="-44" r="3.4" fill="#e29c4e" stroke="#734836"/>
      </g>
    </g>
  </g>`;

// A carpeted coin-op room with an original gamepad sign and a gumball machine.
const arcadeRoom = `${tabletop}
  <defs>
    <pattern id="la-checkered" width="64" height="20" patternUnits="userSpaceOnUse" x="8" y="1">
      <rect width="64" height="20" fill="#60767b"/>
      <path d="M0 0L32 10L64 0ZM0 20L32 10L64 20Z" fill="#afbcab"/>
    </pattern>
    <g id="la-cart"><path d="M0 0H12V26H0Z" fill="currentColor" stroke="#423638" stroke-width="1.7"/><path d="M2 5H10M2 8H10M3 21H9" stroke="#ffe4aa" stroke-width="2"/></g>
  </defs>
  <g stroke-linejoin="round">
    <path d="M168 161V179L360 239L552 179V161Z" fill="#704036" stroke="#432f32" stroke-width="2"/>
    <path d="M360 220V238L551 178V161Z" fill="#4e3640"/>
    <path d="M169 171L360 231L551 171" fill="none" stroke="#db8b54" stroke-width="3"/>
    <path d="M168 161L360 101L552 161L360 221Z" fill="url(#la-checkered)" stroke="#533736" stroke-width="2"/>
    <path d="M168 161V61L360 6L552 61V161L542 164L360 108L178 164Z" fill="#8e4138" stroke="#633631" stroke-width="2"/>
    <path d="M178 159V66L360 12V104Z" fill="#b85744"/>
    <path d="M169 61L360 6L551 61L542 66L360 13L178 66Z" fill="#ffcd7e" stroke="#804134"/>
    <path d="M179 116L360 61L541 116M179 128L360 73L541 128" stroke="#e69353" stroke-width="9" fill="none"/>
    <path d="M179 125L360 70L541 125" stroke="#ffda87" stroke-width="4" fill="none"/>
    <path d="M178 156L360 102L542 156" stroke="#633635" stroke-width="5" fill="none"/>
    <path d="M184 76L360 22L536 76" stroke="#651e21" stroke-width="6" fill="none"/>
    <path d="M184 76L360 22L536 76" stroke="#ffe6a0" stroke-width="4.6" stroke-dasharray=".1 14" stroke-linecap="round" fill="none"/>
    <g transform="matrix(1 -.3 0 1 249 100)">
      <rect x="-46" y="-34" width="92" height="68" rx="7" fill="#522e35"/>
      <rect x="-45" y="-37" width="88" height="65" rx="6" fill="#314857" stroke="#f4bf71" stroke-width="3"/>
      <path d="M-31-15Q-30-20-22-20H21Q29-20 30-15L36 7Q37 20 26 15L13 6H-13L-25 15Q-38 21-36 6Z" fill="#f5e4c3" stroke="#142e40" stroke-width="2"/>
      <path d="M-24-5H-8M-16-13V3" stroke="#313748" stroke-width="5" stroke-linecap="square"/>
      <circle cx="13" cy="-3" r="4" fill="#da5344"/><circle cx="23" cy="-9" r="4" fill="#da5344"/>
    </g>
    <g transform="matrix(1 .3 0 1 435 72)">
      <path d="M-51-24H49V13H-51Z" fill="#54323a" stroke="#613126"/>
      <use href="#la-cart" x="-45" y="-18" color="#dd7853"/><use href="#la-cart" x="-31" y="-18" color="#57a29b"/>
      <use href="#la-cart" x="-17" y="-18" color="#dfab4e"/><use href="#la-cart" x="-3" y="-18" color="#607f98"/>
      <use href="#la-cart" transform="translate(23 -20) rotate(24)" color="#c9534b"/>
      <path d="M-56 9H54V16H-56Z" fill="#ce834f" stroke="#683c35" stroke-width="2"/>
      <path d="M-54 9H52" stroke="#ffdb90" stroke-width="2"/>
    </g>
    <ellipse cx="360" cy="159" rx="111" ry="36" fill="#653a3d" stroke="#603137" stroke-width="2"/>
    <ellipse cx="360" cy="157" rx="110" ry="35" fill="#b84f40" stroke="#e9ac6a" stroke-width="2"/>
    <ellipse cx="360" cy="157" rx="101" ry="31" fill="#f6cea0" stroke="#fadd96" stroke-width="2"/>
    <g transform="translate(494 146)">
      <ellipse cy="14" rx="22" ry="6" fill="#3b3d41" opacity=".48"/>
      <path d="M-11-13H11L15 11Q0 16-15 11Z" fill="#dd5942" stroke="#733032" stroke-width="2"/>
      <circle cy="-26" r="17" fill="#e8ebc1" stroke="#4b4346" stroke-width="2"/>
      <circle cx="-8" cy="-23" r="5" fill="#e15f45"/><circle cy="-17" r="5" fill="#4a7871"/>
      <circle cx="7" cy="-25" r="6" fill="#eda844"/><circle cy="-29" r="4" fill="#c0514a"/>
      <path d="M-10-31Q-9-35-5-36" stroke="#fff6d0" stroke-width="3" stroke-linecap="round" fill="none"/>
      <path d="M-8-40V-44H8V-40Z" fill="#b84230" stroke="#733032"/>
      <rect x="-6" y="-6" width="12" height="9" rx="2" fill="#623e40"/>
      <path d="M-3-2H3" stroke="#f4be68" stroke-width="3"/>
    </g>
  </g>`;

const space = {
  backdrop:moonBase,
  pose:'translate(-7 21)',
  label:'A cobalt orrery and a radio dish on a paper moon',
  svg:`<ellipse cx="369" cy="143" rx="100" ry="22" fill="#50654d" opacity=".27"/>
  <path d="m292 134 84-31 68 14-70 32-80-11z" fill="#765c43" stroke="#70583f" stroke-width="1.3"/>
  <path d="m293 130 83-29 67 15-69 28z" fill="#7f9396" stroke="#536965" stroke-width="1.5"/>
  <path d="m371 130-1-26m8 24-1-25" stroke="#6f533c" stroke-width="3.3" stroke-linecap="round"/>
  <g class="la-orbit">
    <ellipse cx="372" cy="86" rx="63" ry="22" transform="rotate(-17 372 86)" fill="none" stroke="#a4c6cf" stroke-width="2.3"/>
    <ellipse cx="372" cy="86" rx="52" ry="29" transform="rotate(35 372 86)" fill="none" stroke="#e1c089" stroke-width="2"/>
    <circle cx="429" cy="68" r="7.4" fill="#cb815c" stroke="#815647" stroke-width="1.15"/>
    <path d="M425 65c2-2 4-2 6-1" stroke="#f1b887" stroke-width="1.1" stroke-linecap="round" fill="none"/>
    <circle cx="331" cy="108" r="4.5" fill="#eee2b2" stroke="#8b7b60" stroke-width="1"/>
  </g>
  <g class="la-planet">
    <circle cx="372" cy="86" r="26" fill="#3b5477" stroke="#2b3856" stroke-width="1.5"/>
    <path d="M350 75c5-12 15-16 25-15 9 1 15 5 18 9a52 52 0 0 1-43 6Z" fill="#a9b1a3"/>
    <path d="M347 87c17 0 34-4 49-12m-45 24c16-1 32-5 45-12" stroke="#798e9a" opacity=".85" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M308 106c23 10 121-24 126-41" fill="none" stroke="#dbc395" stroke-width="2.2" stroke-linecap="round"/>
    <path d="m320 59 0-11m-5 6h10m105 61v-10m-5 5h10" stroke="#fff0c1" stroke-width="1.5" stroke-linecap="round"/>
  </g>`,
  css:`#daily-scene.scene-move .la-orbit{animation:la-orbit-swing 1.16s cubic-bezier(.15,.7,.25,1) both;transform-origin:372px 86px}
#daily-scene.scene-move .la-planet{animation:la-planet-rise .76s ease-out both;transform-origin:372px 114px}
@keyframes la-orbit-swing{0%{transform:rotate(-105deg) scale(.84);opacity:.36}100%{transform:none;opacity:1}}
@keyframes la-planet-rise{0%{transform:translateY(9px) scale(.86);opacity:.25}100%{transform:none;opacity:1}}`
};

const arcade = {
  backdrop:arcadeRoom,
  pose:'translate(-8 26)',
  label:'A game room with a miniature arcade cabinet; its cartridge seats and the screen lights up',
  svg:`<ellipse cx="366" cy="146" rx="94" ry="18" fill="#4f6953" opacity=".27"/>
  <path d="m299 130 75-25 63 16-66 27z" fill="#af9868" stroke="#796849" stroke-width="1.4"/>
  <g class="la-cabinet">
    <path d="m330 78 20-15 57 13 10 59-26 12-61-15z" fill="#4d647c" stroke="#45515c" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="m330 78 60 12 17-14-57-13z" fill="#a4aaa0" stroke="#576976" stroke-width="1.25"/>
    <path d="m390 90 17-14 10 59-26 12z" fill="#304857" stroke="#2b414b" stroke-width="1.6"/>
    <path d="m338 88 45 9 2 25-47-10z" fill="#2f464e" stroke="#283e46" stroke-width="1.3"/>
    <path class="la-screen" d="m341 92 38 8 1 17-39-8z" fill="#9fb787"/>
    <path class="la-screen" d="m347 104 7-5 5 6 5-3 8 9-25-5z" fill="#466b62"/>
    <path d="m337 119 48 10 .5 7-49-11z" fill="#c17d55"/>
    <path d="m347 123 6 2m-3-4v6" stroke="#f3d3a1" stroke-width="1.5" stroke-linecap="round"/>
    <circle cx="374" cy="132" r="1.8" fill="#fff0ba"/>
  </g>
  <g class="la-cartridge">
    <path d="m347 66 10-16 35 7 5 16-8 9-40-9z" fill="#c18a60" stroke="#805741" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="m350 66 8-13 32 7 5 12-7 7-35-7z" fill="#ddad77"/>
    <path d="m362 59 24 5 3 7-30-6z" fill="#f0d5a2"/>
    <path d="m367 62 13 3" stroke="#a46d4d" stroke-width="1" stroke-linecap="round"/>
  </g>`,
  css:`#daily-scene.scene-move .la-cabinet{animation:la-cabinet-wake .95s ease-out both;transform-box:fill-box;transform-origin:center bottom}
#daily-scene.scene-move .la-cartridge{animation:la-cart-seat .91s cubic-bezier(.22,.63,.24,1) both;transform-box:fill-box;transform-origin:center}
#daily-scene.scene-move .la-screen{animation:la-screen-light .91s steps(1,end) both}
@keyframes la-cart-seat{0%{transform:translate(-5px,-21px) rotate(-9deg);opacity:.35}65%{transform:translate(0,2px) rotate(0deg);opacity:1}100%{transform:none;opacity:1}}
@keyframes la-cabinet-wake{0%,54%{transform:none}67%{transform:scaleY(.983)}100%{transform:none}}
@keyframes la-screen-light{0%,63%{opacity:.28}64%{opacity:1}72%{opacity:.58}80%,100%{opacity:1}}`
};

const phases = {
  geography:[
    {label:'A miniature alpine pass in the North American mountains',pos:'center bottom',css:'la-peak-step .94s both',svg:`
      <ellipse cx="362" cy="148" rx="106" ry="14" fill="#47634f" opacity=".24"/>
      <path d="m272 132 50-68 26 29 36-57 54 76 28 23-98 22z" fill="#74858a" stroke="#566868" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="m322 64 22 25-15 7-8-6-15 4zm62-28 28 40-15-4-8 8-11-8-13 4z" fill="#eee4bd" stroke="#9b9c8d" stroke-width="1.05" stroke-linejoin="round"/>
      <path d="m384 37 10 45 14 4 27 26 31 23-35 8-38-38-12-30m-58-10 1 36 13 7 13 36-26-5-18-23" fill="#586e76" opacity=".69"/>
      <path d="m274 131 35-11 33 8 37-19 38 11 40 13-89 24z" fill="#a2aa7b" stroke="#6e845f" stroke-width="1.1"/>
      <path d="M333 143l21-11 22 3 23-13 13 3" fill="none" stroke="#e4cd95" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
      <g class="la-alt-art"><path d="m338 141 15-8 22 3 24-13 13 3" stroke="#ae6048" stroke-width="2.2" stroke-dasharray="4 4" fill="none" stroke-linecap="round"/><circle cx="394" cy="126" r="4.7" fill="#cca26f" stroke="#775943" stroke-width="1.4"/></g>
      <path d="m315 137 6-13 6 13zm100 3 7-14 7 14z" fill="#5d7a61"/>
    `},
    {label:'A miniature North American shoreline, with a lighthouse and sails',pos:'center',css:'la-coast-sail 1.13s both',svg:`
      <ellipse cx="367" cy="146" rx="110" ry="15" fill="#456657" opacity=".23"/>
      <path d="m270 125 103-33 97 26-103 37z" fill="#668f94" stroke="#567877" stroke-width="1.5"/>
      <path d="m272 125 59-19 23 1 43 20-31 19-37-4z" fill="#dfc691" stroke="#b09f70" stroke-width="1.3"/>
      <path d="m282 123 52-16 19 3 23 12-15 10-29-2z" fill="#909f72"/>
      <path d="m337 118 4-39 12-3 7 42-11 6z" fill="#ead5a0" stroke="#816c51" stroke-width="1.5"/>
      <path d="m340 87 15-1 2 12-19 2m5-24 2-6 8-1 2 9" fill="#bf7357" stroke="#906148" stroke-width="1.25"/>
      <g class="la-alt-art">
        <path d="m403 127 13-5 19-1-7 8-15 4z" fill="#9a6851" stroke="#6c5244" stroke-width="1.3"/>
        <path d="m417 121-2-23 18 20z" fill="#f4d8a7" stroke="#837d63" stroke-width="1.1"/>
        <path d="m414 120-2-15-9 16z" fill="#de9e72" stroke="#837d63" stroke-width="1.1"/>
      </g>
      <path d="m410 139 14-4m-45 6 17-5m24-26 10-3m-36 2 11-4" fill="none" stroke="#b2c7ae" stroke-width="1.35" stroke-linecap="round"/>
    `}
  ],
  money:[
    {label:'A miniature steel safe with a turning brass wheel',pos:'center',css:'la-vault-turn 1.1s both',svg:`
      <ellipse cx="371" cy="146" rx="99" ry="16" fill="#4d6c58" opacity=".26"/>
      <path d="m324 75 46-21 57 15v65l-42 17-61-19z" fill="#78868a" stroke="#4f5b5c" stroke-width="1.5"/>
      <path d="m324 75 61 16 42-22-57-15z" fill="#a6aa96" stroke="#646e6b" stroke-width="1.4"/>
      <path d="m385 91 42-22v65l-42 17z" fill="#546872" stroke="#455764" stroke-width="1.3"/>
      <path d="m334 86 42 11v40l-42-12z" fill="#40586a" stroke="#465b5f" stroke-width="1.4"/>
      <path d="m341 92 30 10v29l-30-9z" fill="#879289" stroke="#c9ba8d" stroke-width="1.5"/>
      <g transform="translate(355 111)"><g class="la-alt-art"><circle r="9" fill="none" stroke="#e4ba70" stroke-width="2.5"/><path d="M0-9V9m-9-9H9m-6-6 12 12" stroke="#e4ba70" stroke-width="1.5" stroke-linecap="round"/><circle r="2.4" fill="#efd59c"/></g></g>
      <path d="m399 119 13-6v9l-13 6z" fill="#b18a58" stroke="#d6b47f" stroke-width="1"/>
    `},
    {label:'A brass balance weighs two bundles of banknotes',pos:'51% 12%',css:'la-scale-tilt .99s both',svg:`
      <ellipse cx="367" cy="145" rx="103" ry="14" fill="#4b6956" opacity=".23"/>
      <path d="M334 135L378 122L406 129V135L363 151L334 141Z" fill="#7a482a" stroke="#563b2b" stroke-width="1.5"/>
      <path d="M334 135L378 122L406 129L363 145Z" fill="url(#vault-brass)" stroke="#67432a" stroke-width="2"/>
      <path d="M369 132V73" stroke="#67442d" stroke-width="10" stroke-linecap="round"/>
      <path d="M369 132V73" stroke="#d7984e" stroke-width="7" stroke-linecap="round"/>
      <path d="M367 130V75" stroke="#ffe397" stroke-width="2"/>
      <g class="la-alt-art">
        <path d="M305 91L369 79L428 90" fill="none" stroke="#503d2b" stroke-width="9" stroke-linecap="round"/>
        <path d="M305 91L369 79L428 90" fill="none" stroke="url(#vault-brass)" stroke-width="6" stroke-linecap="round"/>
        <path d="M306 92L289 118H324ZM427 91L408 117H446Z" fill="none" stroke="#523b27" stroke-width="3.5"/>
        <path d="M306 92L289 118H324ZM427 91L408 117H446Z" fill="none" stroke="#ffe49d" stroke-width="1.5"/>
        <path d="M295 110L317 108V118L295 120ZM416 108L438 109V118L416 117Z" fill="#9bbb87" stroke="#375d45" stroke-width="1.5"/>
        <path d="M306 109V118M427 109V118" stroke="#fff1be" stroke-width="4"/>
        <path d="M284 118Q305 142 329 118ZM403 117Q426 141 451 117Z" fill="url(#vault-brass)" stroke="#604025" stroke-width="2"/>
        <path d="M287 119H326M406 118H448" stroke="#fff1af" stroke-width="2"/>
      </g>
      <circle cx="369" cy="79" r="7" fill="#ffdc7e" stroke="#7b4b2a" stroke-width="2"/>
    `}
  ],
  space:[
    {label:'A miniature rover rolling across a pale terraced moon',pos:'center',css:'la-rover-roll 1.05s both',svg:`
      <ellipse cx="372" cy="142" rx="104" ry="16" fill="#49695c" opacity=".23"/>
      <path d="m270 128 97-31 104 20-96 42z" fill="#b3afa0" stroke="#868775" stroke-width="1.5"/>
      <path d="m278 130 52-15 47 9 47-16 40 11-91 37z" fill="#c8c4ab"/>
      <ellipse cx="316" cy="129" rx="19" ry="6" fill="#92958a"/><ellipse cx="313" cy="131" rx="13" ry="3.5" fill="#999b8d"/>
      <ellipse cx="417" cy="133" rx="17" ry="5" fill="#a0a093"/>
      <g class="la-alt-art">
        <path d="m337 115 47-12 30 10-41 17z" fill="#ba905e" stroke="#6c6456" stroke-width="1.5"/>
        <path d="m337 115 36 15v7l-35-13zm36 15 41-17v9l-41 15z" fill="#6f817d" stroke="#5d6a63" stroke-width="1.3"/>
        <circle cx="348" cy="129" r="6" fill="#505b57" stroke="#b3ab8f" stroke-width="1.3"/>
        <circle cx="363" cy="135" r="6" fill="#505b57" stroke="#b3ab8f" stroke-width="1.3"/>
        <circle cx="389" cy="130" r="6" fill="#505b57" stroke="#b3ab8f" stroke-width="1.3"/>
        <path d="m367 113 1-22 14-6 5 5-17 8m-19 14 14-8 27 5-19 10z" fill="#87a0ab" stroke="#516a75" stroke-width="1.45" stroke-linejoin="round"/>
      </g>
    `},
    {label:'A miniature hilltop observatory opening its cobalt telescope dome',pos:'center 77%',css:'la-dome-open .86s both',svg:`
      <ellipse cx="365" cy="150" rx="100" ry="17" fill="#49675a" opacity=".24"/>
      <path d="m281 136 45-36 45-12 68 23 29 19-103 24z" fill="#bdb1a2" stroke="#74636b" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M327 114v20c18 17 65 17 83-2v-22z" fill="#eee2b8" stroke="#836f55" stroke-width="1.6"/>
      <path d="m389 114 21-4v22l-21 10z" fill="#bdac89"/>
      <path d="M327 114q0-44 41-50 39 4 42 46-40 26-83 4Z" fill="#728b9b" stroke="#4d627a" stroke-width="1.6"/>
      <path d="m365 69 10 6 8 36-18 13-13-2q16-16 13-53z" fill="#3f526d"/>
      <g class="la-alt-art">
        <path d="m367 103 15-29 15-3 7 8-20 28z" fill="#c89a62" stroke="#695a4e" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="m382 74 5-5 15-1 5 8-9 5z" fill="#eee2b4" stroke="#85755b" stroke-width="1.3"/>
      </g>
      <path d="m304 69v12m-6-6h12m111-30v12m-6-6h12" stroke="#fff0c1" stroke-width="1.45" stroke-linecap="round"/>
    `}
  ],
  arcade:[
    {label:'A tiny handheld game resting on a paper stand, with a moving screen sprite',pos:'center',css:'la-screen-hop 1s both',svg:`
      <ellipse cx="369" cy="150" rx="101" ry="15" fill="#4d6956" opacity=".22"/>
      <path d="m279 130 91-22 68 14-66 27z" fill="#ae9a71" stroke="#806d54" stroke-width="1.4"/>
      <path d="m323 74 68-6 23 62-66 14-28-8z" fill="#bfad89" stroke="#81775f" stroke-width="1.55" stroke-linejoin="round"/>
      <path d="m323 74 68-6 19 58-63 11-24-8z" fill="#e6d6ac" stroke="#897b60" stroke-width="1.45" stroke-linejoin="round"/>
      <path d="m332 85 52-7 10 28-53 9z" fill="#607766" stroke="#526959" stroke-width="1.55"/>
      <path d="m337 88 43-5 8 20-44 8z" fill="#a1b787"/>
      <path d="m346 103 9-3 10 2 10-8 8 5" fill="none" stroke="#708d67" stroke-width="1.4"/>
      <path class="la-alt-art" d="m352 97 6-1 2 4-6 1z" fill="#39594d"/>
      <path d="m345 123 8-1m-5-3 2 7" stroke="#596d65" stroke-width="2.8" stroke-linecap="round"/>
      <path d="m383 122 2-3 4 1 1 3-3 2zm11-2 2-3 4 1v3l-4 2z" fill="#b5785e" stroke="#8c6151" stroke-width=".7"/>
    `},
    {label:'Two little game controllers, linked by paper cords',pos:'center',css:'la-pad-tap .91s both',svg:`
      <ellipse cx="370" cy="148" rx="107" ry="15" fill="#4f6957" opacity=".22"/>
      <path d="M340 121c-27-23 0-46 29-38s18 24 37 26c20 2 33-13 16-23" fill="none" stroke="#726957" stroke-width="2.6" stroke-linecap="round"/>
      <path d="m290 116 40-9c8-1 12 1 18 9l12 16c4 7-4 11-12 9l-25-7-23 4c-11 2-19-1-18-7z" fill="#829693" stroke="#526962" stroke-width="1.45"/>
      <path d="m293 114 37-9q9-1 17 9l11 15q4 7-10 7l-25-7-23 5q-16 2-15-5z" fill="#b4b7a2" stroke="#677b70" stroke-width="1.45"/>
      <g class="la-alt-art">
        <path d="m375 114 38-11c11-3 19 1 25 6l16 15c7 6 3 13-7 13l-24-3-21 8c-13 4-20 1-23-6l-7-13q-4-6 3-9z" fill="#877d83" stroke="#5b606c" stroke-width="1.45"/>
        <path d="m375 110 38-10c10-2 19 1 24 6l15 15c5 6 3 10-6 11l-23-3-23 8c-9 3-16 1-19-6l-8-13q-4-5 2-8z" fill="#a2a0a7" stroke="#66727c" stroke-width="1.4"/>
        <path d="m385 120 11-3m-6-4 3 9" stroke="#4c6371" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="429" cy="118" r="3" fill="#d4b478"/><circle cx="438" cy="120" r="3" fill="#c37c62"/>
      </g>
      <path d="m298 120 10-3m-6-3 2 9" stroke="#5e7569" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="334" cy="121" r="3" fill="#b7785b"/><circle cx="343" cy="123" r="3" fill="#d7aa6e"/>
    `}
  ],
};

const liberty = {
  label:'A miniature Statue of Liberty, with a raised golden torch above the harbor',
  pos:'center bottom',css:'la-liberty-sail 1.03s both',svg:`
  <ellipse cx="367" cy="153" rx="113" ry="13" fill="#4b6a57" opacity=".26"/>
  <g class="la-far-skyline" opacity=".54"><path d="M389 104v-9h8v-13h10v11h6V77h7v12h9v-8h8v16h8v-7h7v12l-26 9z" fill="#89958a" stroke="#6e817b" stroke-width="1.1"/><path d="M415 78v-6m18 11v-5m-30 10v11m23-6v10" stroke="#c2bda0" stroke-width="1.3"/></g>
  <path d="m265 130 105-28 104 22-102 37z" fill="#789f9f" stroke="#5d837e" stroke-width="1.5"/>
  <path d="m287 136 15-4m-2 11 16-5m84 7 23-8m10-4 17-5m-128 14 12-4m73-19 27 5" stroke="#b0c0a3" stroke-width="1.65" stroke-linecap="round" fill="none"/>
  <path d="m320 130 40-17 56 10 15 12-70 15-41-14z" fill="#9b9b71" stroke="#637b65" stroke-width="1.3"/>
  <path d="m324 132 38-15 53 8 7 9-61 12z" fill="#b8b38a"/>
  <g class="la-liberty"><ellipse cx="364" cy="140" rx="30" ry="6" fill="#645a45" opacity=".38"/>
    <path d="m336 133 24-9 31 7-24 9z" fill="#efe1ad" stroke="#8a7757" stroke-width="1.4"/>
    <path d="m336 133 31 7v5l-31-7zm31 7 24-9v5l-24 9z" fill="#b8a37f" stroke="#89775b" stroke-width="1.1"/>
    <path d="m344 121 18-6 21 5-17 7z" fill="#e1c691" stroke="#8f7a5f" stroke-width="1.35"/>
    <path d="m344 121 22 6v12l-22-6zm22 6 17-7v12l-17 7z" fill="#bda77d" stroke="#8e7b5e" stroke-width="1.25"/>
    <path d="m351 99 11-4 15 4-10 4zm0 0 16 4v23l-16-5zm16 4 10-4v22l-10 5z" fill="#cfb98d" stroke="#8c765a" stroke-width="1.15"/>
    <path d="m356 105 5 1v10l-5-1z" fill="#8c7d6a"/>
    <path d="m363 62 7-2 7 7-4 20 6 12-12 4-16-5 6-11 3-18z" fill="#86a487" stroke="#536e64" stroke-width="1.35" stroke-linejoin="round"/>
    <path d="m360 68-9-6-5-17-4 2 3 19 11 13 4 1z" fill="#92af92" stroke="#526f65" stroke-width="1.25" stroke-linejoin="round"/>
    <path d="m367 66 6 3 1 15 5 15-10 2-10-4 3-18z" fill="#658b79"/>
    <path d="m365 77-4 17m10-14 1 16m-14-20-3 19" fill="none" stroke="#a8b49a" stroke-width="1.25" stroke-linecap="round"/>
    <path d="m374 70 9 2-1 14-9 1z" fill="#a7b49a" stroke="#597869" stroke-width="1.2"/>
    <path d="m360 56 3-8 7-2 8 4v8l-6 5-8-2z" fill="#9eb39a" stroke="#5e7769" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="m363 51 1-7 6-2 6 3 2 6-9-2z" fill="#769c85" stroke="#58796c" stroke-width="1.15"/>
    <path d="m364 46-6-6m8 3-3-9m6 8 2-9m2 10 6-7m-3 11 9-3" fill="none" stroke="#698e79" stroke-width="2.1" stroke-linecap="round"/>
    <path d="m340 39 6-1 1 10-5 1z" fill="#9fb297" stroke="#5c796b" stroke-width="1.15"/>
    <path d="m335 35 13-2v4l-11 3z" fill="#b7a47a" stroke="#786954" stroke-width="1.1"/>
    <g class="la-liberty-torch">
      <path d="M338 33q-4-6 2-11l2 4 3-9q6 9 1 16z" fill="#e8a655" stroke="#af7949" stroke-width="1.15"/>
      <path d="m342 31 2-7 2 4-2 4z" fill="#ffe1a2"/>
    </g>
  </g>
  <g class="la-alt-art"><path class="la-ferry-wake" d="m417 140-13 4m17-1-31 8m22-2-12 4" fill="none" stroke="#d6e3c3" opacity=".62" stroke-width="1.4" stroke-linecap="round"/><path d="m419 139 8-4 12-1-4 5-10 3z" fill="#a37557" stroke="#7c6b54" stroke-width="1"/><path d="m426 136-1-10 8 8z" fill="#eddbac" stroke="#848574" stroke-width=".8"/></g>
  `
};
const niagara = {
  label:'A miniature Niagara Falls with horseshoe cliffs, tumbling paper water, and rising mist',
  pos:'center',css:'la-niagara-mist .85s .21s both',svg:`
  <ellipse cx="366" cy="151" rx="117" ry="14" fill="#4a6651" opacity=".24"/>
  <path d="m265 133 97-25 111 20-101 30z" fill="#789995" stroke="#66847c" stroke-width="1.4"/>
  <path d="m285 109 35-39 52-16 62 8 31 27-34 21-14 30-39 1-39-17-22 6z" fill="#8e8469" stroke="#655d52" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="m285 108 38-38 49-15 62 8 31 26-23 13-43-3-31-17-37 4-14 12z" fill="#a0a884" stroke="#686f56" stroke-width="1.35"/>
  <path d="m314 86 36-19 23-7 51 6 32 20-31 17-31-3-30-17-33 4-11 11z" fill="#739d9b" stroke="#608982" stroke-width="1.25"/>
  <path d="m323 92q31-13 48-5 53 34 81 1l-7 31q-23 22-80-1-22-10-46 10z" fill="#a3c3b6" stroke="#648d86" stroke-width="1.25"/>
  <path d="m327 93 1 20m9-24v20m12-23v22m12-22-1 22m13-18-2 23m15-17-3 22m15-16-3 21m15-17-3 21m13-20-3 21m12-24-4 22m13-28-4 22" stroke="#e5e7cc" stroke-width="1.7" stroke-linecap="round" fill="none" opacity=".8"/>
  <path class="la-falls-flow" d="m333 93-2 21m13-24-2 21m24-19-2 20m15-17-3 21m17-15-3 21m19-17-4 19m16-20-3 18m15-25-3 18" stroke="#fff3d4" stroke-width="2.1" stroke-linecap="round" fill="none"/>
  <ellipse class="la-falls-ripple" cx="398" cy="142" rx="41" ry="7" fill="none" stroke="#dce1c3" stroke-width="1.25" opacity=".5"/>
  <g class="la-alt-art" fill="#efe6c8"><ellipse cx="341" cy="124" rx="20" ry="6"/><ellipse cx="370" cy="128" rx="23" ry="8"/><ellipse cx="402" cy="138" rx="25" ry="7"/><ellipse cx="424" cy="133" rx="18" ry="6"/><ellipse cx="451" cy="123" rx="10" ry="4"/></g>
  <path d="m309 135 18-3m19 10 30 3m54-5 20-6m-73 13 12 2" fill="none" stroke="#c0c8a6" stroke-width="1.5" stroke-linecap="round"/>
  `
};
const pyramid = {
  label:'A miniature El Castillo at Chichén Itzá, with a stepped stone pyramid and central stair',
  pos:'center bottom',css:'la-pyramid-sun 1.08s both',svg:`
  <ellipse cx="367" cy="151" rx="109" ry="14" fill="#56674c" opacity=".24"/>
  <path d="m271 132 95-27 103 19-102 30z" fill="#a5a779" stroke="#7f8d67" stroke-width="1.3"/>
  <path d="m291 131 75-24 79 19-76 20z" fill="#c6b787" stroke="#a4906e" stroke-width="1.2"/>
  <g class="la-castillo">
    <path d="m297 127 62-24 77 16-66 24z" fill="#aa8962" stroke="#79674f" stroke-width="1.2"/>
    <path d="m297 127 73 16 66-24v6l-66 24-73-16z" fill="#927858" stroke="#795d4b" stroke-width="1.2"/>
    <path d="m309 116 52-21 66 15-56 21z" fill="#debf87" stroke="#8b7556" stroke-width="1.2"/>
    <path d="m309 116 62 15 56-21v7l-56 21-62-15z" fill="#9d845f" stroke="#7c654c" stroke-width="1.1"/>
    <path d="m319 105 43-17 55 12-46 18z" fill="#ddc28e" stroke="#8e7859" stroke-width="1.2"/>
    <path d="m319 105 52 13 46-18v7l-46 18-52-13z" fill="#9f8662" stroke="#7b684e" stroke-width="1.1"/>
    <path d="m330 95 32-15 46 11-38 16z" fill="#e0c48f" stroke="#877050" stroke-width="1.2"/>
    <path d="m330 95 40 12 38-16v7l-38 16-40-12z" fill="#a08a63" stroke="#7b684e" stroke-width="1.1"/>
    <path d="m341 85 25-11 33 8-28 12z" fill="#e5ca93" stroke="#947855" stroke-width="1.2"/>
    <path d="m341 85 30 9 28-12v7l-28 12-30-9z" fill="#a99067" stroke="#7b684e" stroke-width="1.1"/>
    <path d="m349 73 16-7 26 6-19 9z" fill="#dfc28c" stroke="#937953" stroke-width="1.2"/>
    <path d="m349 73 23 8 19-9v12l-19 9-23-8z" fill="#b59b70" stroke="#89734f" stroke-width="1.1"/>
    <path d="m359 75 6 3 0 7-6-2zm18 4 6-3v6l-6 3z" fill="#75624e"/>
    <path d="m360 90 10 3 18 43-17 7z" fill="#ddc189" stroke="#8b7453" stroke-width="1.25"/>
    <path d="m364 99 10 0m-8 6 11 0m-9 5 11 0m-9 6 12 0m-10 6 13 0m-11 6 12 0m-10 6 13-1" fill="none" stroke="#9b7f59" stroke-width="1.1"/>
  </g>
  <g class="la-alt-art">
    <path d="m410 110 9 7-45 22-5-5z" fill="#f4d79c" opacity=".75"/>
    <path d="m310 124 7-18 9 14zm123 6 8-16 8 13zm-14 10 7-12 6 10z" fill="#6f8a61"/>
  </g>`
};

phases.geography.unshift(liberty,niagara,pyramid);

phases.money.push(
  {label:'A leather coin purse opens on a walnut counter',pos:'center bottom',css:'la-extra-open .96s both',svg:`
    <ellipse cx="367" cy="152" rx="91" ry="13" fill="#596951" opacity=".25"/>
    <path d="m286 132 86-27 76 15-76 30z" fill="#b9a475" stroke="#84734e" stroke-width="1.35"/>
    <path d="m321 107 21-18 53 7 20 27-28 21-57-6-13-10z" fill="#b27655" stroke="#775341" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="m322 110 16 18 51 6 23-13m-73 8-7 9m58-5-3 10" fill="none" stroke="#e0a77e" stroke-width="1.3"/>
    <path d="m335 96 13-9 46 7 8 10-31 13-33-10z" fill="#583f33" stroke="#875739" stroke-width="1.5"/>
    <g class="la-alt-art"><path d="m334 100 9-28 51 6 12 29-36 12z" fill="#e0ab73" stroke="#895d45" stroke-width="1.5" stroke-linejoin="round"/><path d="m341 98 6-23 43 6 10 23-30 10z" fill="#bd8b5f" stroke="#eac294" stroke-width="1.1" stroke-dasharray="2 2"/><circle cx="369" cy="105" r="3" fill="#efcf93" stroke="#855f42" stroke-width="1"/></g>
    <ellipse cx="318" cy="132" rx="9" ry="4" fill="#e1b66a" stroke="#8a6644" stroke-width="1.1"/>
  `},
  {label:'A brass cash register slides its drawer open',pos:'center bottom',css:'la-extra-drawer 1.03s both',svg:`
    <ellipse cx="367" cy="153" rx="102" ry="13" fill="#516751" opacity=".24"/>
    <path d="m284 131 83-23 77 16-75 26z" fill="#b4a07a" stroke="#8b7a56" stroke-width="1.25"/>
    <path d="m327 111 22-44 37-5 31 43-26 32-64-8z" fill="#b78855" stroke="#785b44" stroke-width="1.45" stroke-linejoin="round"/>
    <path d="m327 111 64 13 26-19-31-43-37 5z" fill="#d5af78" stroke="#907451" stroke-width="1.35"/>
    <path d="m344 101 47 11 13-8-22-31-26 6z" fill="#8b8866" stroke="#837055" stroke-width="1.4"/>
    <path d="m351 97 41 10m-38-16 32 8m-29-13 24 6" stroke="#dfcc9c" stroke-width="2.1" stroke-linecap="round" stroke-dasharray="2 4" fill="none"/>
    <g class="la-alt-art"><path d="m326 123 61 11-18 16-59-12z" fill="#795c48" stroke="#5f4c3e" stroke-width="1.45"/><path d="m326 122 61 11-18 11-57-11z" fill="#c7a16b" stroke="#846b49" stroke-width="1.2"/><path d="m319 132 48 10 15-8-49-9z" fill="#5f5445"/><path d="m336 143 12 2" stroke="#e6bc7b" stroke-width="2" stroke-linecap="round"/></g>
  `}
);
phases.space.push(
  {label:'A folded satellite unfolds its two little cobalt solar wings',pos:'center',css:'la-extra-open .94s both',svg:`
    <ellipse cx="368" cy="149" rx="107" ry="11" fill="#4e6758" opacity=".21"/>
    <path d="m274 139 89-24 104 19-92 21z" fill="#87958a" stroke="#677f72" stroke-width="1.35"/>
    <path d="m373 123 0 22m-5-22v22" stroke="#a39571" stroke-width="2.4" stroke-linecap="round"/>
    <g class="la-alt-art">
      <path d="m279 100 18-19 64 12-18 19z" fill="#6b8999" stroke="#4c667a" stroke-width="1.6"/>
      <path d="m385 100 18-19 66 13-17 19z" fill="#75939f" stroke="#4c667a" stroke-width="1.6"/>
      <path d="m286 92 63 13m-48-10 7-9m11 13 7-9m10 13 7-9m51-2 65 13m-52-10 7-9m11 13 7-9m11 13 7-9" stroke="#b6c3ad" stroke-width="1.2"/>
    </g>
    <path d="m347 92 22-18 30 10-20 17zm0 0 32 9v24l-30-10zm32 9 20-17v23l-20 18z" fill="#cd9c63" stroke="#795f49" stroke-width="1.35"/>
    <path d="m348 71 15 7 29-18q-17-18-44 11zm16 7 4 13" fill="#e5d7a5" stroke="#85734f" stroke-width="1.5" stroke-linecap="round"/>
    <path d="m323 54v10m-5-5h10m104 67v10m-5-5h10" stroke="#f4dfb6" stroke-width="1.5" stroke-linecap="round"/>
  `},
  {label:'A sculpted comet with a soft folded-paper tail sweeps across a miniature night sky',pos:'center',css:'la-extra-fly 1.05s both',svg:`
    <ellipse cx="367" cy="149" rx="109" ry="12" fill="#4b6858" opacity=".23"/>
    <path d="m270 132 103-31 97 22-98 32z" fill="#788896" stroke="#5b6d76" stroke-width="1.4"/>
    <path d="m288 132 87-27 78 18-83 27z" fill="#66788d"/>
    <path d="m302 126 0 8m-4-4h8m47-11v7m-4-4h8m56 22v-10m-5 5h10m26-19v8m-4-4h8" stroke="#d9c8a0" stroke-width="1.25" stroke-linecap="round"/>
    <g class="la-alt-art">
      <path d="M303 57q54 3 113 48l-17 17Q357 80 303 57Z" fill="#7b9ba8" opacity=".78" stroke="#64818c" stroke-width="1.35"/>
      <path d="M322 66q51 21 88 45l-8 8Q358 86 322 66Z" fill="#acc0b5" opacity=".9"/>
      <path d="M355 54q40 17 59 51" fill="none" stroke="#adbaa9" stroke-width="1.6" stroke-linecap="round"/>
      <path d="m404 104 13 1 8 9-7 10-13 2-9-7 2-10z" fill="#e3c088" stroke="#9d8462" stroke-width="1.35"/>
      <path d="m405 107 9-1 6 5-9 2-5 10-7-5z" fill="#f1d79f"/>
    </g>`
  }
);
phases.arcade.push(
  {label:'A tiny claw crane lowers its brass claw toward paper prizes',pos:'center',css:'la-extra-crane 1.13s both',svg:`
    <ellipse cx="369" cy="149" rx="99" ry="15" fill="#546952" opacity=".23"/>
    <path d="m302 137 63-23 70 12-66 22z" fill="#b8a579" stroke="#837552" stroke-width="1.35"/>
    <path d="m329 72 62 8 18-9v56l-23 11-57-12z" fill="#9d9fa0" stroke="#616b71" stroke-width="1.55"/>
    <path d="m391 80 18-9v56l-23 11z" fill="#697e87" stroke="#576975" stroke-width="1.1"/>
    <path d="m329 72 18-12 62 11-18 9z" fill="#c09370" stroke="#876951" stroke-width="1.4"/>
    <path d="m336 80 48 8v32l-48-10z" fill="#5a7e79" stroke="#4c665d" stroke-width="1.35"/>
    <path d="m338 87 13-6m-12 17 19-10" stroke="#b7c0a8" stroke-width="1.3" opacity=".65" fill="none"/>
    <path d="m337 108 8-5 9 7 7-3 8 10 12 2z" fill="#d2a270" stroke="#8c7052" stroke-width="1.2"/>
    <path d="m335 118 46 10m-32-6 7 2" stroke="#dec39a" stroke-width="2" stroke-linecap="round"/>
    <g class="la-alt-art"><path d="m361 85v14m-3-2-3 5 3 5m5-8 4 4-3 5" fill="none" stroke="#e5c692" stroke-width="1.55" stroke-linecap="round"/><circle cx="361" cy="99" r="1.8" fill="#ebd3a3"/></g>
  `},
  {label:'A miniature marquee flips up and its theater bulbs glow',pos:'center bottom',css:'la-extra-open .91s both',svg:`
    <ellipse cx="367" cy="150" rx="104" ry="13" fill="#4d6957" opacity=".23"/>
    <path d="m275 135 95-28 96 18-98 32z" fill="#a9a17d" stroke="#7e7d61" stroke-width="1.35"/>
    <path d="m300 131 131-16-1 14-130 16z" fill="#716d68" stroke="#5f625c" stroke-width="1.5"/>
    <path d="m329 114 19-27 30-3 22 26-36 21z" fill="#948878" stroke="#6e685c" stroke-width="1.35"/>
    <g class="la-alt-art"><path d="m311 74 101-13 11 44-100 17z" fill="#b87861" stroke="#795948" stroke-width="1.55"/><path d="m316 77 90-12 11 36-90 16z" fill="#e7cf99" stroke="#896b53" stroke-width="1.3"/><path d="m329 83 73-11 7 23-73 13z" fill="#5f7984" stroke="#53636a" stroke-width="1.2"/><path d="m346 94 12-8 13 3 12-11 10 7" fill="none" stroke="#b1c2a4" stroke-width="2.4" stroke-linecap="round"/><path d="m324 78 78-10m-72 44 80-13" stroke="#fff0be" stroke-width="2" stroke-dasharray="1 5" stroke-linecap="round"/></g>
  `}
);

const altFrames = `
@keyframes la-extra-open{0%{transform:scaleY(.55) rotate(-7deg);opacity:.4}75%{transform:scaleY(1.04) rotate(2deg);opacity:1}100%{transform:none;opacity:1}}
@keyframes la-extra-drawer{0%{transform:translate(12px,-14px);opacity:.3}100%{transform:none;opacity:1}}
@keyframes la-extra-fly{0%{transform:translate(-29px,-14px) scale(.85);opacity:.22}100%{transform:none;opacity:1}}
@keyframes la-extra-crane{0%{transform:translateY(-11px);opacity:.4}60%{transform:translateY(2px);opacity:1}100%{transform:none;opacity:1}}

@keyframes la-niagara-mist{0%{transform:translate(-4px,6px) scale(.77);opacity:.22}65%{transform:translate(2px,-3px) scale(1.04);opacity:1}100%{transform:none;opacity:1}}
@keyframes la-niagara-flow{from{stroke-dashoffset:18;opacity:.38}to{stroke-dashoffset:0;opacity:1}}
@keyframes la-pyramid-sun{0%{transform:translate(-10px,2px);opacity:.3}100%{transform:none;opacity:1}}
@keyframes la-pyramid-stand{0%{transform:scale(.87) translate(-6px,5px);opacity:.28}100%{transform:none;opacity:1}}
@keyframes la-liberty-sail{0%{transform:translate(-62px,16px);opacity:.18}20%{opacity:1}78%{transform:translate(3px,-.4px) rotate(-1deg)}100%{transform:none;opacity:1}}
@keyframes la-liberty-skyline{0%{transform:translateX(7px)}100%{transform:none}}
@keyframes la-liberty-wake{0%,19%{opacity:0;transform:scaleX(.3)}60%{opacity:.8;transform:none}100%{opacity:.48;transform:scaleX(1.08)}}
@keyframes la-niagara-ripple{0%{opacity:0;transform:scale(.4,.55)}30%{opacity:.56}100%{opacity:.42;transform:scale(1.08,1.12)}}
@keyframes la-liberty-spark{0%,50%{transform:scale(.7);opacity:.45}72%{transform:scale(1.27);opacity:1}100%{transform:none;opacity:1}}

@keyframes la-peak-step{0%{transform:translate(-9px,5px);opacity:.23}100%{transform:none;opacity:1}}
@keyframes la-coast-sail{0%{transform:translate(-18px,4px) rotate(-5deg);opacity:.38}72%{transform:translate(1px,-1px) rotate(4deg)}100%{transform:none;opacity:1}}
@keyframes la-vault-turn{0%{transform:rotate(-90deg)}70%{transform:rotate(12deg)}100%{transform:none}}
@keyframes la-scale-tilt{0%{transform:rotate(-9deg)}50%{transform:rotate(5deg)}78%{transform:rotate(-2deg)}100%{transform:none}}
@keyframes la-rover-roll{0%{transform:translate(-28px,8px) rotate(-7deg);opacity:.26}75%{transform:translate(2px,-1px) rotate(2deg)}100%{transform:none;opacity:1}}
@keyframes la-dome-open{0%{transform:rotate(23deg) scale(.85);opacity:.49}100%{transform:none;opacity:1}}
@keyframes la-screen-hop{0%{transform:translate(19px,1px)}50%{transform:translate(8px,-4px)}100%{transform:none}}
@keyframes la-pad-tap{0%{transform:translateY(-11px) rotate(-7deg);opacity:.51}66%{transform:translateY(1px) rotate(3deg)}100%{transform:none;opacity:1}}
`;
function withPhases(key, scene) {
  const variations = phases[key];
  function group(n, markup){return `<g class="scene-phase phase-${n}">${markup}</g>`;}
  const frames=group(0,scene.svg)+variations.map((q,i)=>group(i+1,q.svg)).join('');
  return {
    label:scene.label,
    backdrop:scene.backdrop,
    phaseLabels:[scene.label,...variations.map(q=>q.label)].map(label=>key==='money'?label+' in a bank vault':label),
    svg:scene.pose?`<g transform="${scene.pose}">${frames}</g>`:frames,
    css:scene.css+(key==='geography'?`
#daily-scene[data-scene="geography"].scene-move .la-falls-flow{stroke-dasharray:3 4;animation:la-niagara-flow 1s linear both}
#daily-scene[data-scene="geography"].scene-move .la-castillo{animation:la-pyramid-stand .95s both;transform-box:fill-box;transform-origin:center bottom}
#daily-scene[data-scene="geography"].scene-move .la-far-skyline{animation:la-liberty-skyline .8s ease-out both}
#daily-scene[data-scene="geography"].scene-move .la-ferry-wake{animation:la-liberty-wake .86s .15s both;transform-box:fill-box;transform-origin:right center}
#daily-scene[data-scene="geography"].scene-move .la-falls-ripple{animation:la-niagara-ripple .77s .27s both;transform-box:fill-box;transform-origin:center}
#daily-scene[data-scene="geography"].scene-move .la-liberty-torch{animation:la-liberty-spark 1.14s both;transform-box:fill-box;transform-origin:center bottom}
`:'')+variations.map((q,i)=>`#daily-scene[data-scene="${key}"].scene-move .phase-${i+1} .la-alt-art{animation:${q.css};transform-box:fill-box;transform-origin:${q.pos}}`).join('\n')+(altFrames.match(/@keyframes[^\n]+/g)??[]).filter(line=>variations.some(v=>line.includes(v.css.split(' ')[0]))||(key==='geography'&&/la-(?:liberty|niagara|pyramid)-/.test(line))).join('\n')
  };
}
export default Object.fromEntries(Object.entries({ geography, money, space, arcade }).map(([key, scene])=>[key,withPhases(key,scene)]));
