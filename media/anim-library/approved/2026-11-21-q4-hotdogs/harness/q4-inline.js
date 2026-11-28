// Q4 test harness copy of inline.js (local only): plays the hot dog scene in the tower stage. Count runs UP from meta.from.
// ?anim=S plays it; add &t=1.9 to freeze at that time for a still (sets window.__ready).
import './inline.css';
const fmt = (n) => Number(n).toLocaleString('en-US');
const easeIO = (k) => k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
export async function playInline(q, res) {
  const qs = new URLSearchParams(location.search); const freeze = qs.has('t') ? Number(qs.get('t')) : null;
  // bring the stage into view first (on later questions the player is usually scrolled down to the card)
  if (window.scrollY > 40) window.scrollTo({ top: 0, behavior: 'instant' });
  const stage = document.getElementById('stage');
  const h0 = stage.clientHeight; const maxH = parseFloat(getComputedStyle(stage).maxHeight) || 420;
  const H1 = Math.max(h0, maxH);
  const { createHotdogScene, meta } = await import('./q4-hotdogs.js');
  const box = document.createElement('div'); box.className = 'kyi'; box.style.height = H1 + 'px'; box.style.bottom = 'auto';
  box.innerHTML = `<canvas class="kyi-cv"></canvas><div class="kyi-count"><b>${meta.from}</b><span>${q.unit ? q.unit.toUpperCase() : ''}</span></div>`;
  const prevTrans = stage.style.transition, prevOv = stage.style.overflow;
  stage.style.transition = 'none'; stage.style.overflow = 'hidden'; stage.classList.add('kyi-on'); stage.appendChild(box);
  const cv = box.querySelector('canvas'); const dpr = Math.min(3, window.devicePixelRatio || 1);
  const W = Math.round(box.clientWidth * dpr), H = Math.round(H1 * dpr); cv.width = W; cv.height = H;
  const sc = createHotdogScene({ canvas: cv, W, H, from: meta.from, to: res.guess, lite: qs.has('lite') });
  const num = box.querySelector('.kyi-count b'), cnt = box.querySelector('.kyi-count'), tw = document.getElementById('towerwrap');
  const frame = (t) => {
    const s = sc.update(t);
    if (num.dataset.v !== String(s.count)) { num.dataset.v = s.count; num.textContent = fmt(s.count); }
    const grow = easeIO(s.fadeIn) * (1 - easeIO(s.fadeOut));
    stage.style.height = (h0 + (H1 - h0) * grow) + 'px';
    cv.style.opacity = grow; cnt.style.opacity = grow; tw.style.opacity = 1 - grow;
    cnt.style.transform = `scale(${1 + 0.22 * Math.max(0, s.settle)})`;
  };
  if (freeze != null) { window.__seek = (t) => { frame(t); sc.render(); }; frame(freeze); sc.render(); await document.fonts.ready; window.__ready = true; await new Promise(() => {}); }
  frame(0); sc.render();
  await new Promise((resolve) => {
    const rec = window.__kyiRecord;
    let t0 = null;
    const loop = (now) => { if (t0 === null) t0 = now; const t = Math.min(sc.D, (now - t0) / 1000); frame(t); if (rec) window.__kyiRender = () => sc.render(); else sc.render();
      if (t >= sc.D) { resolve(); return; } requestAnimationFrame(loop); };
    window.__kyiStarted = true; requestAnimationFrame(loop);
  });
  sc.dispose(); box.remove(); delete window.__kyiRender;
  stage.classList.remove('kyi-on'); tw.style.opacity = ''; stage.style.height = h0 + 'px'; stage.style.overflow = prevOv;
  stage.offsetHeight; stage.style.transition = prevTrans;
}
