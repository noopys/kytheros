// Inline in Ladder's existing page bundle. Scores and counts come only from
// the finished-player ranks response, never from guesses or estimated ranks.
const css = String.raw`
.ld-plot{display:flex;align-items:flex-end;justify-content:center;gap:4px;margin:16px 0 8px;line-height:1.2;text-align:center;color:var(--muted);font-variant-numeric:tabular-nums}
.ld-bin{flex:1 1 0;min-width:0;max-width:64px;font:700 12px/1.2 var(--round)}
.ld-stack{display:flex;flex-direction:column-reverse;align-items:center;gap:3px;padding-bottom:6px}
.ld-stack i{width:22px;max-width:80%;height:6px;border-radius:3px;background:var(--paper-deep)}
.ld-bin.ld-mine{color:var(--rust-deep);font-weight:800}
.ld-mine .ld-stack i{background:var(--rust)}
.ld-label{display:block;border-top:2px solid var(--line);padding-top:5px}
.ld-mine .ld-label{border-color:var(--rust)}
.ld-pointer{display:block;height:1.3em;font-size:11px;line-height:1.3;width:max-content;position:relative;left:50%;transform:translateX(-50%)}
.ld-scale{text-align:center;color:var(--muted);font-size:12px;line-height:1.3;margin:-4px 0 4px}
@media(forced-colors:active){.ld-stack i{border:2px solid CanvasText}.ld-mine .ld-stack i{background:Highlight}}
`;

const js = String.raw`
function ladderScoreBins({distribution, score, count, maxScore} = {}) {
  if (!Number.isSafeInteger(count) || count < 5 || !Number.isSafeInteger(score) ||
      !Number.isSafeInteger(maxScore) || maxScore < 1 ||
      !Array.isArray(distribution) || !distribution.length || distribution.length > maxScore+1) return null;
  const totals = new Map();
  let sum = 0;
  for (const row of distribution) {
    if (!row || !Number.isInteger(row.score) || row.score < 0 || row.score > maxScore ||
        !Number.isSafeInteger(row.count) || row.count < 0) return null;
    if (!row.count) continue;
    sum += row.count;
    totals.set(row.score, (totals.get(row.score) || 0) + row.count);
  }
  if (sum !== count || !totals.has(score)) return null;

  const low = Math.min(...totals.keys()), high = Math.max(...totals.keys());
  // Give three-digit ranges enough room on narrow phones.
  const span = high - low + 1;
  const width = span <= (high >= 100 ? 6 : 8) ? 1 : Math.ceil(span / (high >= 100 ? 3 : 4));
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
