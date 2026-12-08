// Single over-guess callout over the 3D stage (or the tower stage if no scene played).
import './over-flash.css';

const LINE = 'You get no points for going over in Kytheros';
const DURATION_MS = 1500;
const DURATION_RM_MS = 1200;

const stageOf = (el) => el?.closest?.('#stage') || (el?.id === 'stage' ? el : document.getElementById('stage'));

export function overFlashPlayed() {
  return stageOf() ? stageOf().dataset.overFlashed === '1' : false;
}

export function resetOverFlash() {
  const s = stageOf();
  if (s) delete s.dataset.overFlashed;
}

export function playOverFlash(container, { title: titleText = 'OVER!', line: lineText = LINE } = {}) {
  return new Promise((resolve) => {
    if (!container) { resolve(); return; }
    const stage = stageOf(container);
    if (stage) stage.dataset.overFlashed = '1';
    const flash = document.createElement('div');
    flash.className = 'kyi-over-flash';
    const banner = document.createElement('div');
    banner.className = 'kyi-over-banner';
    banner.setAttribute('data-over-flash', '1');
    const title = document.createElement('b');
    title.textContent = titleText;
    const line = document.createElement('span');
    line.textContent = lineText;
    banner.append(title, line);
    container.append(flash, banner);
    let reduce = false;
    try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch {}
    setTimeout(() => { flash.remove(); banner.remove(); resolve(); }, reduce ? DURATION_RM_MS : DURATION_MS);
  });
}
