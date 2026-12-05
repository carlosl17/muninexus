import { timingSafeEqual, createHash } from 'node:crypto';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
const hash = (s) => createHash('sha256').update(s).digest();
export function authorized(token, expected = process.env.DIAGNOSTIC_TOKEN) {
  return typeof expected === 'string' && expected.length >= 32 && typeof token === 'string' && timingSafeEqual(hash(token),hash(expected));
}
const definitions = [
  {id:'postgresql',name:'PostgreSQL',provider:'Neon',query:'SELECT 1 AS ok',required:['POSTGRES_URL'],run:async e=>{
    const {Client}=await import('pg'); const url=new URL(e.POSTGRES_URL);
    if (!['postgres:','postgresql:'].includes(url.protocol)) throw Error('CONFIG');
    for(const k of ['sslmode','sslcert','sslkey','sslrootcert']) url.searchParams.delete(k);
    const c=new Client({connectionString:url.toString(),ssl:{rejectUnauthorized:true},connectionTimeoutMillis:10000,query_timeout:10000,statement_timeout:10000});
    try{await c.connect();const r=await c.query('SELECT 1 AS ok');if(r.rows[0]?.ok!==1)throw Error('RESULT');return 'SELECT: 1';}finally{await c.end().catch(()=>{});}
  }},
  {id:'oracle',name:'Oracle',provider:'Oracle Cloud',query:'SELECT 1 AS OK FROM DUAL',required:['ORACLE_USER','ORACLE_PASSWORD','ORACLE_CONNECT_STRING'],run:async e=>{
    const o=(await import('oracledb')).default;
    const s=e.ORACLE_CONNECT_STRING;
    if(!/^tcps:\/\//i.test(s)&&! /\(\s*protocol\s*=\s*tcps\s*\)/i.test(s))throw Error('CONFIG');
    const cfg={user:e.ORACLE_USER,password:e.ORACLE_PASSWORD,connectString:s};
    if(e.ORACLE_WALLET_PEM_B64){cfg.walletContent=Buffer.from(e.ORACLE_WALLET_PEM_B64,'base64').toString('utf8');cfg.walletPassword=e.ORACLE_WALLET_PASSWORD||undefined;}
    let c;try{c=await o.getConnection(cfg);c.callTimeout=10000;const r=await c.execute('SELECT 1 AS OK FROM DUAL');if(r.rows?.[0]?.[0]!==1)throw Error('RESULT');return 'SELECT: 1';}finally{if(c)await c.close().catch(()=>{});}
  }},
  {id:'mongodb',name:'MongoDB',provider:'Atlas',query:'db.command({ ping: 1 })',required:['MONGODB_URI','MONGODB_DB'],run:async e=>{
    const {MongoClient}=await import('mongodb'); if(!e.MONGODB_URI.startsWith('mongodb+srv://'))throw Error('CONFIG');
    const c=new MongoClient(e.MONGODB_URI,{tls:true,tlsAllowInvalidCertificates:false,tlsAllowInvalidHostnames:false,serverSelectionTimeoutMS:10000,connectTimeoutMS:10000,socketTimeoutMS:10000,maxPoolSize:1});
    try{await c.connect();const r=await c.db(e.MONGODB_DB).command({ping:1});if(r.ok!==1)throw Error('RESULT');return 'ping: 1';}finally{await c.close().catch(()=>{});}
  }},
  {id:'cassandra',name:'Cassandra',provider:'Astra DB',query:'SELECT id FROM health_probe WHERE id = ?',required:['ASTRA_TOKEN','CASSANDRA_KEYSPACE'],extra:e=>e.ASTRA_SCB_B64||e.ASTRA_SCB_PATH,run:async e=>{
    const {default:cassandra}=await import('cassandra-driver');let dir,c;
    try{let bundle=e.ASTRA_SCB_PATH;if(e.ASTRA_SCB_B64){dir=await mkdtemp(join(tmpdir(),'mn-scb-'));bundle=join(dir,'scb.zip');await writeFile(bundle,Buffer.from(e.ASTRA_SCB_B64,'base64'),{mode:0o600});}
    c=new cassandra.Client({cloud:{secureConnectBundle:bundle},credentials:{username:'token',password:e.ASTRA_TOKEN},keyspace:e.CASSANDRA_KEYSPACE,socketOptions:{connectTimeout:10000,readTimeout:10000}});
    await c.connect();const r=await c.execute('SELECT id FROM health_probe WHERE id = ?',['muninexus'],{prepare:true});if(r.first()?.id!=='muninexus')throw Error('RESULT');return 'CQL: muninexus';
    }finally{if(c)await c.shutdown().catch(()=>{});if(dir)await rm(dir,{recursive:true,force:true}).catch(()=>{});}
  }}
];
function safeError(e){const s=String(e?.message||'');const code=String(e?.code||'');if(s==='CONFIG')return 'Formato de configuración no compatible con este modo seguro.';if(s==='RESULT')return 'Consulta ejecutada, pero resultado esperado no encontrado.';if(/timeout|timed out|ETIMEDOUT/i.test(s+' '+code))return 'Tiempo de espera agotado; revisar red y disponibilidad.';if(/auth|password|ORA-01017|ORA-28000/i.test(s+' '+code))return 'Autenticación o permisos rechazados; revisar cuenta y credenciales.';if(/certificate|TLS|SSL/i.test(s))return 'Error TLS; revisar certificados y modo de conexión.';if(/health_probe|unconfigured table|undefined table/i.test(s))return 'Crear la tabla de diagnóstico Cassandra y su fila inicial.';if(/Cannot find|ERR_MODULE_NOT_FOUND/i.test(s+' '+code))return 'Controlador no instalado o no incluido en el despliegue.';return 'No se completó la consulta; revisar configuración, red y permisos.';}
export async function diagnose(env=process.env){return Promise.all(definitions.map(async d=>{
 const base={id:d.id,name:d.name,provider:d.provider,query:d.query,checkedAt:new Date().toISOString()};
 const missing=d.required.filter(k=>!env[k]?.trim());if(d.extra&&!d.extra(env))missing.push('ASTRA_SCB_B64 o ASTRA_SCB_PATH');
 if(missing.length)return {...base,status:'unconfigured',ms:null,result:null,message:'Falta: '+missing.join(', ')};
 const start=performance.now();let timer;try{const result=await Promise.race([d.run(env),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),20000);})]);return {...base,status:'connected',ms:Math.round(performance.now()-start),result,message:'Consulta real completada.'};}catch(e){const message=safeError(e);return {...base,status:message.startsWith('Tiempo')?'timeout':'error',ms:Math.round(performance.now()-start),result:null,message};}finally{clearTimeout(timer);}
}));}
