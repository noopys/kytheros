import '@fontsource/press-start-2p/400.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/700.css';
import './range-preview.css';
import './tier-dist.css';
import { TIERS, TIER_ORDER } from './core.js';
import { emblemHtml, playTierPop, tierArt, warmTierArt } from './tiers.js';
import { playAnswerAnim, prefetchAnswerAnim, skipAnswerAnim } from './anim/index.js';
import { blockCanvas } from './pixel.js';
import { formatBound, rangeLabel, wholeNumber } from './range-input.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const panel = $('#panel'), motion = matchMedia('(prefers-reduced-motion: reduce)');
const KEY = 'kytheros:range-preview:v1';
let puzzle, state, release;
function save() { try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch {} }
function fresh() { return { date: puzzle.date, runId: crypto.randomUUID(), rounds: [], screen:'question', pending:null }; }
function load() {
  try { const s = JSON.parse(sessionStorage.getItem(KEY));
    if (s?.date === puzzle.date && typeof s.runId === 'string' && Array.isArray(s.rounds) && s.rounds.length <= puzzle.questions.length && s.rounds.every(r => r && TIERS[r.tier] && canonical(r.lo) && canonical(r.hi))) return s;
  } catch {} return fresh();
}
function canonical(n) { return typeof n === 'string' && wholeNumber(n) === n; }
async function api(path, data) {
  const res = await fetch('/api/range-preview/' + path, {
    credentials:'omit', cache:'no-store', ...(data ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)} : {}),
  });
  if (!res.ok) throw Object.assign(Error('Preview request failed'), { status:res.status });
  return res.json();
}
const tierRules = ['Exact single number','Width ≤20%¹','Width ≤50%','Width ≤80%','Any wider hit','Outside the range'];
$('#tier-guide').innerHTML = TIER_ORDER.map((k,i) => `<div class="guide-row">${emblemHtml(k)}<b>${TIERS[k].name}</b><span>${tierRules[i]}</span><strong>${TIERS[k].pts}</strong></div>`).join('') + '<p class="small">¹ A width of 1 always earns at least Platinum if it contains the answer.</p>';
$('#help').onclick = () => $('#helpdlg').showModal();
warmTierArt();
function total() { return state.rounds.reduce((n,r) => n + r.points, 0); }
function progress(i, end = false) {
  $('#progress').innerHTML = `<div class="hud"><span>${end ? 'RUN COMPLETE' : 'QUESTION ' + (i+1) + ' / ' + puzzle.questions.length}</span><strong>${total()} <small>PTS</small></strong></div><div class="rail" aria-hidden="true">${puzzle.questions.map((_,idx) => `<i class="${idx < state.rounds.length ? 'done' : idx === i ? 'active' : ''}"></i>`).join('')}</div>`;
}
function focusHeading() { const h = panel.querySelector('h2'); if (h) h.focus({preventScroll:true}); }
function clearScene() { release?.(); release = null; }
function drawQuestion(focus = false) {
  clearScene(); const i = state.rounds.length, q = puzzle.questions[i]; if (!q) return finish();
  progress(i);
  panel.innerHTML = `<div class="card question"><div class="q-flag"><span class="tiny">FIELD NOTE / ${String(i+1).padStart(2,'0')}</span><div class="artifact" aria-hidden="true"></div></div>
    <h2 tabindex="-1">${esc(q.q)}</h2>
    <form id="rangeform" novalidate autocomplete="off"><fieldset><legend>Your range <span class="unit">${esc(q.unit)}</span></legend>
    <div class="bounds"><label class="bound" for="low"><span>From</span><input id="low" name="lo" type="text" inputmode="numeric" enterkeyhint="next" spellcheck="false" maxlength="1400" placeholder="—" aria-describedby="field-error"></label>
    <span class="join" aria-hidden="true">→</span><label class="bound" for="high"><span>To</span><input id="high" name="hi" type="text" inputmode="numeric" enterkeyhint="go" spellcheck="false" maxlength="1400" placeholder="—" aria-describedby="field-error"></label></div>
    </fieldset><button type="button" id="exact" hidden>Use From as an exact guess</button><p id="field-error" role="alert"></p><button type="submit" class="primary" id="lock">Lock in range <span aria-hidden="true">→</span></button></form></div>`;
  const lo = $('#low'), hi = $('#high'), btn = $('#lock'), err = $('#field-error');
  const art = blockCanvas(q.icon, 64, 48, i + 1);
  if (art) panel.querySelector('.artifact').append(art);
  const exact = $('#exact');
  function updateEntry() {
    err.textContent=''; lo.removeAttribute('aria-invalid'); hi.removeAttribute('aria-invalid');
    const low = wholeNumber(lo.value);
    exact.hidden = low === null || !!hi.value.trim();
    if (!exact.hidden) exact.textContent = low.length <= 15 ? 'Use ' + formatBound(low) + ' exactly' : 'Use this number exactly';
  }
  [lo,hi].forEach(input => input.addEventListener('input', updateEntry));
  exact.onclick = () => { hi.value=lo.value; updateEntry(); btn.focus(); };
  lo.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); hi.focus(); } };
  function invalid(field, message) { field.setAttribute('aria-invalid','true'); err.textContent = message; field.focus(); }
  function lock(p) { exact.hidden=true; lo.value=p.lo; hi.value=p.hi; lo.readOnly=hi.readOnly=true; }
  if (state.pending && state.pending.round === i) {
    lock(state.pending); btn.textContent='Retry lock-in'; err.textContent='Your range is saved. Retry to see the result.';
  }
  $('#rangeform').onsubmit = async (e) => {
    e.preventDefault(); if (btn.disabled) return;
    const low = wholeNumber(lo.value), high = wholeNumber(hi.value);
    if (low === null) return invalid(lo, lo.value.trim() ? 'Use a whole number for From. For example, 1,000.' : 'Enter the start of your range.');
    if (high === null) return invalid(hi, hi.value.trim() ? 'Use a whole number for To. For example, 1,000.' : 'Enter the end of your range.');
    if (BigInt(low) > BigInt(high)) return invalid(hi, 'To must be at least From. Equal numbers make an exact guess.');
    const pending = state.pending = {runId:state.runId,round:i,lo:low,hi:high}; save(); lock(pending);
    btn.disabled=true; btn.textContent='Locking in…'; lo.blur(); hi.blur(); err.textContent='';
    let result;
    try { result = await api('guess', pending); }
    catch (error) {
      if (error.status === 409) {
        err.textContent='This run already has a different range locked. Start a new preview to play again.';
        btn.type='button'; btn.disabled=false; btn.textContent='Start a fresh preview';
        btn.onclick=()=>{state=fresh();save();drawQuestion(true);}; btn.focus(); return;
      }
      err.textContent='Couldn’t confirm your range. Retry with the same numbers.'; btn.textContent='Retry lock-in'; btn.disabled=false; btn.focus(); return; }
    const round = {...result, lo:low, hi:high}; state.rounds.push(round); state.pending=null; state.screen='reveal'; save();
    try { await animate(q,i,round); } finally { reveal(); }
  };
  prefetchAnswerAnim(q, {date:puzzle.date,index:i});
  if (focus) focusHeading();
}
async function animate(q,i,r) {
  if (motion.matches) return;
  panel.innerHTML = `<div class="card anim-card"><p class="tiny">RANGE LOCKED</p><b class="locked">${esc(rangeLabel(r.lo,r.hi))}</b>
    <div id="stage" class="stage"><div id="towerwrap"></div></div><button class="skip" type="button">Skip animation →</button></div>`;
  const stage=$('#stage'); let skipped=false, dismiss;
  const end=new Promise(resolve => {dismiss=resolve;});
  $('.skip').onclick=()=>{skipped=true; skipAnswerAnim(); dismiss();};
  // Count to the actual answer, not an invented midpoint or either bound. None of the daily "over" copy applies.
  release = await playAnswerAnim(q, null, {date:puzzle.date,index:i,guess:r.answer,keep:true});
  if (skipped) return;
  if (r.tier==='bust') {
    stage.insertAdjacentHTML('beforeend',`<div class="miss-pop"><img src="${tierArt('bust','lg')}" alt=""><b>BUST</b><span>Outside your range</span></div>`);
    await Promise.race([end,new Promise(done=>setTimeout(done,1050))]);
  } else await Promise.race([end,playTierPop(stage,{tier:r.tier,pts:r.points})]);
}
function distribution(r) {
  const d=r.dist, valid=d && Number.isSafeInteger(d.n) && d.n>0 && TIER_ORDER.every(k=>Number.isFinite(d.pct?.[k]));
  if (!valid) return '<p class="small dist-note">Preview distribution is not available yet.</p>';
  const max=Math.max(1,...TIER_ORDER.map(k=>d.pct[k]));
  return `<section class="td" aria-label="How preview runs scored on this question"><div class="td-h"><span>HOW RANGE PICKS SCORED</span><span class="td-n">${d.n} ${d.n===1?'run':'runs'}</span></div><div class="td-cols">${TIER_ORDER.map(k=>`<div class="td-c td-${k} ${r.tier===k?'mine':''}" aria-label="${TIERS[k].name}: ${d.pct[k]}%${r.tier===k?', your tier':''}"><b>${d.pct[k]}%</b><span class="td-bar"><i style="height:${d.pct[k]/max*100}%"></i></span>${emblemHtml(k)}<span class="tier-caption">${TIERS[k].name}</span></div>`).join('')}</div></section>`;
}
function reveal() {
  clearScene(); const i=state.rounds.length-1, q=puzzle.questions[i], r=state.rounds[i];
  progress(i);
  const a=BigInt(r.answer), low=BigInt(r.lo), high=BigInt(r.hi);
  const note=r.tier==='diamond'?'Right on the number.':r.tier==='bust'?(a<low?'The answer was below your range.':'The answer was above your range.'):'The answer is inside your range.';
  const last=i===puzzle.questions.length-1;
  panel.innerHTML=`<div class="card reveal"><div class="result-head"><p class="tiny">THE ANSWER</p><span id="reward" class="reward td-${r.tier}">${emblemHtml(r.tier)} ${TIERS[r.tier].name} <b>+${r.points}</b></span></div>
    <h2 tabindex="-1" class="answer" aria-describedby="reward insight">${formatBound(a)} <small>${esc(q.unit)}</small></h2><div class="range-read"><span>Your ${low===high?'guess':'range'}</span><strong>${esc(rangeLabel(r.lo,r.hi))}</strong></div>
    <p id="insight" class="insight">${note}</p><p class="fact">${esc(r.fact)} <a href="${esc(r.src)}" target="_blank" rel="noopener noreferrer">Source ↗</a></p>
    ${distribution(r)}<button class="primary next" type="button">${last?'See results':'Next question'} <span aria-hidden="true">→</span></button></div>`;
  $('.next').onclick=()=>{state.screen=last?'finish':'question'; save(); last?finish():drawQuestion(true);};
  focusHeading();
}
function finish() {
  clearScene(); progress(state.rounds.length-1,true);
  panel.innerHTML=`<div class="card finish"><span class="tiny">RANGE REPORT</span><h2 tabindex="-1">Your score</h2><div class="total">${total()} <small>/ ${puzzle.questions.length*100}</small></div>
    <ol class="results">${state.rounds.map((r,i)=>`<li><span>Q${i+1}</span>${emblemHtml(r.tier)}<b>${TIERS[r.tier].name}</b><strong>+${r.points}</strong></li>`).join('')}</ol>
    <button type="button" class="primary">Play again <span aria-hidden="true">↻</span></button><p class="small">A fresh run of the same six questions.</p></div>`;
  $('.finish button').onclick=()=>{state=fresh();save();drawQuestion(true);}; focusHeading();
}
async function start() {
  try { puzzle=await api('puzzle'); }
  catch { panel.innerHTML='<div class="card"><p role="alert">The preview couldn’t load.</p><button class="primary" type="button">Try again</button></div>'; panel.querySelector('button').onclick=start; return; }
  state=load(); save();
  if(state.screen==='finish' && state.rounds.length===puzzle.questions.length) finish();
  else if (state.screen==='reveal' && state.rounds.length) reveal();
  else drawQuestion();
}
start();
