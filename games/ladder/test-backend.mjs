import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import {mkdtemp,copyFile,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {SCORE_WORDS,scoreText} from './score-words.mjs';
import {TIMED_FIRST_DAY,TURN_MS} from './turn-clock.mjs';

const tmp=await mkdtemp(join(tmpdir(),'ladder-worker-test-'));
await copyFile(fileURLToPath(new URL('./worker.mjs',import.meta.url)),join(tmp,'worker.mjs'));
await copyFile(fileURLToPath(new URL('./turn-clock.mjs',import.meta.url)),join(tmp,'turn-clock.mjs'));
await copyFile(fileURLToPath(new URL('./analytics.mjs',import.meta.url)),join(tmp,'analytics.mjs'));
await copyFile(fileURLToPath(new URL('./share-og.mjs',import.meta.url)),join(tmp,'share-og.mjs'));
await copyFile(fileURLToPath(new URL('./score-words.mjs',import.meta.url)),join(tmp,'score-words.mjs'));
await writeFile(join(tmp,'page.mjs'),'export default `<!DOCTYPE html><html><head><title>Ladder</title><meta property="og:title" content="Ladder"><meta property="og:description" content="Daily game"></head><body>Ladder fixture</body></html>`;');
await writeFile(join(tmp,'puzzles.mjs'),`const round={label:'Fixture',metric:'Size',unit:'cm',scope:'Fixture only',source:['https://example.org/source'],entries:[{name:'North Peak',value:9,aliases:['north']},{name:'É Middle',value:7,aliases:['middle']},{name:'Same Size',value:7},{name:'Tiny',value:1}]}; const base={title:'Fixture',blurb:'Tests',scene:'paper',rounds:[round]}; export default [base,{title:'Fixture Ascent',blurb:'Tests',scene:'space',rounds:[{...round,direction:'asc',ruleLabel:'Smaller → larger',startHint:'Start with a small peak.',nextHint:'Name a taller peak than'}]},base,base,base,base];`);
const {default:worker,getDay,dateInPacific,normalize,textGuess}=await import(pathToFileURL(join(tmp,'worker.mjs')));
after(()=>rm(tmp,{recursive:true,force:true}));
const sql=await readFile(new URL('./schema.sql',import.meta.url),'utf8');
const archiveSql=await readFile(new URL('./archive.sql',import.meta.url),'utf8');
const attributionSql=await readFile(new URL('./share-attribution.sql',import.meta.url),'utf8');
const shareRateSql=await readFile(new URL('./share-rate.sql',import.meta.url),'utf8');
const origin='https://ladder.kytheros.app';
function fixture(day=1,ctx){
  const native=new DatabaseSync(':memory:');
  native.exec(sql);
  native.exec(archiveSql);
  native.exec(attributionSql);
  const today=dateInPacific(new Date());
  const start=new Date(Date.parse(today+'T00:00:00Z')-(day-1)*86400000).toISOString().slice(0,10);
  const env={START_DATE:start,DB:{
    prepare(query){return {bind(...values){return {
      first:async()=>native.prepare(query).get(...values)??null,
      run:()=>({meta:{changes:native.prepare(query).run(...values).changes}}),
    };}};},
    async batch(statements){
      native.exec('BEGIN');
      try{
        const results=statements.map(statement=>statement.run());
        native.exec('COMMIT');
        return results;
      }catch(error){native.exec('ROLLBACK');throw error;}
    },
  }};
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
    const payload=JSON.parse(opts.body);
    assert.equal(opts.redirect,'manual','this Workers config rejects redirect: error');
    sends.push({url,payload,headers:opts.headers});
    return Response.json({status:'Ok'});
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
  await Promise.all(pending);
  assert.equal(sends.length,4,'preparing a share is not a completed share');
  await f.req('/api/share/confirm',{method:'POST',cookie,body:{code:share.code}});
  await Promise.all(pending);
  assert.deepEqual(sends.map(x=>x.payload.event).sort(),
    ['visit_server','game_started','question_answered','game_finished','share_clicked'].sort());
  const finish=sends.find(x=>x.payload.event==='game_finished').payload;
  assert.equal(finish.properties.score,1);
  assert.equal(finish.properties.outcome,'stopped');
  const player=f.native.prepare('SELECT player FROM runs').get().player;
  for(const {url,payload,headers} of sends){
    assert.equal(url,'https://us.i.posthog.com/i/v0/e/');
    assert.match(payload.distinct_id,/^ladder_[a-f0-9]{64}$/);
    assert.equal(payload.distinct_id,finish.distinct_id);
    assert.equal(payload.properties.game,'ladder');
    assert.equal(payload.properties.$process_person_profile,false);
    assert.equal(payload.properties.$geoip_disable,true);
    assert.deepEqual(headers,{'content-type':'application/json'});
    assert.equal(payload.api_key,f.env.POSTHOG_KEY);
    assert.match(payload.properties.$lib,/^ladder-worker\/\d/);
    assert.ok(Number.isFinite(Date.parse(payload.timestamp)));
    assert.match(payload.uuid,/^[a-f0-9-]{36}$/);
    const encoded=JSON.stringify(payload);
    for(const value of [player,cookie.split('=')[1],'Middle',share.code])assert.ok(!encoded.includes(value));
  }
  await f.req('/api/run',{headers:{'sec-gpc':'1'}});
  await Promise.all(pending);
  assert.equal(sends.length,5,'do not capture a request with global privacy control');
  mock.mock.mockImplementation(async()=>{throw new Error('network unavailable');});
  assert.equal((await f.req('/api/run')).status,200);
  await Promise.all(pending);
});

test('PostHog gets first_source / first_referrer and share_link_opened like the sister games',async(t)=>{
  const sends=[], pending=[];
  t.mock.method(globalThis,'fetch',async(url,opts)=>{
    sends.push(JSON.parse(opts.body));
    return Response.json({status:'Ok'});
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
  assert.deepEqual(jar.map(c=>c.split('=')[0]).sort(),['__Host-ladder-shared','__Host-ladder-src','__Host-ladder-visit']);
  assert.ok(jar.includes('__Host-ladder-src=s~share'));
  const first=await f.req('/api/run',{cookie:jar.join('; ')});
  const player=first.headers.getSetCookie().find(c=>c.startsWith('__Host-ladder='));
  assert.ok(first.headers.getSetCookie().some(c=>/^__Host-ladder-shared=;.*Max-Age=0/.test(c)),'the share flag is cleared after one event');
  const visit=jar.find(c=>c.startsWith('__Host-ladder-visit='));
  const friend=[player.split(';')[0],'__Host-ladder-src=s~share',visit].join('; ');
  await f.guess(friend,'North Peak',0);
  const done=await f.bank(friend,1);
  assert.ok(done.headers.getSetCookie().some(c=>/^__Host-ladder-visit=;.*Max-Age=0/.test(c)));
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
  assert.equal(friendFinish.properties.via_share,true);
  const conversion=f.native.prepare('SELECT * FROM share_attribution WHERE converted_at IS NOT NULL').get();
  assert.equal(conversion.share_code,share.code);
  const encoded=JSON.stringify(sends);
  for(const value of [share.code,visit.split('=')[1],conversion.visit_hash,conversion.recipient_player,
    f.native.prepare('SELECT player FROM runs WHERE share_code=?').get(share.code).player]){
    assert.ok(!encoded.includes(value),'no private attribution data in events');
    assert.ok(!JSON.stringify(done.data).includes(value),'no attribution in game results');
  }
  assert.equal(opened[0].properties.game,'ladder');
  const referred=await f.req('/api/run',{cookie:'__Host-ladder-src=r~news.example.com'});
  await Promise.all(pending);
  assert.equal(referred.status,200);
  assert.equal(sends.at(-1).event,'visit_server');
  assert.equal(sends.at(-1).properties.first_referrer,'https://news.example.com/');
});

async function linkFor(f,answer='tiny'){
  const {cookie}=await f.run();
  assert.equal((await f.guess(cookie,answer,0)).data.run.status,'complete');
  const {code}= (await f.req('/api/share',{method:'POST',cookie,body:{}})).data;
  return {cookie,code,path:'/s/'+code};
}
function visitCookie(res){
  const token=res.headers.getSetCookie().find(c=>c.startsWith('__Host-ladder-visit='));
  assert.match(token,/; Path=\/; Secure; HttpOnly; SameSite=Lax; Max-Age=86400$/);
  return token.split(';')[0];
}
const conversions=f=>f.native.prepare('SELECT * FROM share_attribution WHERE converted_at IS NOT NULL').all();

test('stopping without an accepted answer saves a finish but never claims a shared play',async t=>{
  const sends=[], pending=[];
  t.mock.method(globalThis,'fetch',async(url,opts)=>{
    sends.push(JSON.parse(opts.body));
    return Response.json({status:'Ok'});
  });
  const f=fixture(1,{waitUntil:p=>pending.push(p)});
  f.env.POSTHOG_KEY='phc_fixture';
  const link=await linkFor(f);
  const visit=visitCookie(await f.req(link.path));
  const recipient=await f.run();
  const cookie=recipient.cookie+'; '+visit;
  assert.equal((await f.guess(cookie,'unknown',0)).status,422);
  const done=await f.bank(cookie,0);
  assert.equal(done.status,200);
  assert.equal(done.data.run.score,0);
  assert.equal(done.data.run.status,'stopped');
  assert.ok(done.headers.getSetCookie().some(c=>c.startsWith('__Host-ladder-visit=;')&&c.endsWith('Max-Age=0')));
  assert.equal((await f.req('/api/ranks',{cookie})).data.count,2);
  assert.equal(conversions(f).length,0);
  await Promise.all(pending);
  const finish=sends.find(x=>x.event==='game_finished'&&x.properties.score===0);
  assert.ok(finish);
  assert.ok(!('via_share' in finish.properties));
});

test('real share landings only; no self credits, previews, forged cookies, or opt-out side effects',async()=>{
  const f=fixture(), a=await linkFor(f);
  for(const opts of [{method:'HEAD'},{cookie:a.cookie},{headers:{dnt:'1'}},{headers:{'sec-gpc':'1'}},
    {headers:{'sec-purpose':'prefetch'}},{headers:{'sec-fetch-dest':'image'}}]){
    const res=await f.req(a.path,opts);
    assert.equal(res.status,200);
    assert.deepEqual(res.headers.getSetCookie(),[]);
  }
  assert.equal((await f.req('/s/not-a-real-link')).status,404);
  const result=await f.req('/api/share/'+a.code);
  assert.ok(!('player' in result.data));
  assert.deepEqual(result.headers.getSetCookie(),[]);
  assert.equal(f.native.prepare('SELECT count(*) n FROM share_attribution').get().n,0);
  const b=await f.run();
  await f.guess(b.cookie+'; __Host-ladder-visit='+crypto.randomUUID()+'; __Host-ladder-shared=1','tiny',0);
  for(const headers of [{dnt:'1'},{'sec-gpc':'1'}]){
    const open=await f.req(a.path);
    assert.equal(open.headers.get('cache-control'),'no-store');
    const visit=visitCookie(open);
    assert.ok(!visit.includes(a.code));
    const optout=await f.req(a.path,{headers,cookie:visit});
    assert.ok(optout.headers.getSetCookie().every(c=>c.endsWith('Max-Age=0')));
    const play=await f.run();
    const done=await f.req('/api/guess',{method:'POST',headers,cookie:play.cookie+'; '+visit,body:{guess:'tiny',version:0}});
    assert.equal(done.status,200);
    assert.ok(done.headers.getSetCookie().some(c=>c.startsWith('__Host-ladder-visit=;')&&c.endsWith('Max-Age=0')));
  }
  assert.equal(conversions(f).length,0);
  assert.equal(f.native.prepare('SELECT count(*) n FROM share_attribution WHERE recipient_player IS NOT NULL').get().n,0);
});

test('last valid link, saved midgame, same-version race and single-use replay protection',async()=>{
  const f=fixture(), a=await linkFor(f), b=await linkFor(f);
  const c=await f.run();
  const first=visitCookie(await f.req(a.path,{cookie:c.cookie}));
  const latest=visitCookie(await f.req(b.path,{cookie:c.cookie+'; '+first}));
  const cookie=c.cookie+'; '+latest;
  assert.equal((await f.guess(cookie,'wrong',0)).status,422);
  await f.guess(cookie,'north',0);
  assert.equal((await f.req('/api/run',{cookie})).data.run.version,1);
  assert.equal(conversions(f).length,0);
  const finishes=await Promise.all([f.bank(cookie,1),f.bank(cookie,1)]);
  assert.deepEqual(finishes.map(r=>r.status).sort(),[200,409]);
  assert.equal(conversions(f).length,1);
  assert.equal(conversions(f)[0].share_code,b.code);
  const d=await f.run();
  assert.equal((await f.guess(d.cookie+'; '+latest,'tiny',0)).status,200);
  assert.equal(conversions(f).length,1,'one landing cannot credit a second finish');
});

test('exact rolling sender cohort: multiple recipients count once and pre-launch results never qualify',async t=>{
  let now=Date.now();
  t.mock.method(Date,'now',()=>now);
  const f=fixture();
  f.native.exec(attributionSql); // Safe to reapply.
  const old=await linkFor(f);
  const launch=++now;
  const sender=await linkFor(f);
  const rate=(start,end)=>({...f.native.prepare(shareRateSql).get(start,end)});
  assert.deepEqual(rate(launch,launch),{converted:0,finishers:0});
  now++;
  assert.deepEqual(rate(launch,now),{converted:0,finishers:1});
  for(const link of [old,sender,sender]){
    const visit=visitCookie(await f.req(link.path));
    const c=await f.run();
    await f.guess(c.cookie+'; '+visit,'tiny',0);
  }
  assert.equal(conversions(f).length,3);
  assert.deepEqual(rate(launch,now+1),{converted:1,finishers:4});
  assert.deepEqual(rate(launch,launch+604800001),{converted:0,finishers:3});
  assert.deepEqual(rate(launch,launch+604800002),{converted:0,finishers:0});
});

test('only a different daily player finishing inside 24 hours qualifies; archives never consume a visit',async t=>{
  let now=Date.now();
  t.mock.method(Date,'now',()=>now);
  const f=fixture(2), a=await linkFor(f,'north'), b=await linkFor(f,'north');
  const link=visitCookie(await f.req(a.path));
  const next=visitCookie(await f.req(a.path));
  const third=visitCookie(await f.req(a.path));
  const bCookie=b.cookie+'; '+third;
  await f.req('/api/share/confirm',{method:'POST',cookie:bCookie,body:{code:b.code}});
  await f.req('/api/run?day=1',{cookie:bCookie});
  assert.equal((await f.req('/api/guess',{method:'POST',cookie:bCookie,body:{archive:true,day:1,version:0,guess:'tiny'}})).status,200);
  assert.equal(conversions(f).length,0);
  const c=await f.run(), d=await f.run();
  now+=86399999;
  await f.guess(c.cookie+'; '+link,'north',0);
  now++;
  await f.guess(d.cookie+'; '+next,'north',0);
  assert.equal(conversions(f).length,1,'exclusive 24-hour boundary');
});

test('optional attribution failures never block a score or a valid share page',async()=>{
  const f=fixture(), a=await linkFor(f), b=await f.run();
  const visit=visitCookie(await f.req(a.path));
  f.native.exec('DROP TABLE share_attribution');
  const res=await f.req(a.path,{cookie:visit});
  assert.equal(res.status,200);
  assert.ok(res.headers.getSetCookie().some(c=>c.startsWith('__Host-ladder-visit=;')&&c.endsWith('Max-Age=0')));
  const done=await f.guess(b.cookie+'; '+visit,'tiny',0);
  assert.equal(done.status,200);
  assert.equal(done.data.run.status,'complete');
  assert.equal((await f.req('/api/ranks')).data.count,2);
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
  assert.deepEqual(a.data.rounds[0],{label:'Fixture',metric:'Size',unit:'cm',size:4,maxScore:3,scope:'Fixture only',direction:'desc',ruleLabel:'Higher → lower',startHint:'Start with the biggest one you know.',nextHint:'Go smaller than'});
  assert.doesNotMatch(JSON.stringify(a.data),/North Peak|Tiny|alias|source/);
  a=await f.req('/api/health');
  assert.equal(a.data.days,6);
  assert.equal(a.data.build,null);
  assert.equal(a.status,200);
  f.env.LADDER_BUILD='abc123';
  assert.equal((await f.req('/api/health')).data.build,'abc123');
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
  assert.equal(unknown.data.error,'No match on this list. Try another answer.');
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

test('tied entries share one possible point and let you retry without a write in either direction',async()=>{
  for(const [day,first,last] of [[1,'north','tiny'],[2,'tiny','north']]){
    const f=fixture(day);
    const {cookie,row}=await f.run();
    assert.equal(row.remaining,3); // four names, three values
    assert.equal((await f.guess(cookie,first,0)).data.run.remaining,2);
    const before=(await f.guess(cookie,'middle',1)).data.run;
    const tie=await f.guess(cookie,'Same Size',2);
    assert.equal(tie.status,422);
    assert.match(tie.data.error,/ties your last answer/);
    assert.deepEqual(tie.data.run,before);
    assert.deepEqual((await f.req('/api/run',{cookie})).data.run,before);
    assert.equal((await f.req('/api/ranks',{cookie})).data.count,0);
    const next=(await f.guess(cookie,last,2)).data.run;
    assert.equal(next.status,'complete');
    assert.equal(next.score,3);
  }
});

test('larger and duplicate answers still bust without encouraging another guess',async()=>{
  for(const [name,reason] of [['North Peak','larger'],['middle','duplicate']]){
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
  assert.deepEqual(p.data.rounds[0],{label:'Fixture',metric:'Size',unit:'cm',size:4,maxScore:3,scope:'Fixture only',direction:'asc',ruleLabel:'Smaller → larger',startHint:'Start with a small peak.',nextHint:'Name a taller peak than'});
  assert.equal((await f.guess(a.cookie,'tiny',0)).data.run.remaining,2);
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
  assert.equal(a.data.text,'Ladder #1 · 2 answers in order\nFixture\nSize · highest → lowest\nCan you beat my score?\n'+a.data.url);
  assert.doesNotMatch(a.data.text,/North Peak|Tiny|cm/);
  const url=new URL(a.data.url);
  const meta=await f.req(url.pathname);
  assert.match(meta.data,/og:description/);
  assert.match(meta.data,/Ladder #1 · 2 answers/);
  assert.match(meta.data,/Fixture · Size · 2 answers in order/);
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

test('full order is sorted, private to a finisher and omits aliases',async()=>{
  const f=fixture(2),a=await f.run(),b=await f.run();
  const path='/api/order?day=2';
  assert.equal((await f.req(path,{cookie:a.cookie})).status,403);
  await f.guess(a.cookie,'north',0);
  const result=await f.req(path,{cookie:a.cookie});
  assert.deepEqual(result.data.rows.map(e=>e.value),[1,7,7,9]);
  assert.equal(result.data.rows[0].aliases,undefined);
  assert.equal((await f.req(path,{cookie:b.cookie})).status,403);
  assert.equal((await f.req(path+'&practice=1',{cookie:a.cookie})).status,403);
});

test('rolling previews are playable without a database, account, or daily score',async()=>{
  const {req,env}=fixture(1);
  delete env.DB;
  const start=await req('/preview/api/run');
  assert.equal(start.data.puzzle.day,2);
  assert.equal(start.headers.has('set-cookie'),false);
  assert.equal(start.data.puzzle.rounds[0].entries,undefined);
  const play=(names,guess)=>req('/preview/api/guess',{method:'POST',body:{day:2,names,guess}});
  assert.equal((await play([],'tiny')).data.run.score,1);
  assert.equal((await play(['Tiny'],'north')).data.run.status,'complete');
  assert.equal((await play(['Tiny'],'tiny')).data.run.status,'bust');
  assert.equal((await req('/preview6')).status,404);
  env.START_DATE=new Date(Date.parse(env.START_DATE)+86400000).toISOString().slice(0,10);
  assert.equal((await req('/preview2/api/run')).data.puzzle.day,2);
  assert.equal((await play([],'tiny')).status,409);
  assert.equal((await req('/preview/api/order')).status,404);
});

test('daily clock starts after first accepted answer and only accepted steps renew it',async(t)=>{
  const now=Date.parse('2026-12-17T15:00:00Z'), clock=t.mock.method(Date,'now',()=>now);
  const f=fixture(TIMED_FIRST_DAY);
  const {cookie,row}=await f.run();
  assert.equal(row.timed,true);
  assert.equal(row.deadline,null);
  const timeout=(version)=>f.req('/api/timeout',{method:'POST',cookie,body:{version}});
  assert.equal((await timeout(0)).status,409);
  clock.mock.mockImplementation(()=>now+60000);
  assert.equal((await f.guess(cookie,'unknown',0)).data.run.deadline,null);
  const {data:{run:one}}=await f.guess(cookie,'north',0);
  assert.equal(one.deadline,now+60000+TURN_MS);
  assert.deepEqual(one.steps,[{name:'North Peak',value:9}]);
  clock.mock.mockImplementation(()=>one.deadline-1);
  assert.equal((await timeout(1)).data.run.status,'playing','no premature timeout');
  assert.equal((await f.guess(cookie,'unknown',1)).data.run.deadline,one.deadline);
  const {data:{run:two}}=await f.guess(cookie,'middle',1);
  assert.equal(two.deadline,one.deadline-1+TURN_MS);
  assert.equal((await f.guess(cookie,'same size',2)).data.run.deadline,two.deadline);
  clock.mock.mockImplementation(()=>two.deadline);
  const late=await f.guess(cookie,'tiny',2);
  assert.equal(late.data.run.status,'stopped');
  assert.equal(late.data.run.score,2);
  assert.equal(late.data.run.deadline,null);
  assert.deepEqual(late.data.run.failure,{reason:'timeout'});
  assert.equal(f.native.prepare('SELECT finished_at FROM runs').get().finished_at,two.deadline);
  assert.equal((await timeout(2)).status,409);
});

test('countdown survives reload and expired tries are finalized once',async(t)=>{
  const now=Date.parse('2026-12-17T15:00:00Z'),clock=t.mock.method(Date,'now',()=>now);
  const f=fixture(TIMED_FIRST_DAY);
  const {cookie}=await f.run();
  const first=(await f.guess(cookie,'north',0)).data.run;
  clock.mock.mockImplementation(()=>now+1000);
  assert.equal((await f.req('/api/run',{cookie})).data.run.deadline,first.deadline);
  clock.mock.mockImplementation(()=>first.deadline+1);
  const results=await Promise.all([f.req('/api/run',{cookie}),f.req('/api/run',{cookie})]);
  for(const r of results)assert.equal(r.data.run.failure.reason,'timeout');
  assert.equal(f.native.prepare('SELECT version FROM runs').get().version,2);
  assert.equal((await f.req('/api/ranks',{cookie})).status,200);
});

test('timer does not rewrite previous daily rules',async(t)=>{
  t.mock.method(Date,'now',()=>Date.parse('2026-12-16T15:00:00Z'));
  const f=fixture(4);
  const {cookie,row}=await f.run();
  assert.ok(!row.timed);
  const next=(await f.guess(cookie,'north',0)).data.run;
  assert.ok(!next.timed && !Object.hasOwn(next,'deadline'));
});
