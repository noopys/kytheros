import shareImage from './share-og.mjs';
import page from './page.mjs';
import puzzles from './puzzles.mjs';
import {scoreText} from './score-words.mjs';
import {isTimedDaily,TURN_MS} from './turn-clock.mjs';
import {track,landingCookies,firstTouch,sharedVisit,clearShared,shareLanding,finishWithAttribution} from './analytics.mjs';

const CANONICAL = 'https://ladder.kytheros.app';
const START_DATE = '2026-12-13';
const DAY_MS = 86400000;
const PACIFIC = new Intl.DateTimeFormat('en-CA', {timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'});
const COOKIE = '__Host-ladder';
const TOKEN = /^[A-Za-z0-9_-]{43}$/;
const SHARE = /^[A-Za-z0-9_-]{16}$/;
const MAX_BODY = 1024;
const PERCENTILE_MIN = 5;
const encoder = new TextEncoder();
const SECURITY_HEADERS = {
  'X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'strict-origin-when-cross-origin',
  'X-Frame-Options':'DENY',
  'Permissions-Policy':'camera=(), microphone=(), geolocation=()',
};
const PAGE_CSP = "default-src 'none'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline' https://kytheros.app; connect-src 'self' https://kytheros.app; img-src 'self' data: https://kytheros.app; font-src 'self' data:; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";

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
function directionOf(round){return round?.direction==='asc'?'asc':'desc';}
function publicPuzzle(puzzle, day,date) {
  const round=roundFor(puzzle);
  const direction=directionOf(round), asc=direction==='asc';
  return {day,date,title:puzzle.title,blurb:puzzle.blurb,scene:puzzle.scene,
    rounds:[{label:round.label,metric:round.metric,unit:round.unit,size:round.entries.length,maxScore:remainingCount(round.entries),
      direction, ruleLabel:round.ruleLabel??(asc?'Lower → higher':'Higher → lower'),
      startHint:round.startHint??(asc?'Start with the smallest one you know.':'Start with the biggest one you know.'),
      nextHint:round.nextHint??(asc?'Go larger than':'Go smaller than'),
      ...(round.scope?{scope:round.scope}:{})}]};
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
function withCookies(res,cookies){ for(const c of cookies)res.headers.append('Set-Cookie',c); return res; }
function db(env){ if(!env.DB)throw new Error('DB binding missing'); return env.DB; }
function selectRun(env, player,day,archive=false){
  const query=archive?'SELECT * FROM archive_runs WHERE player=? AND day=?':'SELECT * FROM runs WHERE player=? AND day=?';
  return db(env).prepare(query).bind(player,day).first();
}
async function playerOf(req){const token=cookieToken(req);return token?digest(token):null;}
async function archiveUnlocked(env,player){
  return !!(player&&await db(env).prepare('SELECT 1 FROM archive_unlocks WHERE player=?').bind(player).first());
}
function dayParam(raw){
  if(typeof raw==='number')return Number.isSafeInteger(raw)&&raw>0?raw:null;
  return typeof raw==='string'&&/^[1-9]\d{0,8}$/.test(raw)?Number(raw):null;
}
function archivePuzzle(calendar,raw){
  const day=dayParam(raw);
  if(!day||day>=calendar.day)return null;
  const puzzle=puzzles[day-1],round=roundFor(puzzle);
  return round?{puzzle,round,day,date:dateFor(calendar.startMs,day)}:null;
}
async function archiveSession(env,player,day,create=false){
  if(create)await db(env).prepare("INSERT OR IGNORE INTO archive_runs(player,day,status) VALUES(?,?,'playing')").bind(player,day).run();
  return selectRun(env,player,day,true);
}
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
  const write=await db(env).prepare("INSERT OR IGNORE INTO runs(player,day,status) VALUES(?,?,'playing')").bind(player,day).run();
  row=await selectRun(env,player,day);
  if(!row)throw new Error('Could not re-read run');
  return {row,player,setCookie,created:!!write.meta?.changes};
}
function storedSteps(row) { return JSON.parse(row.steps); }
// Keep persisted timing metadata out of answer history, best runs, and share data.
function stepsOf(row) { return storedSteps(row).map(({name,value})=>({name,value})); }
function turnDeadline(row){
  if(row.status!=='playing'||!isTimedDaily(row.day))return null;
  const deadline=storedSteps(row).at(-1)?.deadline;
  return Number.isSafeInteger(deadline)?deadline:null;
}
function follows(value,last,direction) { return direction==='asc'?value>last:value<last; }
// Two entries with the same value offer different answers, but only one point.
function remainingCount(entries,last,direction) {
  const values=new Set();
  for(const {value} of entries)if(last===undefined||follows(value,last,direction))values.add(value);
  return values.size;
}
function viewRun(row,round,archive=false){
  const steps=stepsOf(row), timed=!archive&&isTimedDaily(row.day);
  const deadline=timed?turnDeadline(row):null;
  return {
    ...(timed?{timed:true,deadline,serverNow:Date.now()}:{}),
    day:row.day, version:row.version, status:row.status, score:row.score, round:0, steps, ...(archive?{archive:true}:{}),
    failure:row.failure?JSON.parse(row.failure):null,
    remaining:row.status==='playing'?remainingCount(round.entries,steps.at(-1)?.value,directionOf(round)):null,
    ...(row.status==='playing'?{}:{sources:Array.isArray(round.source)?round.source:round.source?[round.source]:[]}),
  };
}
// Frozen round arrays can be reused across requests. A collision is a free
// retry even if an unchecked future edition slips through review.
const lookups=new WeakMap();
function lookup(entries){
  if(lookups.has(entries))return lookups.get(entries);
  const byName=new Map();
  for(const entry of entries){
    for(const name of [entry.name,...(entry.aliases??[])]){
      const key=normalize(name);
      byName.set(key,byName.has(key)&&byName.get(key)!==entry ? null : entry);
    }
  }
  // Reserve an unqualified homonym for a follow-up, never the first row.
  const qualifiers=new Map();
  for(const {name} of entries){
    const match=name.match(/^(.+) \(([^()]+)\)$/);
    if(!match)continue;
    const base=normalize(match[1]);
    if(!qualifiers.has(base))qualifiers.set(base,[]);
    qualifiers.get(base).push(match[2]);
  }
  for(const [base,choices] of qualifiers)if(choices.length>1&&!byName.has(base))
    byName.set(base,{retry:'Which one? Add '+choices.join(' or ')+' to the name.'});
  lookups.set(entries,byName);
  return byName;
}
function textGuess(guess,steps,entries,direction='desc') {
  const key=normalize(guess);
  if(!key)return null;
  const target=lookup(entries).get(key);
  if(target===null)return {retry:'That name fits several entries. Try a fuller name.'};
  if(target?.retry)return target;
  if(!target)return null;
  const {name,value}=target;
  const last=steps.at(-1);
  if(steps.some(s=>s.name===name))return {failure:{guess:name,reason:'duplicate',name,value}};
  if(last&&value===last.value)return {retry:'That ties your last answer. Try another.'};
  if(last&&!follows(value,last.value,direction))return {failure:{guess:name,reason:direction==='asc'?'smaller':'larger',name,value}};
  const next=[...steps,{name,value}];
  return {steps:next,status:remainingCount(entries,value,direction)===0?'complete':'playing'};
}
function requiredJSON(req) {
  return /^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||'');
}
async function bodyOf(req,limit=MAX_BODY) {
  if(!requiredJSON(req))return {error:err('Expected JSON.',415)};
  const size=req.headers.get('content-length');
  if(size!==null&&(!/^\d+$/.test(size)||Number(size)>limit))return {error:err('Request is too large.',413)};
  if(!req.body)return {error:err('Missing request body.',400)};
  const reader=req.body.getReader(), chunks=[];
  let n=0;
  try {
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      n+=value.byteLength;
      if(n>limit){await reader.cancel();return {error:err('Request is too large.',413)};}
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
async function updateRun(env,req,row,expected,steps,status,failure,round,archive=false,ctx){
  const done=status!=='playing', now=Date.now();
  const timed=!archive&&isTimedDaily(row.day);
  const saved=timed&&!done?steps.map((step,i)=>i===steps.length-1?{...step,deadline:now+TURN_MS}:step):steps;
  const common=[status,JSON.stringify(saved),failure?JSON.stringify(failure):null,steps.length];
  const stamp=done?(failure?.reason==='timeout'?turnDeadline(row):now):null, where=[row.player,row.day,expected];
  const d=db(env);
  const update=archive?d.prepare("UPDATE archive_runs SET version=version+1,status=?,steps=?,failure=?,score=?,finished_at=? WHERE player=? AND day=? AND status='playing' AND version=?")
    .bind(...common,stamp,...where)
    :d.prepare("UPDATE runs SET version=version+1,status=?,steps=?,failure=?,score=?,country=?,locality=?,locality_label=?,finished_at=? WHERE player=? AND day=? AND status='playing' AND version=?")
      .bind(...common,...(done?locality(req):[null,null,null]),stamp,...where);
  const {write,cookies,converted}=done&&!archive
    ?await finishWithAttribution(req,d,ctx,update,row,stamp,steps.length)
    :{write:await update.run(),cookies:[]};
  const next=await selectRun(env,row.player,row.day,archive);
  if(!next)throw new Error('Run update result missing');
  if(!write.meta?.changes)return err('Your ladder changed in another tab.',409,{run:viewRun(next,round,archive)});
  if(!archive){
    if(steps.length>row.score){
      if(row.score===0)track(env,ctx,req,row,'game_started');
      track(env,ctx,req,row,'question_answered',{question:steps.length});
    }
    if(done)track(env,ctx,req,row,'game_finished',{score:steps.length,outcome:failure?.reason==='timeout'?'timeout':status,...firstTouch(req),...(converted?{via_share:true}:{})});
  }
  return withCookies(json({run:viewRun(next,round,archive)}),cookies);
}
function timeoutRun(env,req,row,round,ctx){
  return updateRun(env,req,row,row.version,stepsOf(row),'stopped',{reason:'timeout'},round,false,ctx);
}
async function rankings(env,row,day,unlocked){
  const sql=db(env);
  const summary=await sql.prepare('SELECT COUNT(*) AS count, AVG(score) AS average, MAX(score) AS highest FROM runs WHERE day=? AND finished_at IS NOT NULL').bind(day).first();
  const count=summary?.count??0;
  const average=summary?.average==null?null:Math.round(summary.average*10)/10;
  const base={count,average,highest:summary?.highest??null,rank:null,localRank:null,localLabel:null,
    percentile:null,betterThan:null,lower:null,enough:count>=PERCENTILE_MIN,unlocked};
  if(!row || row.finished_at===null)return base;
  const top=await sql.prepare('SELECT steps FROM runs WHERE day=? AND finished_at IS NOT NULL ORDER BY score DESC, finished_at ASC, player ASC LIMIT 1').bind(day).first();
  // One grouped read gives the comparison and chart the same snapshot, includes ties,
  // excludes unfinished/archive play, and contains counts only (no player identifiers).
  const rank=await sql.prepare(`
    WITH scores AS (
      SELECT score, COUNT(*) AS n FROM runs
      WHERE day=? AND finished_at IS NOT NULL GROUP BY score ORDER BY score
    )
    SELECT SUM(CASE WHEN score>? THEN n ELSE 0 END)+1 AS rank,
      SUM(CASE WHEN score<? THEN n ELSE 0 END) AS lower, SUM(n) AS total,
      1.0*SUM(score*n)/SUM(n) AS average, MAX(score) AS highest,
      json_group_array(json_object('score',score,'count',n)) AS bins
    FROM scores
  `).bind(day,row.score,row.score).first();
  base.rank=rank?.rank??null;
  if(rank?.total){
    base.count=rank.total;
    base.average=Math.round(rank.average*10)/10;
    base.highest=rank.highest;
    base.enough=rank.total>=PERCENTILE_MIN;
  }
  if(base.enough&&rank?.bins){
    base.lower=rank.lower??0;
    base.betterThan=base.percentile=Math.floor(100*base.lower/rank.total);
    base.distribution=JSON.parse(rank.bins);
  }
  if(row.country&&row.locality){
    const local=await sql.prepare('SELECT COUNT(*) AS count, SUM(CASE WHEN score>? THEN 1 ELSE 0 END)+1 AS rank FROM runs WHERE day=? AND finished_at IS NOT NULL AND country=? AND locality=?').bind(row.score,day,row.country,row.locality).first();
    if(local?.count>=5){base.localRank=local.rank;base.localLabel=row.locality_label;}
  }
  if(top)base.topSequence=stepsOf(top);
  return base;
}
async function share(env,row,calendar){
  if(!row || row.finished_at===null)return err('Finish your ladder before sharing.',409);
  let code=row.share_code;
  for(let i=0;!code&&i<3;i++){
    const candidate=randomToken(12);
    await db(env).prepare('UPDATE OR IGNORE runs SET share_code=? WHERE player=? AND day=? AND share_code IS NULL AND finished_at IS NOT NULL').bind(candidate,row.player,row.day).run();
    code=(await selectRun(env,row.player,row.day))?.share_code;
  }
  if(!code)throw new Error('Could not create share');
  const base=env.PUBLIC_ORIGIN||CANONICAL;
  const url=base+'/s/'+code;
  const {title,scene}=puzzles[row.day-1]??{};
  const round=roundFor(puzzles[row.day-1]);
  const rule=round.ruleLabel||'highest → lowest';
  const perfect=row.score===remainingCount(round.entries);
  const prompt=perfect?'Perfect order! Can you match it?':'Can you beat my score?';
  const text='Ladder #'+row.day+' · '+scoreText(row.score,scene)+' in order\n'+title+
    '\n'+round.metric+' · '+rule+'\n'+prompt+'\n'+url;
  return json({code,url,text,date:dateFor(calendar.startMs,row.day)});
}
async function confirmShare(req,env,code,ctx){
  if(typeof code!=='string'||!SHARE.test(code))return err('Invalid share code.',400);
  const player=await playerOf(req);
  if(!player)return err('This share belongs to another browser.',403);
  const owned=await db(env).prepare('SELECT player,day,score FROM runs WHERE player=? AND share_code=? AND finished_at IS NOT NULL').bind(player,code).first();
  if(!owned)return err('This share belongs to another browser.',403);
  const write=await db(env).prepare('INSERT OR IGNORE INTO archive_unlocks(player,unlocked_at) VALUES(?,?)').bind(player,Date.now()).run();
  track(env,ctx,req,owned,'share_clicked',{score:owned.score,confirmed:true});
  return json({unlocked:true,...(write.meta?.changes===0?{alreadyUnlocked:true}:{})});
}
function escapeHtml(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
function html(body,status=200,extra={}) {return new Response(body,{status,headers:{...SECURITY_HEADERS,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':PAGE_CSP,'Cache-Control':'no-store',...extra}});}
async function readShare(env,code){
  if(!SHARE.test(code))return null;
  return db(env).prepare('SELECT player, day, score, status, steps FROM runs WHERE share_code=? AND finished_at IS NOT NULL').bind(code).first();
}
function sharePage(base,code,result){
  const {title:topic,scene}=puzzles[result.day-1]??{};
  const score=scoreText(result.score,scene);
  const title='Ladder #'+result.day+' · '+score;
  const round=roundFor(puzzles[result.day-1]);
  const description=[topic,round?.metric,round?.ruleLabel,score+' in order'].filter(Boolean).join(' · ');
  const meta='<meta property="og:title" content="'+escapeHtml(title)+'">'
    +'<meta property="og:description" content="'+escapeHtml(description)+'">'
    +'<meta property="og:url" content="'+escapeHtml(base+'/s/'+code)+'">'
    +'<meta property="og:image" content="'+escapeHtml(base+'/share-card.png')+'">'
    +'<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">'
    +'<meta property="og:image:alt" content="Ladder. A tabletop arcade, mechanical solar system and lighthouse.">'
    +'<meta name="twitter:card" content="summary_large_image"><meta name="robots" content="noindex">';
  return page.replace(/<meta\s+[^>]*\bproperty\s*=\s*["']og:(?:title|description|url)["'][^>]*>/gi,'')
    .replace(/<title>.*?<\/title>/is,'<title>Ladder #'+result.day+' | Shared score</title>')
    .replace(/<\/head>/i,meta+'</head>');
}

// Previews are stateless. Reconstruct only the canonical names already played.
// Never issue a daily cookie, store a run, or expose the answer list.
async function preview(req,env,url,calendar,offset,api){
  const day=calendar.day+offset,puzzle=puzzles[day-1],round=roundFor(puzzle);
  const read=req.method==='GET'||req.method==='HEAD';
  if(!api&&read)return html(req.method==='HEAD'?null:page,round?200:404,{'X-Robots-Tag':'noindex'});
  if(!round)return err('That day hasn’t been scheduled yet.',404);
  const steps=[],direction=directionOf(round);
  function state(status='playing',failure=null){
    return {day,steps,score:steps.length,version:steps.length,status,failure,round:0,
      remaining:status==='playing'?remainingCount(round.entries,steps.at(-1)?.value,direction):null};
  }
  if(read&&api==='run')return json({puzzle:publicPuzzle(puzzle,day,dateFor(calendar.startMs,day)),run:state()});
  if(req.method!=='POST'||!['guess','advance'].includes(api))return err('Not found.',404);
  if(!isSameSite(req,url,env))return err('Invalid origin.',403);
  const {v,error}=await bodyOf(req,65536);
  if(error)return error;
  if(v.day!==day)return err('The preview changed at midnight. Reload to play.',409);
  if(!Array.isArray(v.names)||v.names.length>round.entries.length)return err('Invalid preview.',400);
  const index=lookup(round.entries);
  for(const name of v.names){
    const item=typeof name==='string'&&index.get(normalize(name));
    if(!item||item.name!==name||steps.length&&!follows(item.value,steps.at(-1).value,direction))return err('Reload this preview.',409);
    steps.push({name,value:item.value});
  }
  if(api==='advance')return json({run:state('stopped')});
  if(typeof v.guess!=='string'||v.guess.length>120)return err('Enter a name up to 120 characters.',400);
  const attempt=textGuess(v.guess,steps,round.entries,direction);
  if(!attempt||attempt.retry)return err(attempt?.retry||'No match on this list. Try another answer.',422,{run:state()});
  if(attempt.failure)return json({run:state('bust',attempt.failure)});
  steps.push(attempt.steps.at(-1));
  return json({run:state(attempt.status)});
}

async function route(req,env,ctx){
  const arrivedAt=Date.now();
  const u=new URL(req.url), {pathname:path}=u;
  const calendar=getDay(env.START_DATE??START_DATE);
  const ahead=path.match(/^\/preview([1-9]\d*)?(?:\/api\/(run|guess|advance))?\/?$/);
  if(ahead)return preview(req,env,u,calendar,Number(ahead[1]||1),ahead[2]);
  const {day,date}=calendar;
  const puzzle=puzzles[day-1], round=roundFor(puzzle);
  const base=env.PUBLIC_ORIGIN||CANONICAL;
  if(req.method==='GET' || req.method==='HEAD'){
    if(path==='/share-card.png')return new Response(req.method==='HEAD'?null:Uint8Array.from(atob(shareImage),c=>c.charCodeAt(0)),{
      headers:{...SECURITY_HEADERS,'Content-Type':'image/png','Cache-Control':'public, max-age=86400'},
    });
    if(path==='/' || path==='/index.html')return req.method==='HEAD'?html(null):withCookies(html(page),landingCookies(req));
    if(path.startsWith('/s/')){
      const code=path.slice(3), result=await readShare(env,code);
      if(!result)return html(req.method==='HEAD'?null:page,404);
      if(req.method==='HEAD')return html(null);
      const cookies=result.player===await playerOf(req)?[]:await shareLanding(req,db(env),ctx,code);
      return withCookies(html(sharePage(base,code,result)),cookies);
    }
    // build is the games/ladder tree scripts/deploy.sh shipped, so a deploy can tell whether main is really live.
    if(path==='/api/health')return json({ok:!!round,day,date,days:puzzles.length,build:env.LADDER_BUILD||null}, round?200:503);
    if(path.startsWith('/api/share/')){
      const result=await readShare(env,path.slice('/api/share/'.length));
      if(!result)return err('Share not found.',404);
      const sharedPuzzle=puzzles[result.day-1];
      const date=dateFor(calendar.startMs,result.day);
      return json({today:result.day===day,day:result.day,date,title:sharedPuzzle?.title??'Ladder',scene:sharedPuzzle?.scene??null,
        puzzle:sharedPuzzle?publicPuzzle(sharedPuzzle,result.day,date):null,
        unit:roundFor(sharedPuzzle)?.unit??'',score:result.score,status:result.status,steps:stepsOf(result)});
    }
    if(path==='/api/order'){
      const number=dayParam(u.searchParams.get('day'));
      const player=await playerOf(req);
      if(!number||number>day||!player)return err('Finish the round first.',403);
      const practice=u.searchParams.get('practice')==='1';
      const saved=await selectRun(env,player,number,practice);
      if(!saved||saved.finished_at===null)return err('Finish the round first.',403);
      const played=roundFor(puzzles[number-1]);
      const rows=played.entries.map(({name,value})=>({name,value}));
      return json({rows:directionOf(played)==='asc'?rows.reverse():rows});
    }
    if(path==='/api/archive'){
      const unlocked=await archiveUnlocked(env,await playerOf(req));
      const latestPast=Math.min(puzzles.length,day-1);
      const days=unlocked&&latestPast>0?puzzles.slice(0,latestPast).flatMap((p,i)=>
        roundFor(p)?[{day:i+1,date:dateFor(calendar.startMs,i+1),title:p.title}]:[]
      ).reverse():[];
      return json({unlocked,days});
    }
    if(path==='/api/puzzle'||path==='/api/run'){
      const requested=u.searchParams.get('day');
      if(requested!==null&&dayParam(requested)!==day){
        const past=archivePuzzle(calendar,requested);
        if(!past)return err('That ladder is not available.',404);
        const player=await playerOf(req);
        if(!await archiveUnlocked(env,player))return err('Share a daily score to unlock the archive.',403);
        const info=publicPuzzle(past.puzzle,past.day,past.date);
        if(path==='/api/puzzle')return json({...info,archive:true});
        if(req.method==='HEAD')return json({});
        const row=await archiveSession(env,player,past.day,true);
        return json({run:viewRun(row,past.round,true),puzzle:{...info,archive:true}});
      }
      if(!round)return err('There is no new ladder today.',404);
      if(path==='/api/puzzle')return json(publicPuzzle(puzzle,day,date));
      if(req.method==='HEAD')return json({});
      let {row,setCookie,created}=await session(req,env,day,true);
      if(created)track(env,ctx,req,row,'visit_server',{path:'/',...firstTouch(req)});
      const cookies=setCookie?[setCookie]:[];
      // A friend's share link was opened in this browser: record it once, with the same anonymous id as the games that follow.
      if(sharedVisit(req)){track(env,ctx,req,row,'share_link_opened');cookies.push(clearShared());}
      const deadline=turnDeadline(row);
      if(deadline!==null&&arrivedAt>=deadline){
        const out=await timeoutRun(env,req,row,round,ctx);
        for(const cookie of out.headers.getAll?.('Set-Cookie')??out.headers.getSetCookie())cookies.push(cookie);
        row=await selectRun(env,row.player,row.day);
      }
      return withCookies(json({run:viewRun(row,round),puzzle:publicPuzzle(puzzle,day,date)}),cookies);
    }
    if(path==='/api/ranks'){
      const {row,player}=await session(req,env,day);
      return json(await rankings(env,row,day,await archiveUnlocked(env,player)));
    }
    return err('Not found.',404);
  }
  if(!['/api/guess','/api/advance','/api/timeout','/api/share','/api/share/confirm'].includes(path))return err('Not found.',404);
  if(req.method!=='POST')return json({error:'Method not allowed.'},405,{Allow:'POST'});
  if(!isSameSite(req,u,env))return err('Invalid origin.',403);
  const {v,error}=await bodyOf(req); if(error)return error;
  if(path==='/api/share/confirm')return confirmShare(req,env,v.code,ctx);
  const archive=v.archive===true;
  let row,playRound=round;
  if(archive){
    if(path==='/api/share')return err('Only daily scores can be shared.',400);
    const past=archivePuzzle(calendar,v.day);
    if(!past)return err('That ladder is not available.',404);
    const player=await playerOf(req);
    if(!await archiveUnlocked(env,player))return err('Share a daily score to unlock the archive.',403);
    row=await archiveSession(env,player,past.day);
    playRound=past.round;
  }else{
    if(!round)return err('There is no new ladder today.',404);
    if(v.day!==undefined&&v.day!==day)return err('A new daily ladder is open. Refresh to play it.',409);
    ({row}=await session(req,env,day));
  }
  if(!row)return err('Start this ladder first.',409);
  if(path==='/api/share')return share(env,row,calendar);
  const {version}=v;
  if(!Number.isSafeInteger(version)||version<0)return err('Invalid run version.',400);
  if(row.status!=='playing'||row.version!==version)return err('Your ladder changed in another tab.',409,{run:viewRun(row,playRound,archive)});
  const deadline=archive?null:turnDeadline(row);
  if(deadline!==null&&arrivedAt>=deadline)return timeoutRun(env,req,row,playRound,ctx);
  if(path==='/api/timeout'){
    if(deadline===null)return err('There is no countdown yet.',409,{run:viewRun(row,playRound,archive)});
    return json({run:viewRun(row,playRound,archive)});
  }
  const steps=stepsOf(row);
  if(path==='/api/advance')return updateRun(env,req,row,version,steps,'stopped',null,playRound,archive,ctx);
  if(typeof v.guess!=='string'||!v.guess.trim()||v.guess.length>120)return err('Enter a name up to 120 characters.',400,{run:viewRun(row,playRound,archive)});
  const attempt=textGuess(v.guess,steps,playRound.entries,directionOf(playRound));
  if(!attempt||attempt.retry)return err(attempt?.retry||'No match on this list. Try another answer.',422,{run:viewRun(row,playRound,archive)});
  if(attempt.failure)return updateRun(env,req,row,version,steps,'bust',attempt.failure,playRound,archive,ctx);
  return updateRun(env,req,row,version,attempt.steps,attempt.status,null,playRound,archive,ctx);
}

export default {async fetch(req,env,ctx){
  try{return await route(req,env,ctx);}
  catch(e){console.error('Ladder request failed',e?.message??String(e));return err('Ladder is temporarily unavailable.',503);}
}};
export {dateInPacific,getDay,normalize,textGuess};
