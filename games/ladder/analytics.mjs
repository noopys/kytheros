const ORIGIN='https://ladder.kytheros.app';
const CAPTURE='https://us.i.posthog.com/i/v1/analytics/events';
// The same public US project token Kytheros ships to browsers (wrangler.jsonc). Used on the live Worker when no
// POSTHOG_KEY is set, so a missing secret cannot silently turn Ladder's analytics off again.
const PUBLIC_KEY='phc_oebW3A9XeCFFievSZJidocZokLACeQU7Ez8zp3UvNfz4';
const SDK='ladder-worker/1.1.0';
export const captureKey=env=>env.POSTHOG_KEY||(env.PUBLIC_ORIGIN===ORIGIN?PUBLIC_KEY:'');
const encoder=new TextEncoder();

// Match the sister games' event names without shipping a browser tracker.
export function track(env,ctx,req,row,event,properties={}){
  try{
    const key=captureKey(env);
    if(!ctx?.waitUntil||!row?.player||!key||new URL(req.url).origin!==ORIGIN)return;
    if(req.headers.get('sec-gpc')==='1'||req.headers.get('dnt')==='1')return;
    ctx.waitUntil((async()=>{
      // Separate analytics IDs from the cookie and leaderboard identifiers.
      const hashed=await crypto.subtle.digest('SHA-256',encoder.encode('ladder:analytics:'+row.player));
      const id=[...new Uint8Array(hashed)].map(v=>v.toString(16).padStart(2,'0')).join('');
      const uuid=crypto.randomUUID(),timestamp=new Date().toISOString();
      const res=await fetch(CAPTURE,{
        // Workers' fetch throws a TypeError on redirect:'error' (only follow and manual exist there), which silently dropped
        // every event. manual keeps the key from following a redirect; a 3xx is not ok, so it is logged as rejected below.
        method:'POST',redirect:'manual',signal:AbortSignal.timeout(3500),
        // Capture v1 rejects a request without User-Agent (400 missing_required_headers), and Workers' fetch sends none.
        headers:{'content-type':'application/json',authorization:'Bearer '+key,'user-agent':SDK,
          'PostHog-Sdk-Info':SDK,'PostHog-Attempt':'1',
          'PostHog-Request-Id':crypto.randomUUID(),'PostHog-Request-Timestamp':timestamp},
        body:JSON.stringify({created_at:timestamp,batch:[{
          uuid,timestamp,event,distinct_id:'ladder_'+id,
          properties:{game:'ladder',day:row.day,mode:'daily',$current_url:ORIGIN+'/',$geoip_disable:true,...properties},
          options:{process_person_profile:false},
        }]}),
      });
      if(!res.ok){
        console.warn('Ladder analytics rejected a capture',res.status,(await res.text().catch(()=>'')).slice(0,200));
        return;
      }
      const receipt=await res.json();
      if(receipt.results?.[uuid]?.result!=='ok')console.warn('Ladder analytics did not get an acceptance receipt');
    })().catch(()=>console.warn('Ladder analytics capture was unavailable')));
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

/** Set-Cookie values for an HTML page load. Nothing for GPC/DNT browsers. */
export function landingCookies(req,{shared=false}={}){
  const out=[];
  try{
    if(optedOut(req))return out;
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
