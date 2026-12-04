import { randomUUID } from 'node:crypto';
export type ProbeResult = { motor: string; estado: 'OK' | 'ERROR' | 'PENDIENTE'; ms: number; pasos?: string[]; codigo?: string };
export type Probe = () => Promise<string[]>;
class Missing extends Error {}
function required(key: string): string {
  const val = process.env[key]; if (!val?.trim()) throw new Missing(key); return val;
}
export async function runProbe(motor: string, fn: Probe): Promise<ProbeResult> {
  const start = Date.now();
  try { const pasos = await fn(); return { motor, estado: 'OK', ms: Date.now()-start, pasos }; }
  catch (e) {
    // No exponer mensajes de drivers: pueden incluir URLs, usuarios o hosts.
    if (e instanceof Missing) return { motor, estado:'PENDIENTE', ms:Date.now()-start, codigo:'CONFIG_INCOMPLETA' };
    const raw = (e as {code?:unknown})?.code;
    const codigo = typeof raw === 'string' && /^(?:[A-Z]{1,12}-?\d{1,6}|E[A-Z]{2,20})$/.test(raw) ? raw : 'ERROR_PROBE';
    return { motor, estado:'ERROR', ms:Date.now()-start, codigo };
  }
}
export async function postgres(): Promise<string[]> {
  const url = new URL(required('PG_URL'));
  if (!['postgres:', 'postgresql:'].includes(url.protocol)) throw Error('URI');
  // Evita opciones URI que puedan reemplazar las opciones SSL del driver.
  for (const k of ['sslmode','sslcert','sslkey','sslrootcert','ssl','uselibpqcompat']) url.searchParams.delete(k);
  const {Client} = await import('pg');
  const client = new Client({connectionString:url.toString(), ssl:{rejectUnauthorized:true}, connectionTimeoutMillis:30000, query_timeout:12000, statement_timeout:12000});
  try { await client.connect(); const r = await client.query('SELECT 1 AS ok'); if (r.rows[0]?.ok !== 1) throw Error('SELECT'); return ['SELECT 1']; }
  finally { await client.end(); }
}
export async function oracle(): Promise<string[]> {
  const user=required('ORACLE_USER'); const password=required('ORACLE_PASSWORD'); const connectString=required('ORACLE_CONNECT_STRING');
  if (user.toUpperCase()==='ADMIN' || user.toUpperCase()==='SYS' || user.toUpperCase()==='SYSTEM') throw Error('USER');
  const configDir=process.env.ORACLE_CONFIG_DIR; const walletLocation=process.env.ORACLE_WALLET_LOCATION;
  if (!configDir && !/^tcps:\/\//i.test(connectString) && !/PROTOCOL\s*=\s*TCPS/i.test(connectString)) throw Error('TLS_REQUIRED');
  const oracledb=(await import('oracledb')).default;
  const c=await oracledb.getConnection({user,password,connectString, ...(configDir?{configDir}:{}), ...(walletLocation?{walletLocation}:{}), ...(process.env.ORACLE_WALLET_PASSWORD?{walletPassword:process.env.ORACLE_WALLET_PASSWORD}:{}), sslServerDNMatch:true, connectTimeout:12});
  try {
    c.callTimeout=12000;
    const r=await c.execute<number[]>('SELECT 1 FROM DUAL'); if (r.rows?.[0]?.[0]!==1) throw Error('SELECT');
    const p=await c.execute('BEGIN MNX_FASE01_PROBE(:entrada, :salida); END;', {entrada:41,salida:{dir:oracledb.BIND_OUT,type:oracledb.NUMBER}});
    const salida = (p.outBinds as { salida?: number } | undefined)?.salida;
    if (salida!==42) throw Error('PLSQL');
    return ['SELECT 1 FROM DUAL','MNX_FASE01_PROBE(41) = 42'];
  } finally { await c.close(); }
}
type ProbeDocument = { _id: string; valor: number; creado: Date };
export async function mongo(): Promise<string[]> {
  const uri=required('MONGO_URI'); const dbName=required('MONGO_DB');
  const {MongoClient}=await import('mongodb');
  const c=new MongoClient(uri,{tls:true,tlsAllowInvalidCertificates:false,tlsAllowInvalidHostnames:false,serverSelectionTimeoutMS:12000,connectTimeoutMS:12000,socketTimeoutMS:12000,maxPoolSize:2});
  const id=randomUUID(); let inserted=false;
  try {
    await c.connect(); const db=c.db(dbName); await db.command({ping:1});
    const col=db.collection<ProbeDocument>('fase01_probe');
    await col.insertOne({_id:id,valor:1,creado:new Date()}); inserted=true;
    if ((await col.findOne({_id:id}))?.valor!==1) throw Error('READ');
    if ((await col.updateOne({_id:id},{$set:{valor:2}})).modifiedCount!==1) throw Error('UPDATE');
    if ((await col.findOne({_id:id}))?.valor!==2) throw Error('VERIFY');
    if ((await col.deleteOne({_id:id})).deletedCount!==1) throw Error('DELETE'); inserted=false;
    return ['ping','insertOne','findOne','updateOne','deleteOne'];
  } finally { try { if(inserted) await c.db(dbName).collection<ProbeDocument>('fase01_probe').deleteOne({_id:id}); } finally { await c.close(); } }
}
export async function allProbes(): Promise<ProbeResult[]> {
  return Promise.all([runProbe('PostgreSQL',postgres),runProbe('Oracle',oracle),runProbe('MongoDB',mongo)]);
}
