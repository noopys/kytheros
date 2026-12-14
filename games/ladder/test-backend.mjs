import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import {mkdtemp,copyFile,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {SCORE_WORDS,scoreText} from './score-words.mjs';

const tmp=await mkdtemp(join(tmpdir(),'ladder-worker-test-'));
await copyFile(fileURLToPath(new URL('./worker.mjs',import.meta.url)),join(tmp,'worker.mjs'));
await copyFile(fileURLToPath(new URL('./analytics.mjs',import.meta.url)),join(tmp,'analytics.mjs'));
await copyFile(fileURLToPath(new URL('./share-og.mjs',import.meta.url)),join(tmp,'share-og.mjs'));
await copyFile(fileURLToPath(new URL('./score-words.mjs',import.meta.url)),join(tmp,'score-words.mjs'));
await writeFile(join(tmp,'page.mjs'),'export default `<!DOCTYPE html><html><head><title>Ladder</title><meta property="og:title" content="Ladder"><meta property="og:description" content="Daily game"></head><body>Ladder fixture</body></html>`;');
await writeFile(join(tmp,'puzzles.mjs'),`const round={label:'Fixture',metric:'Size',unit:'cm',scope:'Fixture only',source:['https://example.org/source'],entries:[{name:'North Peak',value:9,aliases:['north']},{name:'É Middle',value:7,aliases:['middle']},{name:'Same Size',value:7},{name:'Tiny',value:1}]}; export default [{title:'Fixture',blurb:'Tests',scene:'paper',rounds:[round]},{title:'Fixture Ascent',blurb:'Tests',scene:'space',rounds:[{...round,direction:'asc',ruleLabel:'Smaller → larger',startHint:'Start with a small peak.',nextHint:'Name a taller peak than'}]}];`);
const {default:worker,getDay,dateInPacific,normalize,textGuess}=await import(pathToFileURL(join(tmp,'worker.mjs')));
after(()=>rm(tmp,{recursive:true,force:true}));
const sql=await readFile(new URL('./schema.sql',import.meta.url),'utf8');
const archiveSql=await readFile(new URL('./archive.sql',import.meta.url),'utf8');
const origin='https://ladder.kytheros.app';
function fixture(day=1,ctx){
  const native=new DatabaseSync(':memory:');
  native.exec(sql);
  native.exec(archiveSql);
  const today=dateInPacific(new Date());
  const start=new Date(Date.parse(today+'T00:00:00Z')-(day-1)*86400000).toISOString().slice(0,10);
  const env={START_DATE:start,DB:{prepare(query){return {bind(...values){return {first:async()=>native.prepare(query).get(...values)??null,run:async()=>({meta:{changes:native.prepare(query).run(...values).changes}})};}};}}};
  async function req(path,{method='GET',cookie,body,raw,geo,headers:extras}={}){
    const headers={...extras};
    if(cookie)headers.cookie=cookie;
    if(body!==undefined||raw!==undefined)headers['content-type']='application/json';
    const body1=body!==undefined?JSON.stringify(body):raw;
    const request=new Request(origin+path,{method,headers,body:body1});
    if(geo)Object.defineProperty(request,'cf',{value:geo});
    const res=await worker.fetch(request,env,ctx);
    return {status:res.status,headers:res.headers,data:res.headers.get('content-type')?.includes('json')?await res.json():await res.text()};
  }
  async function run(){const x=await req('/api/run');return {row:x.data.run,cookie:x.headers.get('set-cookie').split(';')[0],headers:x.headers};}
  async function guess(cookie,name,v,geo){return req('/api/guess',{method:'POST',cookie,body:{guess:name,version:v},geo});}
  async function bank(cookie,v,geo){return req('/api/advance',{method:'POST',cookie,body:{version:v},geo});}
  return {native,env,req,run,guess,bank};
}

test('PostHog captures anonymous daily milestones after successful writes',async(t)=>{
  const sends=[], pending=[];
  const mock=t.mock.method(globalThis,'fetch',async(url,opts)=>{
    const {batch,created_at}=JSON.parse(opts.body);
    assert.equal(batch.length,1);
    assert.equal(created_at,batch[0].timestamp);
    // Cloudflare Workers only implement redirect 'follow' and 'manual'; 'error' throws before anything is sent.
    assert.ok(['follow','manual',undefined].includes(opts.redirect),'redirect mode '+opts.redirect+' throws in Workers');
    sends.push({url,payload:batch[0],headers:opts.headers});
    return Response.json({results:{[batch[0].uuid]:{result:'ok'}}});
  });
  const f=fixture(1,{waitUntil:p=>pending.push(p)});
  f.env.POSTHOG_KEY='phc_fixture';
  const {cookie}=await f.run();
  await f.req('/api/run',{cookie});
  assert.equal((await f.guess(cookie,'made up guess',0)).status,422);
  const guesses=await Promise.all([f.guess(cookie,'Middle',0),f.guess(cookie,'Middle',0)]);
  assert.deepEqual(guesses.map(x=>x.status).sort(),[200,409]);
  await f.bank(cookie,1);
  const {data:share}=await f.req('/api/share',{method:'POST',cookie,body:{}});
  assert.equal(pending.length,4,'preparing a share is not a completed share');
  await f.req('/api/share/confirm',{method:'POST',cookie,body:{code:share.code}});
  await Promise.all(pending);
  assert.deepEqual(sends.map(x=>x.payload.event).sort(),
    ['visit_server','game_started','question_answered','game_finished','share_clicked'].sort());
  const finish=sends.find(x=>x.payload.event==='game_finished').payload;
  assert.equal(finish.properties.score,1);
  assert.equal(finish.properties.outcome,'stopped');
  const player=f.native.prepare('SELECT player FROM runs').get().player;
  for(const {url,payload,headers} of sends){
    assert.equal(url,'https://us.i.posthog.com/i/v1/analytics/events');
    assert.match(payload.distinct_id,/^ladder_[a-f0-9]{64}$/);
    assert.equal(payload.distinct_id,finish.distinct_id);
    assert.equal(payload.properties.game,'ladder');
    assert.equal(payload.options.process_person_profile,false);
    assert.equal(payload.properties.$geoip_disable,true);
    // Capture v1 rejects a request that lacks any of these (User-Agent included; Workers' fetch adds none by itself).
    assert.deepEqual(Object.keys(headers).sort(),['PostHog-Attempt','PostHog-Request-Id','PostHog-Request-Timestamp','PostHog-Sdk-Info','authorization','content-type','user-agent'].sort());
    assert.match(headers['user-agent'],/^ladder-worker\/\d/);
    assert.equal(headers.authorization,'Bearer phc_fixture');
    assert.equal(headers['PostHog-Request-Timestamp'],payload.timestamp);
    const encoded=JSON.stringify(payload);
    for(const value of [player,cookie.split('=')[1],'Middle',share.code])assert.ok(!encoded.includes(value));
  }
  await f.req('/api/run',{headers:{'sec-gpc':'1'}});
  assert.equal(pending.length,5,'do not capture a request with global privacy control');
  mock.mock.mockImplementation(async()=>{throw new Error('network unavailable');});
  assert.equal((await f.req('/api/run')).status,200);
  await Promise.all(pending);
});

test('PostHog gets first_source / first_referrer and share_link_opened like the sister games',async(t)=>{
  const sends=[], pending=[];
  t.mock.method(globalThis,'fetch',async(url,opts)=>{
    const {batch}=JSON.parse(opts.body);
    sends.push(batch[0]);
    return Response.json({results:{[batch[0].uuid]:{result:'ok'}}});
  });
  const f=fixture(1,{waitUntil:p=>pending.push(p)});
  f.env.POSTHOG_KEY='phc_fixture';
  const cookiesOf=res=>res.headers.getSetCookie().map(c=>c.split(';')[0]);
  // A sharer finishes and shares.
  const a=await f.run();
  await f.guess(a.cookie,'Middle',0);
  await f.bank(a.cookie,1);
  const {data:share}=await f.req('/api/share',{method:'POST',cookie:a.cookie,body:{}});
  // A friend opens the share link (with a tag that must not override 'share'), then plays.
  const landing=await f.req('/s/'+share.code+'?utm_source=kytheros');
  const jar=cookiesOf(landing);
  assert.deepEqual(jar.map(c=>c.split('=')[0]).sort(),['__Host-ladder-shared','__Host-ladder-src']);
  assert.ok(jar.includes('__Host-ladder-src=s~share'));
  const first=await f.req('/api/run',{cookie:jar.join('; ')});
  const player=first.headers.getSetCookie().find(c=>c.startsWith('__Host-ladder='));
  assert.ok(first.headers.getSetCookie().some(c=>/^__Host-ladder-shared=;.*Max-Age=0/.test(c)),'the share flag is cleared after one event');
  const friend=[player.split(';')[0],'__Host-ladder-src=s~share'].join('; ');
  await f.guess(friend,'North Peak',0);
  await f.bank(friend,1);
  // A page load does not overwrite the first touch, and GPC browsers get no attribution cookies.
  assert.deepEqual(cookiesOf(await f.req('/?ref=other',{cookie:friend})),[]);
  assert.deepEqual(cookiesOf(await f.req('/?ref=other',{headers:{'sec-gpc':'1'}})),[]);
  assert.deepEqual(cookiesOf(await f.req('/?REF=Kytheros')),['__Host-ladder-src=direct']);
  assert.deepEqual(cookiesOf(await f.req('/?ref=Kytheros')),['__Host-ladder-src=s~kytheros']);
  assert.deepEqual(cookiesOf(await f.req('/',{headers:{referer:'https://News.Example.com/item?id=1'}})),['__Host-ladder-src=r~news.example.com']);
  assert.deepEqual(cookiesOf(await f.req('/',{headers:{referer:'https://ladder.kytheros.app/s/x'}})),['__Host-ladder-src=direct']);
  assert.deepEqual(cookiesOf(await f.req('/?ref=%3Cscript%3E')),['__Host-ladder-src=direct']);
  await Promise.all(pending);
  const opened=sends.filter(x=>x.event==='share_link_opened');
  assert.equal(opened.length,1);
  const friendFinish=sends.filter(x=>x.event==='game_finished').find(x=>x.distinct_id===opened[0].distinct_id);
  assert.ok(friendFinish,'share_link_opened and game_finished share the anonymous id');
  assert.equal(friendFinish.properties.first_source,'share');
  assert.equal(opened[0].properties.game,'ladder');
  const referred=await f.req('/api/run',{cookie:'__Host-ladder-src=r~news.example.com'});
  await Promise.all(pending);
  assert.equal(referred.status,200);
  assert.equal(sends.at(-1).event,'visit_server');
  assert.equal(sends.at(-1).properties.first_referrer,'https://news.example.com/');
});

test('the live Worker falls back to the public project token when POSTHOG_KEY is unset',async()=>{
  const {captureKey}=await import(pathToFileURL(join(tmp,'analytics.mjs')));
  assert.equal(captureKey({PUBLIC_ORIGIN:'https://ladder.kytheros.app'}).slice(0,4),'phc_');
  assert.equal(captureKey({POSTHOG_KEY:'phc_fixture',PUBLIC_ORIGIN:'https://ladder.kytheros.app'}),'phc_fixture');
  assert.equal(captureKey({}),'','tests and local runs without PUBLIC_ORIGIN send nothing');
});

test('Pacific rollover uses relative calendar date even in DST',()=>{
  assert.deepEqual(getDay('2026-12-13',new Date('2026-12-14T07:59:59Z')).day,1);
  assert.deepEqual(getDay('2026-12-13',new Date('2026-12-14T08:00:00Z')).day,2);
  assert.equal(dateInPacific(new Date('2026-07-03T06:59:59Z')),'2026-07-02');
  assert.equal(dateInPacific(new Date('2026-07-03T07:00:00Z')),'2026-07-03');
  assert.throws(()=>getDay('2026-02-30'),/START_DATE/);
});

test('category score labels use the same plural rules everywhere',()=>{
  assert.equal(scoreText(0,'geography'),'0 countries');
  assert.equal(scoreText(1,'geography'),'1 country');
  assert.equal(scoreText(4,'money'),'4 billionaires');
  assert.equal(scoreText(2,'toString'),'2 answers');
  for(const [scene,[singular,plural]] of Object.entries(SCORE_WORDS)){
    assert.equal(scoreText(1,scene),'1 '+singular);
    assert.equal(scoreText(3,scene),'3 '+plural);
  }
});

test('puzzle and health expose no answers; bank never cycles',async()=>{
  const f=fixture();
  let a=await f.req('/api/puzzle');
  assert.equal(a.status,200);
  assert.deepEqual(a.data.rounds[0],{label:'Fixture',metric:'Size',unit:'cm',size:4,scope:'Fixture only',direction:'desc',ruleLabel:'Higher → lower',startHint:'Start with the biggest one you know.',nextHint:'Go smaller than'});
  assert.doesNotMatch(JSON.stringify(a.data),/North Peak|Tiny|alias|source/);
  a=await f.req('/api/health');
  assert.equal(a.data.days,2);
  assert.equal(a.status,200);
  f.env.START_DATE='2026-01-01';
  assert.equal((await f.req('/api/puzzle')).status,404);
  assert.equal((await f.req('/api/health')).status,503);
  assert.equal((await f.req('/')).status,200);
});

test('one server-issued cookie; spoofed cookies cannot preselect a session',async()=>{
  const f=fixture();
  const forged='__Host-ladder='+ 'a'.repeat(43);
  assert.equal((await f.guess(forged,'Tiny',0)).status,409);
  const a=await f.req('/api/run',{cookie:forged});
  assert.equal(a.data.run.version,0);
  const h=a.headers.get('set-cookie');
  assert.match(h,/__Host-ladder=[0-9A-Za-z_-]{43}; Path=\/; Secure; HttpOnly; SameSite=Lax/);
  assert.doesNotMatch(h,new RegExp('a{43}'));
  const cookie=h.split(';')[0];
  assert.equal((await f.req('/api/run',{cookie})).headers.get('set-cookie'),null);
  assert.equal(f.native.prepare('SELECT COUNT(*) n FROM runs').get().n,1);
  assert.notEqual(f.native.prepare('SELECT player FROM runs').get().player,cookie.split('=')[1]);
});

test('unknown retry, accents and aliases, skip choices, and auto-completion',async()=>{
  const f=fixture();
  const {cookie}=await f.run();
  const unknown=await f.guess(cookie,'missing',0);
  assert.equal(unknown.status,422);
  assert.equal(unknown.data.run.version,0);
  const a=await f.guess(cookie,'e middle',0);
  assert.deepEqual(a.data.run.steps,[{name:'É Middle',value:7}]);
  assert.equal(a.data.run.remaining,1);
  assert.equal(a.data.run.sources,undefined);
  const b=await f.guess(cookie,'tiny',1);
  assert.equal(b.data.run.status,'complete');
  assert.equal(b.data.run.score,2);
  assert.deepEqual(b.data.run.sources,['https://example.org/source']);
  assert.equal((await f.guess(cookie,'North Peak',2)).status,409);
  assert.equal(normalize('Píña d’Oeste!'),'pina doeste');
});

test('larger, equal and duplicate bust without encouraging another guess',async()=>{
  for(const [name,reason] of [['North Peak','larger'],['Same Size','equal'],['middle','duplicate']]){
    const f=fixture();
    const {cookie}=await f.run();
    await f.guess(cookie,'middle',0);
    const x=await f.guess(cookie,name,1);
    assert.equal(x.data.run.status,'bust');
    assert.equal(x.data.run.score,1);
    assert.equal(x.data.run.failure.reason,reason);
    assert.equal((await f.req('/api/run',{cookie})).data.run.status,'bust');
  }
  assert.equal(textGuess('north',[],[{name:'North Peak',value:9,aliases:['north']}]).status,'complete');
});

test('ascending ladders publish category hints and score only strictly upward chains',async()=>{
  const f=fixture(2), a=await f.run(), b=await f.run(), c=await f.run();
  const p=await f.req('/api/puzzle');
  assert.deepEqual(p.data.rounds[0],{label:'Fixture',metric:'Size',unit:'cm',size:4,scope:'Fixture only',direction:'asc',ruleLabel:'Smaller → larger',startHint:'Start with a small peak.',nextHint:'Name a taller peak than'});
  assert.equal((await f.guess(a.cookie,'tiny',0)).data.run.remaining,3);
  assert.equal((await f.guess(a.cookie,'middle',1)).data.run.remaining,1);
  const bust=await f.guess(a.cookie,'tiny',2);
  assert.equal(bust.data.run.failure.reason,'duplicate');
  const mid=await f.guess(b.cookie,'middle',0);
  assert.equal(mid.data.run.remaining,1); // starting at 7 skips 1 and its equal
  const wrong=await f.guess(b.cookie,'tiny',1);
  assert.equal(wrong.data.run.status,'bust');
  assert.equal(wrong.data.run.failure.reason,'smaller');
  assert.equal(wrong.data.run.score,1);
  const start=await f.guess(c.cookie,'tiny',0);
  const complete=await f.guess(c.cookie,'north',start.data.run.version);
  assert.equal(complete.data.run.status,'complete');
  assert.deepEqual(complete.data.run.steps.map(x=>x.value),[1,9]);
  const share=await f.req('/api/share',{method:'POST',cookie:c.cookie,body:{day:2}});
  assert.match(share.data.text,/Ladder #2 · 2 planets/);
  const shortCode=new URL(share.data.url).pathname.slice(3);
  const publicResult=(await f.req('/api/share/'+shortCode)).data;
  assert.equal(publicResult.scene,'space');
  assert.equal(publicResult.puzzle.rounds[0].direction,'asc');
  assert.doesNotMatch(JSON.stringify(publicResult),/É Middle|Same Size|source/);
});

test('optimistic locking rejects concurrent writes, oversize and bad origins',async()=>{
  const f=fixture();
  const {cookie}=await f.run();
  let x=await f.req('/api/guess',{method:'POST',cookie,body:{guess:'North Peak',version:0},headers:{origin:'https://foreign.invalid'}});
  assert.equal(x.status,403);
  x=await f.req('/api/guess',{method:'POST',cookie,body:{day:0,guess:'North Peak',version:0}});
  assert.equal(x.status,409);
  x=await f.req('/api/guess',{method:'POST',cookie,raw:' '.repeat(1500)});
  assert.equal(x.status,413);
  const calls=await Promise.all([f.guess(cookie,'North Peak',0),f.guess(cookie,'middle',0)]);
  assert.deepEqual(calls.map(x=>x.status).sort(),[200,409]);
  assert.deepEqual(calls[0].data.run.steps,calls[1].data.run.steps);
  assert.equal((await f.req('/api/run',{cookie})).data.run.version,1);
});

test('rank/average/highest use finishers only; local rank needs at least five; best order gated',async()=>{
  const f=fixture();
  const geo={country:'US',city:'Portland',regionCode:'OR'};
  const a=await f.run(), b=await f.run();
  await f.guess(a.cookie,'north',0);
  await f.guess(a.cookie,'middle',1);
  await f.guess(a.cookie,'tiny',2,geo);
  await f.guess(b.cookie,'north',0);
  await f.bank(b.cookie,1,geo);
  const anon=await f.req('/api/ranks');
  assert.deepEqual(anon.data,{count:2,average:2,highest:3,rank:null,localRank:null,localLabel:null,percentile:null,betterThan:null,lower:null,enough:false,unlocked:false});
  assert.equal((await f.req('/api/ranks',{cookie:b.cookie})).data.rank,2);
  assert.equal((await f.req('/api/ranks',{cookie:b.cookie})).data.distribution,undefined);
  assert.equal((await f.req('/api/ranks',{cookie:b.cookie})).data.localRank,null);
  for(let n=0;n<3;n++){
    const c=await f.run();
    await f.guess(c.cookie,'tiny',0,geo);
  }
  const x=(await f.req('/api/ranks',{cookie:b.cookie})).data;
  assert.equal(x.count,5);
  assert.deepEqual(x.distribution,[{score:1,count:4},{score:3,count:1}]);
  assert.equal((await f.req('/api/ranks')).data.distribution,undefined);
  assert.equal(x.average,1.4);
  assert.equal(x.highest,3);
  assert.equal(x.localRank,2);
  assert.equal(x.localLabel,'Portland');
  assert.deepEqual(x.topSequence.map(x=>x.name),['North Peak','É Middle','Tiny']);
  assert.equal(x.unlocked,false);
  assert.equal(x.percentile,0); // the remaining four players are either tied or above b
  const neverShared=(await f.req('/api/ranks',{cookie:a.cookie})).data;
  assert.equal(neverShared.unlocked,false);
  assert.equal(neverShared.percentile,80);
  assert.equal(neverShared.betterThan,80);
  const result=await f.req('/api/share',{method:'POST',cookie:a.cookie,body:{}});
  assert.equal((await f.req('/api/share/confirm',{method:'POST',cookie:a.cookie,body:{code:result.data.code}})).status,200);
  const unlocked=(await f.req('/api/ranks',{cookie:a.cookie})).data;
  assert.equal(unlocked.enough,true);
  assert.equal(unlocked.lower,4);
  assert.equal(unlocked.betterThan,80);
  assert.equal(unlocked.percentile,80);
  const other={country:'US',city:'Portland',regionCode:'ME'};
  const c=await f.run();
  await f.guess(c.cookie,'tiny',0,other);
  assert.equal((await f.req('/api/ranks',{cookie:c.cookie})).data.localRank,null);
});

test('privacy-conscious share is opt-in, idempotent, durable and spoiler-free in metadata',async()=>{
  const f=fixture();
  const {cookie}=await f.run();
  const post=()=>f.req('/api/share',{method:'POST',cookie,body:{}});
  assert.equal((await post()).status,409);
  await f.guess(cookie,'north',0);
  await f.guess(cookie,'tiny',1);
  assert.equal(f.native.prepare('SELECT share_code FROM runs').get().share_code,null);
  const a=await post(), b=await post();
  assert.equal(a.data.url,b.data.url);
  assert.equal(a.data.text,'Ladder #1 · 2 answers\nFixture\nCan you beat my score?\n'+a.data.url);
  assert.doesNotMatch(a.data.text,/North Peak|Tiny|cm/);
  const url=new URL(a.data.url);
  const meta=await f.req(url.pathname);
  assert.match(meta.data,/og:description/);
  assert.match(meta.data,/Ladder #1 · 2 answers/);
  assert.match(meta.data,/Fixture · 2 answers\. Can you beat my score\?/);
  assert.equal((meta.data.match(/og:title/g)||[]).length,1);
  assert.equal((meta.data.match(/og:description/g)||[]).length,1);
  assert.doesNotMatch(meta.data,/North Peak|Tiny/);
  const publicResult=await f.req('/api/share/'+url.pathname.split('/').at(-1));
  assert.deepEqual(publicResult.data.steps.map(s=>s.name),['North Peak','Tiny']);
  f.env.START_DATE='2026-05-01';
  assert.equal((await f.req(url.pathname)).status,200);
});

test('archive unlock requires own finished share confirmation and never mutates ranked runs',async()=>{
  const f=fixture(2), a=await f.run(), b=await f.run();
  const cookie=a.cookie;
  const post=(path,body,c=cookie)=>f.req(path,{method:'POST',cookie:c,body});
  assert.deepEqual((await f.req('/api/archive',{cookie})).data,{unlocked:false,days:[]});
  assert.equal((await f.req('/api/puzzle?day=1',{cookie})).status,403);
  assert.equal((await f.req('/api/run?day=1',{cookie})).status,403);
  assert.equal((await post('/api/guess',{archive:true,day:1,guess:'Tiny',version:0})).status,403);
  assert.equal(f.native.prepare('SELECT count(*) AS n FROM archive_runs').get().n,0);
  await f.guess(cookie,'north',0); // largest is terminal in today's ascent
  const share=(await post('/api/share',{})).data;
  assert.match(share.text,/Can you beat my score\?/);
  assert.equal((await f.req('/api/archive',{cookie})).data.unlocked,false);
  assert.equal((await post('/api/share/confirm',{code:share.code},b.cookie)).status,403);
  assert.equal((await post('/api/share/confirm',{code:share.code})).data.unlocked,true);
  assert.equal((await post('/api/share/confirm',{code:share.code})).data.unlocked,true);
  assert.equal(f.native.prepare('SELECT count(*) AS n FROM archive_unlocks').get().n,1);
  assert.equal((await f.req('/api/ranks',{cookie})).data.percentile,null); // one finisher is not a cohort
  const list=(await f.req('/api/archive',{cookie})).data;
  assert.deepEqual(list.days.map(d=>[d.day,d.title]),[[1,'Fixture']]);
  assert.equal((await f.req('/api/puzzle?day=3',{cookie})).status,404);
  assert.equal((await post('/api/guess',{archive:true,day:2,guess:'Tiny',version:0})).status,404);
  const archived=(await f.req('/api/run?day=1',{cookie})).data;
  assert.equal(archived.run.archive,true);
  assert.equal(archived.run.day,1);
  const accepted=await post('/api/guess',{archive:true,day:1,guess:'North Peak',version:0});
  assert.equal(accepted.data.run.status,'playing');
  assert.equal((await post('/api/advance',{archive:true,day:1,version:1})).data.run.status,'stopped');
  assert.equal((await post('/api/share',{archive:true,day:1})).status,400);
  assert.equal((await f.req('/api/ranks',{cookie})).data.count,1);
  assert.equal(f.native.prepare('SELECT count(*) AS n FROM runs WHERE day=1').get().n,0);
  assert.equal(f.native.prepare('SELECT count(*) AS n FROM archive_runs WHERE day=1 AND score=1').get().n,1);
  f.env.START_DATE='2026-05-01'; // archive stays available across subsequent days, including a depleted daily bank
  assert.equal((await f.req('/api/archive',{cookie})).data.unlocked,true);
  assert.equal((await f.req('/api/run?day=1',{cookie})).data.run.status,'stopped');
});
