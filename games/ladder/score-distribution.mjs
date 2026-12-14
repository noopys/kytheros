// Inline in Ladder's existing page bundle. Scores and counts come only from
// the finished-player ranks response, never from guesses or estimated ranks.
const css = String.raw`
.ld-plot{display:flex;align-items:flex-end;justify-content:center;margin:14px 0 10px;line-height:1.2;text-align:center;color:var(--muted);font-variant-numeric:tabular-nums}
.ld-bin{flex:1 1 0;min-width:0;max-width:76px;font-size:12px}
.ld-stack{display:flex;flex-direction:column;align-items:center;gap:3px;padding-bottom:7px}
.ld-stack i{width:7px;height:7px;border-radius:50%;background:#78869c}
.ld-bin.ld-mine{color:var(--blue);font-weight:750}
.ld-mine .ld-stack i{background:var(--blue)}
.ld-mine .ld-stack i:first-child{background:var(--paper2);outline:2px solid var(--orange);outline-offset:-1px}
.ld-label{display:block;border-top:1px solid var(--line);padding-top:5px}
.ld-mine .ld-label{border-color:var(--blue);box-shadow:inset 0 2px var(--blue)}
.ld-pointer{display:block;height:1.3em;font-size:11px;line-height:1.3;width:max-content;position:relative;left:50%;transform:translateX(-50%)}
.ld-scale{text-align:center;color:var(--muted);font-size:12px;line-height:1.3;margin:-5px 0 12px}
@media(forced-colors:active){.ld-stack i{border:2px solid CanvasText}.ld-mine .ld-stack i:first-child{outline:2px solid Highlight;outline-offset:1px}}
`;

const js = String.raw`
function ladderScoreBins({distribution, score, count} = {}) {
  if (!Number.isSafeInteger(count) || count < 5 || !Number.isSafeInteger(score) ||
      !Array.isArray(distribution) || !distribution.length || distribution.length > 51) return null;
  const totals = new Map();
  let sum = 0;
  for (const row of distribution) {
    if (!row || !Number.isInteger(row.score) || row.score < 0 || row.score > 50 ||
        !Number.isSafeInteger(row.count) || row.count < 0) return null;
    if (!row.count) continue;
    sum += row.count;
    totals.set(row.score, (totals.get(row.score) || 0) + row.count);
  }
  if (sum !== count || !totals.has(score)) return null;

  const low = Math.min(...totals.keys()), high = Math.max(...totals.keys());
  // Leave room for 'You' and two-digit ranges even on the narrowest phones.
  const span = high - low + 1;
  const width = span <= 8 ? 1 : Math.ceil(span / 4);
  const bins = [];
  for (let start = low; start <= high; start += width) {
    const end = Math.min(high, start + width - 1);
    let n = 0;
    for (let i = start; i <= end; i++) n += totals.get(i) || 0;
    bins.push({label:start === end ? String(start) : start + '–' + end,
      n, mine:start <= score && score <= end});
  }
  const unit = Math.ceil(Math.max(...bins.map(bin => bin.n)) / 8);
  return {bins, unit, totals};
}

function renderLadderDistribution(container, data) {
  if (!container) return;
  container.hidden = true;
  container.replaceChildren();
  const chart = data && ladderScoreBins(data);
  if (!chart) return;
  const {bins, unit, totals} = chart;
  const num = n => n.toLocaleString('en-US');
  const make = (tag, cls, value) => {
    const node = document.createElement(tag);
    node.className = cls;
    if (value != null) node.textContent = value;
    return node;
  };
  const plot = make('div','ld-plot');
  plot.setAttribute('role','img');
  const summary = [...totals].sort((a,b)=>a[0]-b[0]).map(([s,n]) =>
    num(n) + ' scored ' + s + (s === data.score ? ', including you' : '')).join('; ');
  plot.setAttribute('aria-label', num(data.count) + ' finishers. ' + summary + '.');
  for (const bin of bins) {
    const column = make('div','ld-bin' + (bin.mine ? ' ld-mine' : ''));
    column.title = bin.label + ': ' + num(bin.n) + (bin.n === 1 ? ' player' : ' players');
    const stack = make('div','ld-stack');
    for (let i = 0; i < Math.ceil(bin.n / unit); i++) stack.append(make('i',''));
    column.append(stack, make('span','ld-label',bin.label), make('span','ld-pointer',bin.mine ? 'You' : ''));
    plot.append(column);
  }
  container.append(plot);
  if (unit > 1) container.append(make('div','ld-scale','Each dot represents up to ' + num(unit) + ' players'));
  container.hidden = false;
}
`;

export default {css, js};
