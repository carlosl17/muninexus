import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {timingSafeEqual} from 'node:crypto';
import {allProbes} from './probes.ts';
import type {ProbeResult} from './probes.ts';
export function authorized(header: string | undefined, secret: string): boolean {
  if(secret.length<32 || !header) return false;
  const a=Buffer.from(header), b=Buffer.from(`Bearer ${secret}`);
  return a.length===b.length && timingSafeEqual(a,b);
}
export function makeServer(probe:()=>Promise<ProbeResult[]>=allProbes, secret=process.env.PROBE_TOKEN??'', cooldown=15000) {
  let busy=false; let last=0;
  return createServer(async (req,res)=>{
    const reply=(status:number,data:unknown)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data,null,2));};
    if(req.method==='GET' && req.url==='/health') return reply(200,{servicio:'MUNINEXUS',fase:'01',estado:'API_ACTIVA',baseDatos:'NO_VERIFICADAS_POR_HEALTH'});
    if(req.url!=='/api/v1/diagnostico') return reply(404,{estado:'NO_ENCONTRADO'});
    if(req.method!=='POST') return reply(405,{estado:'METODO_NO_PERMITIDO'});
    if(!authorized(req.headers.authorization,secret)) return reply(401,{estado:'NO_AUTORIZADO'});
    if(busy||Date.now()-last<cooldown) return reply(429,{estado:'REINTENTAR_DESPUES'});
    busy=true; last=Date.now();
    try {const resultados=await probe(); const ok=resultados.length===3 && resultados.every(x=>x.estado==='OK'); return reply(ok?200:503,{proyecto:'MUNINEXUS',fase:'01',fecha:new Date().toISOString(),entorno:process.env.RENDER==='true'?'Render':'local/u otro',estado:ok?'OK':'NO_VALIDADO',resultados});}
    catch {return reply(503,{estado:'NO_VALIDADO'});} finally {busy=false;}
  });
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const port=Number(process.env.PORT??8080);
  makeServer().listen(port,'0.0.0.0',()=>console.log(`MUNINEXUS Fase 01: puerto ${port}`));
}
