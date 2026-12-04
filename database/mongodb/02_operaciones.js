const m=db.getSiblingDB("muninexus_db");
// Consultas M01-M15
m.incidencias.find({estado:"REGISTRADA"}).limit(20);
m.incidencias.find({prioridad:"ALTA"});
m.incidencias.find({sede_id:1});
m.incidencias.find({categoria:"Residuos"});
m.incidencias.find({fecha:{$gte:"2026-06-01"}});
m.fichas_inspeccion.find({estado:"BORRADOR"});
m.fichas_inspeccion.find({tipo:"AMBIENTAL"});
m.fichas_inspeccion.find({inspeccion_id:1});
m.encuestas.find({calificacion:{$gte:4}});
m.encuestas.find({sede_id:2});
m.encuestas.find({servicio_id:1});
m.eventos_auditoria.find({solicitud_id:1}).sort({fecha:-1});
m.eventos_auditoria.find({tipo:"SOLICITUD_REGISTRADA"}).limit(10);
m.notificaciones.find({ciudadano_id:1,leida:false});
m.notificaciones.find({leida:false}).limit(20);
// Agregaciones A01-A05
m.incidencias.aggregate([{$group:{_id:"$categoria",total:{$sum:1}}},{$sort:{total:-1}}]);
m.incidencias.aggregate([{$group:{_id:"$sede_id",total:{$sum:1}}}]);
m.encuestas.aggregate([{$group:{_id:"$servicio_id",promedio:{$avg:"$calificacion"}}}]);
m.fichas_inspeccion.aggregate([{$group:{_id:"$tipo",total:{$sum:1}}}]);
m.eventos_auditoria.aggregate([{$group:{_id:"$tipo",total:{$sum:1}}}]);
// Actualizaciones U01-U05 sobre copias aisladas; no modificar la semilla base.
for (const c of ["incidencias","fichas_inspeccion","encuestas","eventos_auditoria","notificaciones"]) { const x=m[c].findOne(); if(x){x._id="TEST-"+c; m[c].replaceOne({_id:x._id},x,{upsert:true});} }
m.incidencias.updateOne({_id:"TEST-incidencias"},{$set:{estado:"ATENDIDA"},$inc:{version:1}});
m.fichas_inspeccion.updateOne({_id:"TEST-fichas_inspeccion"},{$set:{estado:"REVISADA"},$inc:{version:1}});
m.encuestas.updateOne({_id:"TEST-encuestas"},{$set:{calificacion:5}});
m.eventos_auditoria.updateOne({_id:"TEST-eventos_auditoria"},{$set:{origen:"PRUEBA"}});
m.notificaciones.updateOne({_id:"TEST-notificaciones"},{$set:{leida:true}});
for (const c of ["incidencias","fichas_inspeccion","encuestas","eventos_auditoria","notificaciones"]) m[c].deleteOne({_id:"TEST-"+c});
