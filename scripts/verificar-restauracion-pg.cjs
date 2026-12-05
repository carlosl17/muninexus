const { Client } = require('pg');
const crypto = require('crypto');
const fs = require('fs');
const archivo = 'D:/Respaldos/MUNINEXUS/postgresql/MUNINEXUS_PG_2026-12-05T21-55-50-826Z.dump';
async function main(){
 if(crypto.createHash('sha256').update(fs.readFileSync(archivo)).digest('hex') !== '9aea2ddbf535fb95d282287bc53dee0b5b18c5e2dbd2ff82b68faff033a5f6c5') throw Error('SHA256 no coincide');
 const url = new URL(process.env.POSTGRES_URL);
 if(url.pathname!=='/muninexus_db') throw Error('Origen incorrecto');
 for(const k of ['sslmode','sslcert','sslkey','sslrootcert']) url.searchParams.delete(k);
 const src = new Client({connectionString:url.href,ssl:{rejectUnauthorized:true},connectionTimeoutMillis:30000});
 url.pathname='/muninexus_restore_f05';
 const dst = new Client({connectionString:url.href,ssl:{rejectUnauthorized:true},connectionTimeoutMillis:30000});
 try{
 await Promise.all([src.connect(),dst.connect()]);
 const tables = async c => (await c.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE' ORDER BY table_name")).rows.map(r=>r.table_name);
 const [a,b] = await Promise.all([tables(src),tables(dst)]);
 if(a.length!==22||JSON.stringify(a)!==JSON.stringify(b)) throw Error('Inventario de tablas distinto');
 const inspect = async c=>{const rows=[]; for(const table of a){if(!/^[a-z_]+$/.test(table)) throw Error('Nombre inesperado'); const r=await c.query(`SELECT count(*)::int AS total, md5(coalesce(string_agg(to_jsonb(t)::text, chr(10) ORDER BY id),'')) AS huella FROM public."${table}" t`);rows.push({tabla:table,...r.rows[0]});} return rows;};
 const [x,y]=await Promise.all([inspect(src),inspect(dst)]);
 const comp=x.map((r,i)=>({tabla:r.tabla,origen:r.total,restaurada:y[i].total,contenido:r.huella===y[i].huella?'IGUAL':'DISTINTO'})); console.table(comp);
 if(comp.some(r=>r.origen!==r.restaurada||r.contenido!=='IGUAL')) throw Error('Datos distintos');
 const n=x.reduce((s,r)=>s+r.total,0); if(n!==14301) throw Error('Total distinto de la semilla esperada: '+n);
 const objects=async c=>(await c.query(`SELECT 'vistas' AS tipo, count(*)::int AS n FROM information_schema.views WHERE table_schema='public' UNION ALL SELECT 'funciones',count(*)::int FROM information_schema.routines WHERE routine_schema='public' AND routine_type='FUNCTION' UNION ALL SELECT 'procedimientos',count(*)::int FROM information_schema.routines WHERE routine_schema='public' AND routine_type='PROCEDURE' UNION ALL SELECT 'triggers',count(*)::int FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND NOT t.tgisinternal UNION ALL SELECT 'indices_ix',count(*)::int FROM pg_indexes WHERE schemaname='public' AND left(indexname,3)='ix_'`)).rows;
 const [o,p]=await Promise.all([objects(src),objects(dst)]); console.table(o.map((r,i)=>({tipo:r.tipo,origen:r.n,restaurada:p[i].n}))); if(JSON.stringify(o)!==JSON.stringify(p)) throw Error('Objetos distintos');
 console.log('POSTGRESQL RESTAURACION VALIDADA: 22 TABLAS / 14301 REGISTROS / HUELLAS IGUALES');
 } finally{await Promise.allSettled([src.end(),dst.end()]);}
}
main().catch(e=>{console.error('ERROR PG:',e.code||e.message);process.exitCode=1;});
