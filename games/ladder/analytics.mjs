const ORIGIN='https://ladder.kytheros.app';
const CAPTURE='https://us.i.posthog.com/i/v0/e/';
// The same public US project token Kytheros ships to browsers (wrangler.jsonc). Used on the live Worker when no
// POSTHOG_KEY is set, so a missing secret cannot silently turn Ladder's analytics off again.
const PUBLIC_KEY='phc_oebW3A9XeCFFievSZJidocZokLACeQU7Ez8zp3UvNfz4';
const SDK='ladder-worker/1.2.0';
export const captureKey=env=>env.POSTHOG_KEY||(env.PUBLIC_ORIGIN===ORIGIN?PUBLIC_KEY:'');
const encoder=new TextEncoder();
async function hexDigest(value){
  const bytes=await crypto.subtle.digest('SHA-256',encoder.encode(value));
  return [...new Uint8Array(bytes)].map(v=>v.toString(16).padStart(2,'0')).join('');
}

// Match the sister games' event names without shipping a browser tracker.
export function track(env,ctx,req,row,event,properties={}){
  try{
    const key=captureKey(env);
    if(!ctx?.waitUntil||!row?.player||!key||new URL(req.url).origin!==ORIGIN)return;
    if(req.headers.get('sec-gpc')==='1'||req.headers.get('dnt')==='1')return;
    ctx.waitUntil((async()=>{
      // Separate analytics IDs from the cookie and leaderboard identifiers.
      const id=await hexDigest('ladder:analytics:'+row.player);
      const uuid=crypto.randomUUID(),timestamp=new Date().toISOString();
      // Use the same server-to-server capture route as Kytheros. Workers waitUntil
      // keeps this off the gameplay path. Workers rejects redirect:'error'
      // without a compatibility flag; manual keeps the token on this origin.
      const res=await fetch(CAPTURE,{
        method:'POST',redirect:'manual',
        headers:{'content-type':'application/json'},
        body:JSON.stringify({
          api_key:key,uuid,timestamp,event,distinct_id:'ladder_'+id,
          properties:{game:'ladder',day:row.day,mode:'daily',$current_url:ORIGIN+'/',
            $lib:SDK,$geoip_disable:true,$process_person_profile:false,...properties},
        }),
      });
      if(!res.ok){console.warn('Ladder analytics rejected a capture',res.status);return;}
      const receipt=await res.json();
      if(receipt.status!=='Ok')console.warn('Ladder analytics did not get an acceptance receipt');
    })().catch(error=>console.warn('Ladder analytics capture was unavailable',error?.name||'Error')));
  }catch{/* Analytics never affects gameplay. */}
}

// Where a player first came from, kept like the sister games' first_source / first_referrer so the
// "players by referrer" chart works for Ladder: a ?ref= or ?utm_source= tag, else the referring site, else direct.
// A share link (/s/CODE) counts as 'share' and also flags the browser for one share_link_opened event.
const SRC='__Host-ladder-src', SHARED='__Host-ladder-shared';
const TAG=/^[a-z0-9][a-z0-9._-]{0,39}$/, HOST=/^[a-z0-9][a-z0-9.-]{0,99}$/;
const optedOut=req=>req.headers.get('sec-gpc')==='1'||req.headers.get('dnt')==='1';
function readCookie(req,name){
  const hit=(req.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='));
  return hit===undefined?null:hit.slice(name.length+1);
}
const bake=(name,value,maxAge)=>name+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+maxAge;

/** Set-Cookie values for a page load. On opt-out, only expire existing tags. */
export function landingCookies(req,{shared=false}={}){
  const out=[];
  try{
    if(optedOut(req))return [SRC,SHARED,VISIT].filter(name=>readCookie(req,name)!==null).map(name=>bake(name,'',0));
    if(shared)out.push(bake(SHARED,'1',86400));
    if(readCookie(req,SRC)===null){
      const u=new URL(req.url);
      const tag=shared?'share':(u.searchParams.get('ref')||u.searchParams.get('utm_source')||'').trim().toLowerCase();
      let value='direct';
      if(TAG.test(tag))value='s~'+tag;
      else{
        let host='';
        try{host=new URL(req.headers.get('referer')||'').hostname.toLowerCase();}catch{/* no referrer */}
        if(HOST.test(host)&&host!==u.hostname)value='r~'+host;
      }
      out.push(bake(SRC,value,31536000));
    }
  }catch{/* Attribution never affects gameplay. */}
  return out;
}
/** first_source / first_referrer event properties from the landing cookie. */
export function firstTouch(req){
  const v=readCookie(req,SRC)||'';
  if(v.startsWith('s~')&&TAG.test(v.slice(2)))return {first_source:v.slice(2)};
  if(v.startsWith('r~')&&HOST.test(v.slice(2)))return {first_referrer:'https://'+v.slice(2)+'/'};
  return {};
}
export const sharedVisit=req=>readCookie(req,SHARED)==='1';
export const clearShared=()=>bake(SHARED,'',0);

// The one-shot "shared" flag above is consumed at /api/run. A separate,
// opaque cookie survives reloads until the next daily finish (at most 24h).
// The raw link, visit token and recipient ID never leave the first party.
const VISIT='__Host-ladder-visit', DAY_MS=86400000;
const clearVisit=()=>bake(VISIT,'',0);
const canAttribute=req=>!optedOut(req)&&new URL(req.url).origin===ORIGIN;

// Indexed, bounded cleanup outside gameplay. Never rely on cleanup for eligibility.
function pruneVisits(db,ctx,now){
  if(!ctx?.waitUntil)return;
  ctx.waitUntil((async()=>{
    await db.prepare(`DELETE FROM share_attribution WHERE visit_hash IN
      (SELECT visit_hash FROM share_attribution WHERE converted_at IS NULL AND opened_at<=?
       ORDER BY opened_at LIMIT 32)`).bind(now-DAY_MS).run();
    await db.prepare(`DELETE FROM share_attribution WHERE visit_hash IN
      (SELECT visit_hash FROM share_attribution WHERE converted_at IS NOT NULL AND converted_at<=?
       ORDER BY converted_at LIMIT 32)`).bind(now-8*DAY_MS).run();
  })().catch(()=>console.warn('Ladder attribution cleanup unavailable')));
}

/** Only called for a valid GET /s/CODE belonging to another player. */
export async function shareLanding(req,db,ctx,code){
  if(optedOut(req))return landingCookies(req);
  if(!canAttribute(req)||/prefetch|prerender/i.test((req.headers.get('sec-purpose')||'')+' '+(req.headers.get('purpose')||'')))return [];
  const dest=req.headers.get('sec-fetch-dest');
  if(dest&&dest!=='document')return [];
  const cookies=landingCookies(req,{shared:true});
  try{
    const token=crypto.randomUUID(), now=Date.now();
    await db.prepare('INSERT INTO share_attribution(visit_hash,share_code,opened_at) VALUES(?,?,?)')
      .bind(await hexDigest(token),code,now).run();
    cookies.push(bake(VISIT,token,86400));
    pruneVisits(db,ctx,now);
  }catch{
    // A newer eligible link must never be credited to an earlier sender.
    if(readCookie(req,VISIT))cookies.push(clearVisit());
    console.warn('Ladder share attribution unavailable');
  }
  return cookies;
}

/** Commit a daily finish. Never call this for practice or nonterminal guesses. */
export async function finishWithAttribution(req,db,ctx,update,row,stamp,finalScore){
  const token=readCookie(req,VISIT);
  const cookies=token?[clearVisit()]:[];
  // Banking an empty ladder still finishes the game, but it isn't a referred play.
  // Use the submitted score: a single answer can finish a ladder with row.score still 0.
  if(finalScore>0&&canAttribute(req)){
    if(token&&/^[a-f0-9-]{36}$/.test(token)){
      try{
        // A D1 batch is one transaction. Match the exact same CAS guard as the
        // score write, BEFORE it runs. A losing tab cannot claim a different link,
        // even if both requests finish in the same millisecond.
        const claim=db.prepare(`UPDATE share_attribution
          SET recipient_player=?, recipient_day=?, converted_at=?
          WHERE visit_hash=? AND converted_at IS NULL AND opened_at<=? AND opened_at>?
          AND EXISTS (SELECT 1 FROM runs AS sender
            WHERE sender.share_code=share_attribution.share_code
            AND sender.player<>? AND sender.finished_at<=share_attribution.opened_at)
          AND EXISTS (SELECT 1 FROM runs
            WHERE player=? AND day=? AND status='playing' AND version=?)`)
          .bind(row.player,row.day,stamp,await hexDigest(token),stamp,stamp-DAY_MS,
            row.player,row.player,row.day,row.version);
        const [match,write]=await db.batch([claim,update]);
        return {write,cookies,converted:!!match.meta?.changes};
      }catch{
        // Rollback on a missing migration or attribution failure. Retrying only
        // the guarded score update also remains safe after an ambiguous timeout.
        console.warn('Ladder share attribution unavailable at finish');
      }
    }else{
      pruneVisits(db,ctx,stamp);
    }
  }
  return {write:await update.run(),cookies,converted:false};
}
