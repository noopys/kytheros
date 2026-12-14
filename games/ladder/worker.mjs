import page from './page.mjs';
import puzzles from './puzzles.mjs';

const CANONICAL = 'https://ladder.kytheros.app';
const START_DATE = '2026-12-13';
const DAY_MS = 86400000;
const PACIFIC = new Intl.DateTimeFormat('en-CA', {timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'});
const COOKIE = '__Host-ladder';
const TOKEN = /^[A-Za-z0-9_-]{43}$/;
const SHARE = /^[A-Za-z0-9_-]{16}$/;
const MAX_BODY = 1024;
const encoder = new TextEncoder();
const SECURITY_HEADERS = {
  'X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'strict-origin-when-cross-origin',
  'X-Frame-Options':'DENY',
  'Permissions-Policy':'camera=(), microphone=(), geolocation=()',
};
const PAGE_CSP = "default-src 'none'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; font-src 'self' data:; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";

function dateInPacific(now) {
  const parts=Object.fromEntries(PACIFIC.formatToParts(now).map(({type,value})=>[type,value]));
  return parts.year+'-'+parts.month+'-'+parts.day;
}
function getDay(start=START_DATE, now=new Date()) {
  const startMs = /^\d{4}-\d{2}-\d{2}$/.test(start) ? Date.parse(start+'T00:00:00Z') : NaN;
  const date=dateInPacific(now);
  if(!Number.isFinite(startMs) || new Date(startMs).toISOString().slice(0,10)!==start) throw new Error('Invalid START_DATE');
  return {day:Math.floor((Date.parse(date+'T00:00:00Z')-startMs)/DAY_MS)+1,date,startMs};
}
function dateFor(startMs, day){ return new Date(startMs+(day-1)*DAY_MS).toISOString().slice(0,10); }
function roundFor(puzzle){return puzzle?.rounds?.[0];}
function publicPuzzle(puzzle, day,date) {
  const round=roundFor(puzzle);
  return {day,date,title:puzzle.title,blurb:puzzle.blurb,scene:puzzle.scene,
    rounds:[{label:round.label,metric:round.metric,unit:round.unit,size:round.entries.length, ...(round.scope?{scope:round.scope}:{})}]};
}
function normalize(s){
  return s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase()
    .replace(/['’‘]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
}
function randomToken(length){
  const bytes=crypto.getRandomValues(new Uint8Array(length));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
async function digest(token){
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(token))), x=>x.toString(16).padStart(2,'0')).join('');
}
function cookieToken(req){
  const matches=(req.headers.get('cookie')||'').split(';').map(x=>x.trim()).filter(x=>x.startsWith(COOKIE+'='));
  if(matches.length!==1)return null;
  const token=matches[0].slice(COOKIE.length+1);
  return TOKEN.test(token)?token:null;
}
function cookieHeader(token) { return COOKIE+'='+token+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=31536000'; }
function locality(req){
  const cf=req.cf??{};
  const country=typeof cf.country==='string'&&/^[A-Z]{2}$/.test(cf.country)&&!['XX','T1'].includes(cf.country)?cf.country:null;
  const city=typeof cf.city==='string'?cf.city.trim().slice(0,80):'';
  const region=typeof cf.regionCode==='string'&&/^[A-Za-z0-9-]{1,12}$/.test(cf.regionCode)?cf.regionCode.toUpperCase():'';
  if(!city || !country || !normalize(city))return [country,null,null];
  // US/Canada/Australia generally have many distinct cities with the same name.
  if(['US','CA','AU'].includes(country)&&!region)return [country,null,null];
  return [country,region+'|'+normalize(city),city];
}
function json(body,status=200,extra={}){
  return new Response(JSON.stringify(body),{status,headers:{...SECURITY_HEADERS,'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...extra}});
}
function err(error,status, extra={}) { return json({error,...extra},status); }
function db(env){ if(!env.DB)throw new Error('DB binding missing'); return env.DB; }
function selectRun(env, player,day){return db(env).prepare('SELECT * FROM runs WHERE player=? AND day=?').bind(player,day).first();}
async function session(req,env,day,create=false){
  const token=cookieToken(req);
  let player=token?await digest(token):null;
  let row=player?await selectRun(env,player,day):null;
  if(row||!create)return {row,player};
  let setCookie=null;
  if(!player || !await db(env).prepare('SELECT 1 FROM runs WHERE player=? LIMIT 1').bind(player).first()){
    const issued=randomToken(32);
    player=await digest(issued);
    setCookie=cookieHeader(issued);
  }
  await db(env).prepare("INSERT OR IGNORE INTO runs(player,day,status) VALUES(?,?,'playing')").bind(player,day).run();
  row=await selectRun(env,player,day);
  if(!row)throw new Error('Could not re-read run');
  return {row,player,setCookie};
}
function stepsOf(row) { return JSON.parse(row.steps); }
function seenCount(entries,value) { return entries.filter(x=>x.value<value).length; }
function viewRun(row,round){
  const steps=stepsOf(row);
  return {
    day:row.day, version:row.version, status:row.status, score:row.score, round:0, steps,
    failure:row.failure?JSON.parse(row.failure):null,
    remaining:row.status==='playing' && steps.length ? seenCount(round.entries,steps.at(-1).value):null,
    ...(row.status==='playing'?{}:{sources:Array.isArray(round.source)?round.source:round.source?[round.source]:[]}),
  };
}
function textGuess(guess,steps,entries) {
  const key=normalize(guess);
  if(!key)return null;
  const target=entries.find(e=>[e.name,...(e.aliases??[])].some(alias=>normalize(alias)===key));
  if(!target)return null;
  const {name,value}=target;
  const last=steps.at(-1);
  if(steps.some(s=>s.name===name))return {failure:{guess:name,reason:'duplicate',name,value}};
  if(last&&value>=last.value)return {failure:{guess:name,reason:value===last.value?'equal':'larger',name,value}};
  const next=[...steps,{name,value}];
  return {steps:next,status:seenCount(entries,value)===0?'complete':'playing'};
}
function requiredJSON(req) {
  return /^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||'');
}
async function bodyOf(req) {
  if(!requiredJSON(req))return {error:err('Expected JSON.',415)};
  const size=req.headers.get('content-length');
  if(size!==null&&(!/^\d+$/.test(size)||Number(size)>MAX_BODY))return {error:err('Request is too large.',413)};
  if(!req.body)return {error:err('Missing request body.',400)};
  const reader=req.body.getReader(), chunks=[];
  let n=0;
  try {
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      n+=value.byteLength;
      if(n>MAX_BODY){await reader.cancel();return {error:err('Request is too large.',413)};}
      chunks.push(value);
    }
    const buf=new Uint8Array(n);let pos=0;
    for(const chunk of chunks){buf.set(chunk,pos);pos+=chunk.length;}
    const v=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buf));
    if(!v || typeof v!=='object'||Array.isArray(v))throw new Error('not object');
    return {v};
  }catch{return {error:err('Invalid JSON.',400)};}
}
function isSameSite(req,url,env) {
  const origin=req.headers.get('origin');
  const canonical=env.PUBLIC_ORIGIN||CANONICAL;
  return req.headers.get('sec-fetch-site')!=='cross-site'&&(!origin||origin===url.origin||origin===canonical);
}
async function updateRun(env,req,row,expected,steps,status,failure,round){
  const done=status!=='playing';
  const loco=done?locality(req):[null,null,null];
  const r=await db(env).prepare("UPDATE runs SET version=version+1,status=?,steps=?,failure=?,score=?,country=?,locality=?,locality_label=?,finished_at=? WHERE player=? AND day=? AND status='playing' AND version=?")
    .bind(status,JSON.stringify(steps),failure?JSON.stringify(failure):null,steps.length,...loco,done?Date.now():null,row.player,row.day,expected).run();
  const next=await selectRun(env,row.player,row.day);
  if(!next)throw new Error('Run update result missing');
  if(!r.meta?.changes)return err('Your run changed in another tab.',409,{run:viewRun(next,round)});
  return json({run:viewRun(next,round)});
}
async function rankings(env,row,day){
  const sql=db(env);
  const summary=await sql.prepare('SELECT COUNT(*) AS count, AVG(score) AS average, MAX(score) AS highest FROM runs WHERE day=? AND finished_at IS NOT NULL').bind(day).first();
  const count=summary?.count??0;
  const average=summary?.average==null?null:Math.round(summary.average*10)/10;
  const base={count,average,highest:summary?.highest??null,rank:null,localRank:null,localLabel:null};
  if(!row || row.finished_at===null)return base;
  const top=await sql.prepare('SELECT steps FROM runs WHERE day=? AND finished_at IS NOT NULL ORDER BY score DESC, finished_at ASC, player ASC LIMIT 1').bind(day).first();
  const rank=await sql.prepare('SELECT COUNT(*)+1 AS rank FROM runs WHERE day=? AND finished_at IS NOT NULL AND score>?').bind(day,row.score).first();
  base.rank=rank?.rank??null;
  if(row.country&&row.locality){
    const local=await sql.prepare('SELECT COUNT(*) AS count, SUM(CASE WHEN score>? THEN 1 ELSE 0 END)+1 AS rank FROM runs WHERE day=? AND finished_at IS NOT NULL AND country=? AND locality=?').bind(row.score,day,row.country,row.locality).first();
    if(local?.count>=5){base.localRank=local.rank;base.localLabel=row.locality_label;}
  }
  if(top)base.topSequence=stepsOf(top);
  return base;
}
async function share(env,row,calendar){
  if(!row || row.finished_at===null)return err('Finish your run before sharing.',409);
  let code=row.share_code;
  for(let i=0;!code&&i<3;i++){
    const candidate=randomToken(12);
    await db(env).prepare('UPDATE OR IGNORE runs SET share_code=? WHERE player=? AND day=? AND share_code IS NULL AND finished_at IS NOT NULL').bind(candidate,row.player,row.day).run();
    code=(await selectRun(env,row.player,row.day))?.share_code;
  }
  if(!code)throw new Error('Could not create share');
  const base=env.PUBLIC_ORIGIN||CANONICAL;
  const url=base+'/s/'+code;
  const text='Ladder #'+row.day+' · '+row.score+' rung'+(row.score===1?'':'s')+'\n'+'🟫'.repeat(Math.min(row.score,12))+(row.status==='bust'?'✕':'')+'\n'+url;
  return json({url,text,date:dateFor(calendar.startMs,row.day)});
}
function escapeHtml(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
function html(body,status=200,extra={}) {return new Response(body,{status,headers:{...SECURITY_HEADERS,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':PAGE_CSP,'Cache-Control':'no-store',...extra}});}
async function readShare(env,code){
  if(!SHARE.test(code))return null;
  return db(env).prepare('SELECT day, score, status, steps FROM runs WHERE share_code=? AND finished_at IS NOT NULL').bind(code).first();
}
function sharePage(base,code,result){
  const description='A run of '+result.score+' rung'+(result.score===1?'':'s')+' on Ladder #'+result.day+'. How low can you go?';
  const meta='<meta property="og:title" content="Ladder #'+result.day+'"><meta property="og:description" content="'+escapeHtml(description)+'"><meta property="og:url" content="'+escapeHtml(base+'/s/'+code)+'"><meta name="robots" content="noindex">';
  return page.replace(/<meta\s+[^>]*\bproperty\s*=\s*["']og:(?:title|description|url)["'][^>]*>/gi,'')
    .replace(/<title>.*?<\/title>/is,'<title>Ladder #'+result.day+' | Shared run</title>')
    .replace(/<\/head>/i,meta+'</head>');
}

async function route(req,env){
  const u=new URL(req.url), {pathname:path}=u;
  const calendar=getDay(env.START_DATE??START_DATE);
  const {day,date}=calendar;
  const puzzle=puzzles[day-1], round=roundFor(puzzle);
  const base=env.PUBLIC_ORIGIN||CANONICAL;
  if(req.method==='GET' || req.method==='HEAD'){
    if(path==='/' || path==='/index.html')return html(req.method==='HEAD'?null:page);
    if(path.startsWith('/s/')){
      const code=path.slice(3), result=await readShare(env,code);
      if(!result)return html(req.method==='HEAD'?null:page,404);
      return html(req.method==='HEAD'?null:sharePage(base,code,result));
    }
    if(path==='/api/health')return json({ok:!!round,day,date,days:puzzles.length}, round?200:503);
    if(path.startsWith('/api/share/')){
      const result=await readShare(env,path.slice('/api/share/'.length));
      if(!result)return err('Share not found.',404);
      const sharedPuzzle=puzzles[result.day-1];
      return json({day:result.day,date:dateFor(calendar.startMs,result.day),title:sharedPuzzle?.title??'Ladder',unit:roundFor(sharedPuzzle)?.unit??'',score:result.score,status:result.status,steps:stepsOf(result)});
    }
    if(path.startsWith('/api/') && !round)return err('There is no new ladder today.',404);
    if(path==='/api/puzzle')return json(publicPuzzle(puzzle,day,date));
    if(path==='/api/run'){
      if(req.method==='HEAD')return json({});
      const {row,setCookie}=await session(req,env,day,true);
      return json({run:viewRun(row,round),puzzle:publicPuzzle(puzzle,day,date)},200,setCookie?{'Set-Cookie':setCookie}:{});
    }
    if(path==='/api/ranks'){const {row}=await session(req,env,day);return json(await rankings(env,row,day));}
    return err('Not found.',404);
  }
  if(!['/api/guess','/api/advance','/api/share'].includes(path))return err('Not found.',404);
  if(req.method!=='POST')return json({error:'Method not allowed.'},405,{Allow:'POST'});
  if(!round)return err('There is no new ladder today.',404);
  if(!isSameSite(req,u,env))return err('Invalid origin.',403);
  const {v,error}=await bodyOf(req); if(error)return error;
  if(v.day!==undefined&&v.day!==day)return err('A new daily ladder is open. Refresh to play it.',409);
  const {row}=await session(req,env,day);
  if(!row)return err('Start a run first.',409);
  if(path==='/api/share')return share(env,row,calendar);
  const {version}=v;
  if(!Number.isSafeInteger(version)||version<0)return err('Invalid run version.',400);
  if(row.status!=='playing'||row.version!==version)return err('Your run changed in another tab.',409,{run:viewRun(row,round)});
  const steps=stepsOf(row);
  if(path==='/api/advance')return updateRun(env,req,row,version,steps,'stopped',null,round);
  if(typeof v.guess!=='string'||!v.guess.trim()||v.guess.length>120)return err('Enter a name up to 120 characters.',400,{run:viewRun(row,round)});
  const attempt=textGuess(v.guess,steps,round.entries);
  if(!attempt)return err('No match. Check the spelling and try again.',422,{run:viewRun(row,round)});
  if(attempt.failure)return updateRun(env,req,row,version,steps,'bust',attempt.failure,round);
  return updateRun(env,req,row,version,attempt.steps,attempt.status,null,round);
}

export default {async fetch(req,env){
  try{return await route(req,env);}
  catch(e){console.error('Ladder request failed',e?.message??String(e));return err('Ladder is temporarily unavailable.',503);}
}};
export {dateInPacific,getDay,normalize,textGuess};
