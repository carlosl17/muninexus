const fs=require('fs');
const path=require('path');
const o=require('oracledb');
const dir=path.join(__dirname,'../database/oracle');
const read=f=>fs.readFileSync(path.join(dir,f),'utf8').replace(/^\uFEFF/,'');
const clean=s=>s.replace(/^\s*--[^\n]*$/gm,'').trim();
const split=s=>clean(s).split(';').map(x=>x.trim()).filter(Boolean);
const ddl=split(read('01_esquema.sql'));
const tableNames=ddl.filter(s=>/^CREATE TABLE /i.test(s)).map(s=>s.match(/^CREATE TABLE (\w+)/i)[1].toUpperCase());
const groups=new Map();
for(const line of clean(read('02_datos.sql')).split(/\r?\n/).map(s=>s.trim()).filter(Boolean)){
 if(/^COMMIT;$/i.test(line)) continue;
 const m=line.match(/^INSERT INTO (\w+) \(([^)]+)\) VALUES \((.*)\);$/i); if(!m) throw Error('Formato de semilla no reconocido');
 const cols=m[2].split(',').map(s=>s.trim());
 const values=m[3].match(/(?:TIMESTAMP\s+|DATE\s+)?'(?:''|[^'])*'|NULL|-?\d+(?:\.\d+)?/gi);
 if(!values||values.length!==cols.length||values.join(', ').replace(/\s+/g,' ')!==m[3].replace(/\s+/g,' ')) throw Error('Literal no reconocido en '+m[1]);
 const types=values.map(v=>/^NULL$/i.test(v)?null:/^DATE /i.test(v)?'date':/^TIMESTAMP /i.test(v)?'timestamp':v.startsWith("'")?'string':'number');
 const row=values.map((v,i)=>types[i]===null?null:types[i]==='number'?Number(v):v.slice(v.indexOf("'")+1,-1).replace(/''/g,"'"));
 if(!groups.has(m[1])) groups.set(m[1],{cols,types:[...types],rows:[]});
 const g=groups.get(m[1]); if(g.cols.join()!==cols.join()) throw Error('Columnas inconsistentes');
 types.forEach((t,i)=>{if(t&&g.types[i]&&t!==g.types[i])throw Error('Tipo inconsistente');if(t)g.types[i]=t;});g.rows.push(row);
}
const expected=[...groups.values()].reduce((s,g)=>s+g.rows.length,0);
if(tableNames.length!==22||expected!==14301)throw Error('Semilla o DDL inesperados');
if(process.argv.includes('--check-files')){console.log('ARCHIVOS: 22 TABLAS / '+expected+' INSERTS; parser OK');process.exit(0);}
async function main(){
 const e=process.env; if(!e.ORACLE_USER||!e.ORACLE_PASSWORD||!e.ORACLE_CONNECT_STRING)throw Error('Configuracion Oracle incompleta');
 if(!/^MUNINEXUS_PROBE$/i.test(e.ORACLE_USER)) throw Error('Por seguridad se requiere MUNINEXUS_PROBE, no ADMIN');
 if(!/^tcps:\/\//i.test(e.ORACLE_CONNECT_STRING)&&!/\(\s*protocol\s*=\s*tcps\s*\)/i.test(e.ORACLE_CONNECT_STRING))throw Error('Conexion no TCPS');
 const cfg={user:e.ORACLE_USER,password:e.ORACLE_PASSWORD,connectString:e.ORACLE_CONNECT_STRING};
 if(e.ORACLE_WALLET_PEM_B64){cfg.walletContent=Buffer.from(e.ORACLE_WALLET_PEM_B64,'base64').toString('utf8');cfg.walletPassword=e.ORACLE_WALLET_PASSWORD||undefined;}
 let c,stage='CONEXION';
 try{
 c=await o.getConnection(cfg);c.callTimeout=60000;
 const run=(sql,binds=[],options={})=>c.execute(sql,binds,options);
 const scalar=async(sql)=>(await run(sql)).rows[0][0];
 console.log('ORACLE CONECTADO:',await scalar('SELECT USER FROM DUAL'));
 stage='PRIVILEGIOS'; const privileges=new Set((await run('SELECT privilege FROM session_privs')).rows.map(r=>r[0]));
 const missing=['CREATE TABLE','CREATE PROCEDURE','CREATE SEQUENCE'].filter(x=>!privileges.has(x));
 if(missing.length)throw Error('Faltan privilegios: '+missing.join(', '));
 const defaultTs=await scalar('SELECT default_tablespace FROM user_users');
 const quota=(await run('SELECT max_bytes, bytes FROM user_ts_quotas WHERE tablespace_name=:ts',{ts:defaultTs})).rows[0];
 if(!privileges.has('UNLIMITED TABLESPACE')&&(!quota||Number(quota[0])!==-1&&Number(quota[0])-Number(quota[1])<10*1024*1024))throw Error('Cuota insuficiente en '+defaultTs+' (se requiere al menos 10 MB libres)');
 stage='DDL'; const tables=new Set((await run('SELECT table_name FROM user_tables')).rows.map(r=>r[0]));
 const indexes=new Set((await run('SELECT index_name FROM user_indexes')).rows.map(r=>r[0]));
 // Reintento no destructivo: nunca se eliminan objetos existentes.
 for(const sql of ddl){const m=sql.match(/^CREATE (TABLE|INDEX) (\w+)/i);if(!m)throw Error('DDL inesperado');const set=m[1].toUpperCase()==='TABLE'?tables:indexes;if(!set.has(m[2].toUpperCase())){await run(sql);set.add(m[2].toUpperCase());}}
 console.log('DDL: 22 TABLAS Y 7 INDICES PRESENTES');
 stage='DML';const before=[];for(const t of tableNames){before.push({t,n:Number(await scalar('SELECT COUNT(*) FROM '+t)),expected:groups.get(t.toLowerCase())?.rows.length||0});}
 if(before.every(r=>r.n===0)){
  for(const [table,g] of groups){
   const params=g.types.map((t,i)=>t==='date'?`TO_DATE(:${i+1},'YYYY-MM-DD')`:t==='timestamp'?`TO_TIMESTAMP(:${i+1},'YYYY-MM-DD HH24:MI:SS')`:`:${i+1}`);
   const bindDefs=g.types.map((t,i)=>t==='number'?{type:o.NUMBER}:{type:o.STRING,maxSize:Math.max(1,...g.rows.map(r=>r[i]===null?0:Buffer.byteLength(String(r[i]),'utf8')))});
   const sql=`INSERT INTO ${table} (${g.cols.join(',')}) VALUES (${params.join(',')})`;
   for(let i=0;i<g.rows.length;i+=500) await c.executeMany(sql,g.rows.slice(i,i+500),{bindDefs,autoCommit:false});
   console.log('CARGA',table,g.rows.length);
  }
  await c.commit();
 }else if(before.every(r=>r.n===r.expected)) console.log('SEMILLA YA PRESENTE: conteos coinciden; sin reinsercion');
 else throw Error('Hay datos previos distintos de la semilla; no se modifica ni elimina nada');
 let total=0;for(const t of tableNames){const n=Number(await scalar('SELECT COUNT(*) FROM '+t));if(n!==(groups.get(t.toLowerCase())?.rows.length||0))throw Error('Conteo incorrecto en '+t);total+=n;}
 console.log('DML: '+total+' REGISTROS VERIFICADOS');
 stage='CONSULTAS Y VISTAS';const queries=split(read('03_consultas_vistas.sql'));let selects=0,views=0;
 for(const sql of queries){if(/^SELECT /i.test(sql)){const r=await run(sql,[],{resultSet:true});let n=0;try{for(;;){const batch=await r.resultSet.getRows(500);n+=batch.length;if(batch.length<500)break;}}finally{await r.resultSet.close();}console.log('CONSULTA',++selects,'FILAS',n);}else if(/^CREATE OR REPLACE VIEW /i.test(sql)){await run(sql);views++;}else throw Error('Consulta no reconocida');}
 if(selects!==23||views!==5)throw Error('Cantidad inesperada de consultas/vistas');
 stage='RUTINAS';const routines=clean(read('04_rutinas.sql')).split(/^\s*\/\s*$/m).map(x=>x.trim()).filter(Boolean);
 for(const sql of routines){await run(sql);const m=sql.match(/^CREATE OR REPLACE (FUNCTION|PROCEDURE) (\w+)/i);const r=await run('SELECT status FROM user_objects WHERE object_name=:n AND object_type=:t',{n:m[2].toUpperCase(),t:m[1].toUpperCase()});if(r.rows[0]?.[0]!=='VALID'){console.table((await run('SELECT line,position,text FROM user_errors WHERE name=:n ORDER BY sequence',{n:m[2].toUpperCase()})).rows);throw Error('Rutina invalida: '+m[2]);}}
 stage='PRUEBAS FUNCIONALES';
 const checks=[['fn_total_ciudadano','solicitud','ciudadano_id'],['fn_total_servicio','solicitud','servicio_id'],['fn_total_sede','solicitud','sede_id'],['fn_atenciones_trabajador','atencion','trabajador_id'],['fn_total_estado','solicitud','estado_id'],['fn_total_inspector','inspeccion','trabajador_id'],['fn_citas_ciudadano','cita','ciudadano_id'],['fn_pagos_solicitud','pago','solicitud_id']];
 for(const [fn,t,col] of checks){const actual=await scalar(`SELECT ${fn}(1) FROM DUAL`);const exp=await scalar(`SELECT COUNT(*) FROM ${t} WHERE ${col}=1`);if(actual!==exp)throw Error('Fallo '+fn);console.log('FUNCION VALIDADA:',fn,actual);}
 try{
 await run("BEGIN cambiar_estado(12,0,2,2,'PRUEBA F06'); registrar_atencion(3,39,'PRUEBA F06'); desactivar_servicio(1); cancelar_cita(1); END;");
 const tests=["SELECT COUNT(*) FROM solicitud WHERE id=12 AND estado_id=2 AND version=1","SELECT COUNT(*) FROM atencion WHERE solicitud_id=3 AND trabajador_id=39 AND detalle='PRUEBA F06'","SELECT COUNT(*) FROM servicio WHERE id=1 AND activo=0","SELECT COUNT(*) FROM cita WHERE id=1 AND estado='CANCELADA'"];
 for(const q of tests)if(Number(await scalar(q))!==1)throw Error('Fallo prueba de procedimiento');
 console.log('PROCEDIMIENTOS: 4/4 VALIDOS');
 }finally{await c.rollback();}
 console.log('ORACLE OK: 22 TABLAS / 14301 REGISTROS / 23 CONSULTAS / 5 VISTAS / 8 FUNCIONES / 4 PROCEDIMIENTOS');
 console.log('PRUEBAS DML REVERTIDAS');
 }catch(err){if(c)await c.rollback().catch(()=>{});console.error('ETAPA:',stage,'ERROR:',err.code||'',err.message);process.exitCode=1;}
 finally{if(c)await c.close().catch(()=>{});}
}
main().catch(err=>{console.error(err.message);process.exitCode=1;});
