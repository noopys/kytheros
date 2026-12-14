// Inject css into <style>, button wherever a header button is wanted, html near the other dialogs,
// resultButton below the finished-run share controls, and js near </script>.
// On a successful share confirmation dispatch ladder:archive-unlocked or
// call window.LadderArchive.refresh(); the next archive open also rechecks.
const css=String.raw`
#ladder-archive-dialog{max-width:min(calc(100% - 28px),460px)}
.arch-plate{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:0 0 12px;border-bottom:1.5px dashed var(--line)}
.arch-plate h2{margin:0;font:800 24px/1.1 var(--round);letter-spacing:-.02em}
#ladder-archive-body:focus{outline:0}
#ladder-archive-body{margin:14px 0 0}
.arch-copy{color:var(--muted);font-size:14px;line-height:1.45;margin:4px 0 0}
.arch-empty{padding:14px 15px;border-radius:16px;background:var(--paper-hi);border:1.5px dashed var(--paper-deep)}
.arch-empty strong{font:800 18px/1.2 var(--round)}
.arch-ticket{display:grid;grid-template-columns:40px minmax(0,1fr) auto;align-items:center;gap:12px;width:100%;text-align:left;padding:10px 14px 10px 10px;margin:14px 0 0;min-height:60px;border-radius:16px;background:var(--paper-hi);border:1.5px solid var(--paper-edge);box-shadow:0 3px 0 var(--paper-deep);color:var(--ink);transition:transform .1s,box-shadow .1s}
.arch-ticket:active{transform:translateY(2px);box-shadow:0 1px 0 var(--paper-deep)}
.arch-ticket svg{width:40px;height:40px;padding:9px;border-radius:12px;background:var(--moss-soft);color:var(--moss-deep)}
.arch-ticket b{display:block;font:800 15px/1.2 var(--round)}
.arch-ticket small{display:block;color:var(--muted);font-size:13px;line-height:1.35;margin-top:2px}
.arch-ticket-tail{color:var(--muted);font:800 22px/1 var(--round)}
.arch-line{list-style:none;margin:12px 0 0;padding:0;display:grid;gap:8px}
.arch-line a{min-height:56px;display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:12px;align-items:center;padding:8px 14px 8px 8px;border-radius:14px;background:var(--paper-hi);border:1.5px solid var(--paper-edge);box-shadow:0 3px 0 var(--paper-deep);color:var(--ink);text-decoration:none}
.arch-line a:active{transform:translateY(2px);box-shadow:0 1px 0 var(--paper-deep)}
.arch-line a[aria-current]{border-color:var(--rust)}
.arch-index{display:grid;place-items:center;width:44px;height:38px;border-radius:10px;background:var(--moss);color:#f4f1dc;font:800 13px/1 var(--round);white-space:nowrap}
.arch-day-title{display:block;font-weight:750;font-size:15px;overflow-wrap:anywhere}
.arch-day-date{display:block;margin-top:2px;font-size:12px;color:var(--muted)}
.arch-end{font:800 20px/1 var(--round);color:var(--muted)}
.arch-cta{margin-top:12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.arch-park{margin:12px 0 0;display:inline-flex;min-height:44px;align-items:center;font-size:14px;font-weight:700}
@media(max-width:360px){.arch-ticket{gap:9px}.arch-line a{gap:9px}}
`;
const icon=String.raw`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M4 8.5h16V20H4zM3 4h18v4.5H3zM10 12.4h4"/></svg>`;
const button=String.raw`<button id="ladder-open-archive" class="icon-btn arch-svg-closed" type="button" aria-label="Puzzle archive" title="Puzzle archive">`+icon+`</button>`;
const resultButton=String.raw`<button id="ladder-result-archive" class="arch-ticket" type="button">`+icon+String.raw`<span><b id="ladder-arch-ticket-title">Puzzle archive</b><small id="ladder-arch-ticket-note">Share your result to unlock past ladders.</small></span><span class="arch-ticket-tail" aria-hidden="true">›</span></button>`;
const html=String.raw`<dialog id="ladder-archive-dialog" class="dialog" aria-labelledby="ladder-archive-title">
<div class="arch-plate"><h2 id="ladder-archive-title">Puzzle archive</h2><button id="ladder-close-archive" type="button" class="icon-btn" aria-label="Close puzzle archive" autofocus>×</button></div>
<div id="ladder-archive-body" aria-live="polite" tabindex="-1"><p class="arch-copy">Opening the archive…</p></div>
</dialog>`;
const js=String.raw`
(() => {
  const get=id=>document.getElementById(id);
  const dialog=get('ladder-archive-dialog');
  const body=get('ladder-archive-body');
  if(!dialog||!body)return;
  let request=null;
  let state=null;
  let freshGeneration=0;
  let focusReturn=null;
  const playingArchive=new URLSearchParams(location.search).has('day');
  const close=get('ladder-close-archive');
  function node(tag,text,cls){
    const el=document.createElement(tag);
    if(text!=null)el.textContent=text;
    if(cls)el.className=cls;
    return el;
  }
  function formatDate(date){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date||''))return '';
    const at=new Date(date+'T12:00:00Z');
    if(Number.isNaN(at.valueOf()))return '';
    return new Intl.DateTimeFormat('en',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'}).format(at);
  }
  function finishShare(){
    const a=get('share');
    const result=get('result');
    if(!a||!result||result.hidden){
      dialog.close();
      const next=get('guess');
      if(next&&!next.closest('[hidden]'))next.focus({preventScroll:true});
      else if(playingArchive)location.href='/';
      return;
    }
    dialog.close();
    a.focus({preventScroll:true});
    a.click();
  }
  function todayLink(text,cls){
    const a=node('a',text,cls);
    a.setAttribute('href','/');
    return a;
  }
  function availablePanel(title,desc){
    const el=node('div',null,'arch-empty');
    el.append(node('strong',title),node('p',desc,'arch-copy'));
    return el;
  }
  function updateTicket(){
    if(!state)return;
    const title=get('ladder-arch-ticket-title'),note=get('ladder-arch-ticket-note');
    if(title)title.textContent=state.unlocked?'Archive unlocked':'Puzzle archive';
    if(note)note.textContent=state.unlocked?'Open past ladders.':'Share your result to unlock past ladders.';
  }
  function draw(){
    if(!dialog.open||!state)return;
    if(!state.unlocked){
      body.replaceChildren(availablePanel('The archive is locked','Share your result to unlock past ladders.'));
      const box=node('div',null,'arch-cta');
      const result=get('result');
      if(playingArchive && (!result||result.hidden)) box.append(todayLink('Play today’s ladder','primary'));
      else{
        const act=node('button',result&&!result.hidden?'Share my result':'Back to my ladder','primary');
        act.type='button';act.addEventListener('click',finishShare);box.append(act);
      }
      body.append(box);return;
    }
    const days=Array.isArray(state.days)?state.days.filter(x=>Number.isSafeInteger(x?.day)&&x.day>0&&typeof x.title==='string').sort((a,b)=>b.day-a.day):[];
    if(!days.length){
      body.replaceChildren(availablePanel('No past ladders yet','The archive is unlocked. The first past ladder will show up when the next daily ladder opens.'));
      if(playingArchive)body.append(todayLink('Back to today’s ladder','arch-park'));
      return;
    }
    const list=node('ol',null,'arch-line');
    for(const p of days){
      const li=node('li');
      const a=node('a');
      a.href='/?day='+encodeURIComponent(p.day);
      if(Number(new URLSearchParams(location.search).get('day'))===p.day)a.setAttribute('aria-current','page');
      const copy=node('span');
      copy.append(node('span',p.title,'arch-day-title'));
      const date=formatDate(p.date);
      if(date){const time=node('time',date,'arch-day-date');time.dateTime=p.date;copy.append(time);}
      const tail=node('span','›','arch-end');tail.setAttribute('aria-hidden','true');
      a.append(node('span','#'+p.day,'arch-index'),copy,tail);li.append(a);list.append(li);
    }
    body.replaceChildren(node('p','Revisit a past ladder without changing today’s score.','arch-copy'),list);
    if(playingArchive)body.append(todayLink('Back to today’s ladder','arch-park'));
  }
  async function refresh(){
    try{
      const generation=freshGeneration;
      if(!request){
        const pending=fetch('/api/archive',{cache:'no-store',credentials:'same-origin'}).then(res=>{
          if(!res.ok)throw new Error('Archive unavailable');
          return res.json();
        }).finally(()=>{if(request===pending)request=null;});
        request=pending;
      }
      const next=await request;
      if(generation!==freshGeneration)return state;
      if(typeof next?.unlocked!=='boolean')throw new Error('Archive unavailable');
      state=next; updateTicket();draw();return state;
    }catch {
      if(!dialog.open)return null;
      body.replaceChildren(availablePanel('The archive didn’t load','Check your connection and try again.'));
      const box=node('div',null,'arch-cta');
      const retry=node('button','Try again','minor');retry.type='button';retry.addEventListener('click',refresh);box.append(retry);body.append(box);
      return null;
    }
  }
  function open(ev){
    if(dialog.open)return;
    focusReturn=ev?.currentTarget;
    body.replaceChildren(node('p','Opening the archive…','arch-copy'));
    dialog.showModal();
    if(state)draw();
    refresh();
  }
  for(const id of ['ladder-open-archive','ladder-result-archive'])get(id)?.addEventListener('click',open);
  close?.addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{
    if(focusReturn&&!focusReturn.closest('[hidden]')&&document.activeElement===document.body)focusReturn.focus({preventScroll:true});
    focusReturn=null;
  });
  window.addEventListener('ladder:archive-unlocked',()=>{
    freshGeneration++;request=null;
    state={unlocked:true,days:state?.days||[]};updateTicket();draw();refresh();
  });
  window.LadderArchive=Object.freeze({refresh,open});
})();
`;
export default {css,html,js,button,resultButton};
