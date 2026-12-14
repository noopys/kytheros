const ORIGIN='https://ladder.kytheros.app';
const CAPTURE='https://us.i.posthog.com/i/v1/analytics/events';
const encoder=new TextEncoder();

// Match the sister games' event names without shipping a browser tracker.
export function track(env,ctx,req,row,event,properties={}){
  try{
    if(!ctx?.waitUntil||!row?.player||!env.POSTHOG_KEY||new URL(req.url).origin!==ORIGIN)return;
    if(req.headers.get('sec-gpc')==='1'||req.headers.get('dnt')==='1')return;
    ctx.waitUntil((async()=>{
      // Separate analytics IDs from the cookie and leaderboard identifiers.
      const hashed=await crypto.subtle.digest('SHA-256',encoder.encode('ladder:analytics:'+row.player));
      const id=[...new Uint8Array(hashed)].map(v=>v.toString(16).padStart(2,'0')).join('');
      const uuid=crypto.randomUUID(),timestamp=new Date().toISOString();
      const res=await fetch(CAPTURE,{
        method:'POST',redirect:'error',signal:AbortSignal.timeout(3500),
        headers:{'content-type':'application/json',authorization:'Bearer '+env.POSTHOG_KEY,
          'PostHog-Sdk-Info':'ladder-worker/1.0.0','PostHog-Attempt':'1',
          'PostHog-Request-Id':crypto.randomUUID(),'PostHog-Request-Timestamp':timestamp},
        body:JSON.stringify({created_at:timestamp,batch:[{
          uuid,timestamp,event,distinct_id:'ladder_'+id,
          properties:{game:'ladder',day:row.day,mode:'daily',$current_url:ORIGIN+'/',$geoip_disable:true,...properties},
          options:{process_person_profile:false},
        }]}),
      });
      if(!res.ok){
        await res.body?.cancel();
        console.warn('Ladder analytics rejected a capture',res.status);
        return;
      }
      const receipt=await res.json();
      if(receipt.results?.[uuid]?.result!=='ok')console.warn('Ladder analytics did not get an acceptance receipt');
    })().catch(()=>console.warn('Ladder analytics capture was unavailable')));
  }catch{/* Analytics never affects gameplay. */}
}
