// Share-button microinteraction: press → spring release → "✓ Copied!" morph → themed burst → light haptic.
// Pure DOM + Web Animations API. Touches only the share button; never the share text, URL or scoring.
// Notes: /workspace/made-of/share-animation-notes.md
import './share-fx.css';

const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let live;
function announce(msg) {
  if (!live) {
    live = document.createElement('div');
    live.className = 'sfx-sr'; live.setAttribute('role', 'status'); live.setAttribute('aria-live', 'polite');
    document.body.appendChild(live);
  }
  live.textContent = '';
  setTimeout(() => { live.textContent = msg; }, 30);
}

const CHECK = {
  // smooth stroked check for Made Of
  smooth: '<svg class="sfx-check" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12.5l5 5 10-11" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/></svg>',
  // 8x8 pixel check for Kytheros (crisp squares, revealed in steps)
  pixel: '<svg class="sfx-check px" viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true">' +
    [[0,4],[1,5],[2,6],[3,5],[4,4],[5,3],[6,2],[7,1]].map(([x, y], i) => `<rect x="${x}" y="${y}" width="1" height="1" style="--i:${i}"/>`).join('') + '</svg>',
};

const THEMES = {
  madeof: { check: 'smooth', colors: ['#FF6B3D', '#FFB23D', '#2E9E6B', '#3D7BFF', '#1F2A37', '#E84A8A'], shapes: ['dot', 'bar'], count: 16 },
  kytheros: { check: 'pixel', colors: ['#ffc21a', '#ffd95e', '#4cd137', '#ff5c8a', '#a99bff', '#eef0ff'], shapes: ['px', 'px', 'star'], count: 22 },
};

function burst(btn, theme) {
  const r = btn.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const n = theme.count;
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    const shape = theme.shapes[i % theme.shapes.length];
    p.className = 'sfx-p ' + shape;
    p.style.color = theme.colors[i % theme.colors.length];
    // start spread along the button, fly up/out in an arc
    const sx = cx + (Math.random() - 0.5) * r.width * 0.7, sy = cy + (Math.random() - 0.5) * r.height * 0.3;
    p.style.left = sx + 'px'; p.style.top = sy + 'px';
    document.body.appendChild(p);
    const ang = (-90 + (Math.random() - 0.5) * 150) * Math.PI / 180;
    const dist = 46 + Math.random() * 54;
    const dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist;
    const rot = (Math.random() - 0.5) * (shape === 'px' ? 0 : 540);
    const snap = shape === 'px' || shape === 'star';
    const dur = 560 + Math.random() * 180;
    const a = p.animate([
      { transform: 'translate(-50%,-50%) scale(.4)', opacity: 1 },
      { transform: `translate(calc(-50% + ${dx * .75}px), calc(-50% + ${dy * .75}px)) scale(1) rotate(${rot * .7}deg)`, opacity: 1, offset: .55 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + 26}px)) scale(.7) rotate(${rot}deg)`, opacity: 0 },
    ], { duration: dur, easing: snap ? 'steps(14, end)' : 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
    a.onfinish = a.oncancel = () => p.remove();
  }
}

/**
 * Wire a share button. Returns { done(kind), reset() }.
 *   kind: 'copied' | 'shared'.   opts: { theme: 'madeof'|'kytheros', copiedLabel, sharedLabel, announce: bool }
 */
export function shareFx(btn, opts = {}) {
  const theme = THEMES[opts.theme] || THEMES.madeof;
  btn.classList.add('sfx', 'sfx-' + (opts.theme || 'madeof'));
  const original = btn.innerHTML;
  btn.innerHTML = `<span class="sfx-label">${original}</span><span class="sfx-done" aria-hidden="true">${CHECK[theme.check]}<span class="sfx-txt"></span></span>`;
  const txt = btn.querySelector('.sfx-txt');
  let timer;

  const press = (e) => { if (e.button > 0) return; btn.classList.remove('sfx-bounce'); btn.classList.add('sfx-press'); };
  const release = () => {
    if (!btn.classList.contains('sfx-press')) return;
    btn.classList.remove('sfx-press');
    if (RM()) return;
    void btn.offsetWidth; btn.classList.add('sfx-bounce');
  };
  btn.addEventListener('pointerdown', press);
  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointercancel', release);
  btn.addEventListener('pointerleave', release);
  btn.addEventListener('animationend', (e) => { if (e.animationName === 'sfx-bounce') btn.classList.remove('sfx-bounce'); });

  function reset() { clearTimeout(timer); btn.classList.remove('sfx-on'); }
  function done(kind = 'copied') {
    clearTimeout(timer);
    txt.textContent = kind === 'shared' ? (opts.sharedLabel || 'Shared!') : (opts.copiedLabel || 'Copied!');
    btn.classList.remove('sfx-on'); void btn.offsetWidth; btn.classList.add('sfx-on');
    if (!RM()) {
      burst(btn, theme);
      try { navigator.vibrate?.(12); } catch {}
    }
    if (opts.announce !== false) announce(kind === 'shared' ? 'Result shared' : 'Result copied to clipboard');
    timer = setTimeout(reset, 1800);
  }
  return { done, reset };
}
