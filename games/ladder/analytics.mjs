const ORIGIN='https://ladder.kytheros.app';
const CAPTURE='https://us.i.posthog.com/i/v0/e/';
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
      const res=await fetch(CAPTURE,{
        method:'POST',headers:{'content-type':'application/json'},redirect:'error',signal:AbortSignal.timeout(3500),
        body:JSON.stringify({
          api_key:env.POSTHOG_KEY,event,distinct_id:'ladder_'+id,
          properties:{game:'ladder',day:row.day,mode:'daily',$lib:'ladder-worker',
            $current_url:ORIGIN+'/', $geoip_disable:true,$process_person_profile:false,...properties},
        }),
      });
      try{await res.body?.cancel();}catch{}
      if(!res.ok)console.warn('Ladder analytics rejected a capture',res.status);
    })().catch(()=>{}));
  }catch{/* Analytics never affects gameplay. */}
}
