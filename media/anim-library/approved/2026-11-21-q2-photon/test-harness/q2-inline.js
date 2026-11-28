// Q2 TEST COPY of inline.js (local only, for recording the photon scene; the integrator wires the real one).
// LOCAL PROTOTYPE: answer animation rendered in place inside the game's tower stage (no overlay, no extra HUD).
// The canvas is transparent so the site's starry sky shows through; the count uses the site's gold .big number style.
// ?anim=S -> ship scene (animated). ?anim=S&scene=ui -> old static diorama still.
import './inline.css';
const fmt = (n) => Number(n).toLocaleString('en-US');
const easeIO = (k) => k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
export async function playInline(q, res) {
  const qs = new URLSearchParams(location.search);
  if (qs.get('still') != null) return playStill2(q, res, qs);
  const stage = document.getElementById('stage');
  const h0 = stage.clientHeight; const maxH = parseFloat(getComputedStyle(stage).maxHeight) || 420;
  const H1 = Math.max(h0, maxH);
  const box = document.createElement('div'); box.className = 'kyi'; box.style.height = H1 + 'px'; box.style.bottom = 'auto';
  box.innerHTML = `<canvas class="kyi-cv"></canvas><div class="kyi-count"><b>0</b><span>${q.unit ? q.unit.toUpperCase() : ''}</span></div>`;
  const { createPhotonScene, TL } = await import('./q2-photon.js');
  const prevTrans = stage.style.transition, prevOv = stage.style.overflow;
  stage.style.transition = 'none'; stage.style.overflow = 'hidden'; stage.classList.add('kyi-on'); stage.appendChild(box);
  const cv = box.querySelector('canvas'); const dpr = Math.min(3, window.devicePixelRatio || 1);
  const W = Math.round(box.clientWidth * dpr), H = Math.round(H1 * dpr); cv.width = W; cv.height = H;
  cv.getContext('webgl2', { alpha: true, antialias: true, preserveDrawingBuffer: true });   // test harness only (screenshots)
  const sc = createPhotonScene({ canvas: cv, W, H, from: 0, to: res.guess });
  const num = box.querySelector('.kyi-count b'), cnt = box.querySelector('.kyi-count'), tw = document.getElementById('towerwrap');
  const frame = (t) => {
    const s = sc.update(t);
    if (num.dataset.v !== String(s.count)) { num.dataset.v = s.count; num.textContent = fmt(s.count); }
    const grow = easeIO(s.fadeIn) * (1 - easeIO(s.fadeOut));
    stage.style.height = (h0 + (H1 - h0) * grow) + 'px';
    cv.style.opacity = grow; cnt.style.opacity = grow; tw.style.opacity = 1 - grow;
    cnt.style.transform = `scale(${1 + 0.22 * Math.max(0, s.settle)})`;
  };
  frame(0); sc.render();
  await new Promise((resolve) => {
    const rec = window.__kyiRecord;   // recorder drives rendering itself (one render per captured frame)
    let t0 = null;
    const loop = (now) => { if (t0 === null) t0 = now; const t = Math.min(sc.D, (now - t0) / 1000); frame(t); if (rec) window.__kyiRender = () => sc.render(); else sc.render();
      if (t >= sc.D) { resolve(); return; } requestAnimationFrame(loop); };
    window.__kyiStarted = true; requestAnimationFrame(loop);
  });
  sc.dispose(); box.remove(); delete window.__kyiRender;
  stage.classList.remove('kyi-on'); tw.style.opacity = ''; stage.style.height = h0 + 'px'; stage.style.overflow = prevOv;
  stage.offsetHeight; stage.style.transition = prevTrans;
}

async function playStill(q, qs) {
  const n = qs.get('n') ?? '19'; const stage = document.getElementById('stage');
  const maxH = parseFloat(getComputedStyle(stage).maxHeight) || 420; stage.style.height = maxH + 'px'; stage.classList.add('kyi-still');
  const box = document.createElement('div'); box.className = 'kyi';
  box.innerHTML = `<canvas class="kyi-cv"></canvas><div class="kyi-count"><b>${n}</b><span>${q.unit ? q.unit.toUpperCase() : ''}</span></div>`;
  stage.appendChild(box); const cv = box.querySelector('canvas'); const dpr = window.devicePixelRatio || 1;
  const W = Math.round(box.clientWidth * dpr), H = Math.round(box.clientHeight * dpr); cv.width = W; cv.height = H;
  await new Promise((done) => { window.__SF = { canvas: cv, W, H, half: Number(qs.get('half') || 40), target: (qs.get('tgt') || '-1,1,-3').split(',').map(Number), done }; import('./style-ui.js'); });
  await document.fonts.ready; window.__ready = true; await new Promise(() => {});
}

// still: render the scene at time t=?still (seconds) and hold, for the style frame
async function playStill2(q, res, qs) {
  const stage = document.getElementById('stage'); const maxH = parseFloat(getComputedStyle(stage).maxHeight) || 420;
  stage.style.transition = 'none'; stage.style.height = maxH + 'px'; stage.style.overflow = 'hidden'; stage.classList.add('kyi-still');
  const box = document.createElement('div'); box.className = 'kyi';
  box.innerHTML = `<canvas class="kyi-cv"></canvas><div class="kyi-count"><b>0</b><span>${q.unit ? q.unit.toUpperCase() : ''}</span></div>`;
  stage.appendChild(box); const cv = box.querySelector('canvas'); const dpr = window.devicePixelRatio || 1;
  const W = Math.round(box.clientWidth * dpr), H = Math.round(box.clientHeight * dpr); cv.width = W; cv.height = H;
  const { createPhotonScene } = await import('./q2-photon.js');
  cv.getContext('webgl2', { alpha: true, antialias: true, preserveDrawingBuffer: true });   // test harness only (screenshots)
  const sc = createPhotonScene({ canvas: cv, W, H, from: 0, to: res.guess });
  const s = sc.update(Number(qs.get('still') || 1.6)); box.querySelector('.kyi-count b').textContent = fmt(s.count); sc.render();
  await document.fonts.ready; window.__ready = true; await new Promise(() => {});
}
