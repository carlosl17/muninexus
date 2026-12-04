import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeServer,authorized} from '../apps/api/src/server.ts';
import {runProbe} from '../apps/api/src/probes.ts';
const token='0123456789012345678901234567890123456789';
test('token protegido, longitud mínima',()=>{assert.equal(authorized(`Bearer ${token}`,token),true);assert.equal(authorized('Bearer a','a'),false);assert.equal(authorized(undefined,token),false);});
test('errores no revelan secretos',async()=>{const r=await runProbe('Oracle',async()=>{throw Error('password=secreto')});assert.equal(r.estado,'ERROR');assert.equal(JSON.stringify(r).includes('secreto'),false);});
test('HTTP con resultados simulados; no es evidencia de BD',async()=>{
 const server=makeServer(async()=>['PostgreSQL','Oracle','MongoDB'].map(motor=>({motor,estado:'OK',ms:1})),token,0);
 await new Promise<void>(r=>server.listen(0,'127.0.0.1',r));
 const addr=server.address(); if(!addr||typeof addr==='string') throw Error('address');
 const url=`http://127.0.0.1:${addr.port}`;
 try { assert.equal((await fetch(url+'/health')).status,200); assert.equal((await fetch(url+'/api/v1/diagnostico',{method:'POST'})).status,401); assert.equal((await fetch(url+'/api/v1/diagnostico')).status,405);const r=await fetch(url+'/api/v1/diagnostico',{method:'POST',headers:{Authorization:`Bearer ${token}`}});assert.equal(r.status,200);assert.equal((await r.json()).resultados.length,3); } finally {server.close();}
});
test('un motor pendiente impide validación',async()=>{
 const s=makeServer(async()=>[{motor:'Oracle',estado:'PENDIENTE',ms:0}],token,0); await new Promise<void>(r=>s.listen(0,'127.0.0.1',r)); const a=s.address();if(!a||typeof a==='string')throw Error('addr');try{const r=await fetch(`http://127.0.0.1:${a.port}/api/v1/diagnostico`,{method:'POST',headers:{Authorization:`Bearer ${token}`}});assert.equal(r.status,503);assert.equal((await r.json()).estado,'NO_VALIDADO');}finally{s.close();}
});
