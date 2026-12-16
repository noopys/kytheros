// Local preview only. Rebuild the Worker without losing games on each edit.
import {buildMiniatures} from './build.mjs';
import {build} from 'esbuild';
import {createServer} from 'node:http';
import {readFileSync,watch} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';

const dir = fileURLToPath(new URL('.',import.meta.url));
const port = Number(process.env.PORT || 5173);
const origin = 'http://localhost:'+port;
const clients = new Set();
const db = new DatabaseSync(':memory:');
for(const sql of ['schema.sql','archive.sql','share-attribution.sql']) db.exec(readFileSync(dir+sql,'utf8'));
const DB={
  prepare(sql){return {bind(...args){return {
    first:()=>db.prepare(sql).get(...args)??null,
    run:()=>({meta:{changes:db.prepare(sql).run(...args).changes}})
  };}};},
  async batch(statements){
    db.exec('BEGIN');
    try{const result=statements.map(s=>s.run()); db.exec('COMMIT');return result;}
    catch(e){db.exec('ROLLBACK');throw e;}
  }
};
let worker, timer, clientScript;
async function rebuild(){
  const {outputFiles}=await build({entryPoints:[dir+'worker.mjs'],write:false,bundle:true,format:'esm'});
  clientScript=(await buildMiniatures()).contents;
  worker=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
  for(const client of clients)client.write('data: reload\n\n');
  console.log('Ladder ready at '+origin);
}
await rebuild();
watch(dir,{recursive:true},(_,name)=>{
  if(!/\.m?js$/.test(name)||name==='dev.mjs'||name.startsWith('dist/'))return;
  clearTimeout(timer);
  timer=setTimeout(()=>rebuild().catch(e=>console.warn(e.message)),200);
});
createServer(async(req,res)=>{
  try {
    if(!['localhost:'+port,'127.0.0.1:'+port].includes(req.headers.host)){res.writeHead(400).end();return;}
    if(req.url==='/miniatures.js'){res.writeHead(200,{'Content-Type':'text/javascript','Cache-Control':'no-store'}).end(clientScript);return;}
    if(req.url==='/__changes'){
      res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store'});
      res.write(': connected\n\n');clients.add(res); res.on('close',()=>clients.delete(res)); return;
    }
    const url=new URL(req.url,origin);
    const cookies=(req.headers.cookie||'').split('; ').filter(Boolean);
    if(url.searchParams.has('preview')||url.searchParams.has('reset')){
      const headers=[];
      if(url.searchParams.has('preview')){
        const n=Number(url.searchParams.get('preview'));
        headers.push('previewDay='+(Number.isSafeInteger(n)&&n>0?n:'')+'; Path=/; SameSite=Lax');
      }
      if(url.searchParams.has('reset'))headers.push('ladder-local=; Path=/; Max-Age=0');
      res.writeHead(302,{'Set-Cookie':headers,Location:'/'}).end();return;
    }
    const tomorrow=url.pathname==='/preview'||(url.pathname.startsWith('/api/')&&req.headers.referer===origin+'/preview');
    if(url.pathname==='/preview')url.pathname='/';
    const sessionCookie=tomorrow?'ladder-tomorrow=':'ladder-local=';
    const preview=tomorrow?worker.getDay().day+1:Number(cookies.find(c=>c.startsWith('previewDay='))?.slice(11));
    const today=worker.dateInPacific(new Date());
    const start=preview>0&&preview<10000?new Date(Date.parse(today)-(preview-1)*86400000).toISOString().slice(0,10):undefined;
    const chunks=[];for await(const chunk of req)chunks.push(chunk);
    const request=new Request(url,{method:req.method,headers:{...req.headers,cookie:cookies.join('; ').replaceAll(sessionCookie,'__Host-ladder=')},...(chunks.length?{body:Buffer.concat(chunks)}:{})});
    const out=await worker.default.fetch(request,{DB,START_DATE:start,PUBLIC_ORIGIN:origin});
    const headers=Object.fromEntries(out.headers);
    if(headers['set-cookie'])headers['set-cookie']=out.headers.getSetCookie().map(c=>c.replace(/^__Host-ladder=/,sessionCookie).replace(/; Secure/i,''));
    res.writeHead(out.status,headers);
    if(headers['content-type']?.startsWith('text/html'))res.end((await out.text()).replace('</body>',"<script>new EventSource('/__changes').onmessage=()=>location.reload()</script></body>"));
    else res.end(Buffer.from(await out.arrayBuffer()));
  }catch(e){console.error(e.message);res.writeHead(500).end();}
}).listen(port,'127.0.0.1');
