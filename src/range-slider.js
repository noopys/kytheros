// The same scale on every question. The slider is a shortcut, not an input limit.
import { wholeNumber, formatBound } from './range-input.js';

const LAST = 10000;
const stops = [[0, 0, '0'], [0.16, 10, '10'], [0.44, 100, '100'], [0.78, 1000, '1k'], [1, LAST, '10k']];
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const segment = (n, index) => stops.findIndex((point, i) => i > 0 && n <= point[index]);
export function sliderPosition(value) {
  const n = clamp(Number(value), 0, LAST);
  const i = segment(n, 1);
  const [[x0, n0], [x1, n1]] = stops.slice(i - 1, i + 1);
  if (n === n1) return x1;
  const t = n0 ? Math.log(n / n0) / Math.log(n1 / n0) : n / n1;
  return x0 + t * (x1 - x0);
}
export function sliderNumber(position) {
  const x = clamp(position, 0, 1);
  const i = segment(x, 0);
  const [[x0, n0], [x1, n1]] = stops.slice(i - 1, i + 1);
  const t = (x - x0) / (x1 - x0);
  const v = n0 ? n0 * (n1 / n0) ** t : n1 * t;
  const step = v >= 5000 ? 100 : v >= 1000 ? 25 : v >= 100 ? 5 : 1;
  return Math.round(v / step) * step;
}

export const rangeSliderHtml = `
  <div class="rslider" id="range-slider" role="group" aria-label="Drag to select a range">
    <div class="rslider-plot">
      <div class="rslider-track" aria-hidden="true">
        <div class="rslider-fill"></div>
        ${stops.map(([x]) => `<i style="left:${x * 100}%"></i>`).join('')}
      </div>
      <div class="rslider-knobs">
        <span class="rslider-knob" data-end="0" role="slider" tabindex="0" aria-label="Min slider" aria-describedby="range-slider-hint"></span>
        <span class="rslider-knob" data-end="1" role="slider" tabindex="0" aria-label="Max slider" aria-describedby="range-slider-hint"></span>
      </div>
    </div>
    <div class="rslider-ticks" aria-hidden="true">
      ${stops.map(([x, , label]) => `<span style="left:${x * 100}%">${label}</span>`).join('')}
    </div>
    <span class="rslider-sr" id="range-slider-hint">Use arrow keys to adjust by one. Type in Min or Max for any exact whole number, including values outside the slider.</span>
  </div>`;

export function bindRangeSlider(root, fields, exact) {
  const plot = root.querySelector('.rslider-plot');
  const track = root.querySelector('.rslider-track');
  const handles = [...root.querySelectorAll('[role="slider"]')];
  const read = () => fields.map(field => wholeNumber(field.value));
  const viewValue = (value, i) => value === null ? i * LAST : clamp(Number(value), 0, LAST);
  let lastEdited = 0;
  let drag;
  function paint() {
    const values = read();
    const positions = values.map((n, i) => sliderPosition(viewValue(n, i)));
    const valid = values.every(n => n !== null) && BigInt(values[0]) <= BigInt(values[1]);
    root.toggleAttribute('data-selected', valid);
    root.toggleAttribute('data-equal', valid && values[0] === values[1]);
    // Very tight but unequal ranges still have two separately grabbable handles.
    root.toggleAttribute('data-close', valid && values[0] !== values[1] &&
      (positions[1] - positions[0]) * track.clientWidth < 36);
    root.style.setProperty('--r-low', positions[0] * 100 + '%');
    root.style.setProperty('--r-high', positions[1] * 100 + '%');
    handles.forEach((el, i) => {
      const min = i && values[0] !== null ? viewValue(values[0], 0) : 0;
      const max = !i && values[1] !== null ? viewValue(values[1], 1) : LAST;
      const n = viewValue(values[i], i);
      el.setAttribute('aria-valuemin', Math.min(min, n));
      el.setAttribute('aria-valuemax', Math.max(max, n));
      el.setAttribute('aria-valuenow', n);
      const out = values[i] !== null && (BigInt(values[i]) < 0n || BigInt(values[i]) > LAST);
      el.setAttribute('aria-valuetext', values[i] === null ? 'Not set' : formatBound(values[i]) + (out ? ', outside slider scale' : ''));
      el.toggleAttribute('data-set', values[i] !== null);
    });
    const n = values[lastEdited] ?? values[1 - lastEdited];
    exact.disabled = n === null;
    if (n === null) exact.removeAttribute('aria-description');
    else exact.setAttribute('aria-description', 'Use ' + formatBound(n) + ' for both Min and Max');
    exact.toggleAttribute('data-exact', valid && values[0] === values[1]);
  }
  function write(i, value) {
    fields[i].value = formatBound(value);
    fields[i].dispatchEvent(new Event('input', { bubbles: true }));
  }
  function writeBoth(a, b, active) {
    write(1 - active, active ? a : b);
    write(active, active ? b : a);
  }
  function setEnd(i, value) {
    const other = read()[1 - i];
    const v = BigInt(value);
    // Never rewrite or round the other bound. It may have been entered by hand.
    const limited = other !== null && (i ? v < BigInt(other) : v > BigInt(other)) ? BigInt(other) : v;
    write(i, limited);
  }
  fields.forEach((field, i) => field.addEventListener('input', () => { lastEdited = i; paint(); }));
  exact.addEventListener('click', () => {
    const values = read();
    const n = values[lastEdited] ?? values[1 - lastEdited];
    if (n !== null) writeBoth(n, n, lastEdited);
  });

  function posAt(clientX, rect) { return clamp((clientX - rect.left) / rect.width, 0, 1); }
  plot.addEventListener('pointerdown', event => {
    if (drag || !event.isPrimary || event.button !== 0) return;
    const rect = track.getBoundingClientRect();
    if (!rect.width) return;
    const values = read();
    const x = posAt(event.clientX, rect);
    const places = values.map((n, i) => sliderPosition(viewValue(n, i)));
    const distances = places.map(p => Math.abs(rect.left + p * rect.width - event.clientX));
    const blank = values.every(n => n === null);
    const onKnob = !blank && Math.min(...distances) <= 25;
    const close = root.hasAttribute('data-close');
    let choice = distances[0] <= distances[1] ? 0 : 1;
    if (onKnob && close && distances.every(d => d <= 25)) {
      const hit = distances.map((d, i) => {
        const knob = handles[i].getBoundingClientRect();
        return Math.hypot(d, event.clientY - (knob.top + knob.height / 2));
      });
      choice = hit[0] <= hit[1] ? 0 : 1;
    }
    const ambiguous = onKnob && root.hasAttribute('data-equal');
    if (!blank && !onKnob && values.includes(null)) choice = values.indexOf(null);
    drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, rect, x, blank,
      choice: ambiguous ? null : choice, onKnob, places, moved: false, lastEdited,
      before: fields.map(field => [field.value, field.getAttribute('aria-invalid')]) };
    plot.setPointerCapture(event.pointerId);
    root.setAttribute('data-dragging', '');
  });
  plot.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    if (!drag.moved && (Math.abs(dx) < 5 || Math.abs(event.clientY - drag.startY) > Math.abs(dx))) return;
    if (!drag.moved && fields.includes(document.activeElement)) document.activeElement.blur();
    drag.moved = true;
    drag.choice ??= dx < 0 ? 0 : 1;
    const x = posAt(event.clientX, drag.rect);
    if (drag.blank) {
      const a = sliderNumber(drag.x), b = sliderNumber(x);
      writeBoth(Math.min(a, b), Math.max(a, b), b < a ? 0 : 1);
    } else {
      const p = drag.onKnob ? drag.places[drag.choice] + (event.clientX - drag.startX) / drag.rect.width : x;
      setEnd(drag.choice, sliderNumber(p));
    }
  });
  function end(event, tap) {
    if (!drag || drag.id !== event.pointerId) return;
    const d = drag;
    drag = null;
    root.removeAttribute('data-dragging');
    if (!tap && d.moved) {
      fields.forEach((field, i) => {
        const [value, invalid] = d.before[i];
        field.value = value;
        field.dispatchEvent(new Event('input', { bubbles: true }));
        if (invalid !== null) field.setAttribute('aria-invalid', invalid);
      });
      lastEdited = d.lastEdited;
      paint();
    }
    if (!tap || d.moved || Math.hypot(event.clientX - d.startX, event.clientY - d.startY) > 8) return;
    if (d.onKnob && (d.choice === null || read()[d.choice] !== null)) return;
    const n = sliderNumber(d.onKnob ? d.places[d.choice] : posAt(event.clientX, d.rect));
    if (fields.includes(document.activeElement)) document.activeElement.blur();
    if (d.blank) writeBoth(n, n, 0);
    else setEnd(d.choice, n);
  }
  plot.addEventListener('pointerup', e => end(e, true));
  plot.addEventListener('pointercancel', e => end(e, false));
  plot.addEventListener('lostpointercapture', e => end(e, false));

  handles.forEach((el, i) => el.addEventListener('keydown', e => {
    const n = BigInt(read()[i] ?? i * LAST);
    let value;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') value = n + 1n;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') value = n - 1n;
    else if (e.key === 'Home') value = 0n;
    else if (e.key === 'End') value = BigInt(LAST);
    else if (e.key === 'PageUp') value = n + 100n;
    else if (e.key === 'PageDown') value = n - 100n;
    else return;
    e.preventDefault();
    // Outside the drag scale, small keyboard nudges still preserve the typed magnitude.
    if (n >= 0n && n <= LAST) value = BigInt(clamp(Number(value), 0, LAST));
    setEnd(i, value);
  }));
  paint();
}
