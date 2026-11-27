// Collapsed question on answered screens (game reveal + Dash answered): the existing "Q# of 6" / DASH label becomes a
// button with a ▸ that shows/hides the question text (#qbody). Collapsed by default so the answer is what you see first.
export const qToggleHead = (label, after = '') => `<div class="qhead"><button type="button" class="qtoggle" aria-expanded="false" aria-controls="qbody" aria-label="Show question">${label}<span class="qarrow" aria-hidden="true">▸</span></button>${after}</div>`;
export function bindQToggle(root) {
  const b = root.querySelector('.qtoggle'), body = root.querySelector('#qbody');
  if (!b || !body) return;
  body.hidden = true;
  b.onclick = () => {
    const open = body.hidden;
    body.hidden = !open;
    b.setAttribute('aria-expanded', String(open));
    b.setAttribute('aria-label', open ? 'Hide question' : 'Show question');
    b.querySelector('.qarrow').textContent = open ? '▾' : '▸';
  };
}
