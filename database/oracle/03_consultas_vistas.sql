-- JOIN-01 Solicitudes con ciudadano y servicio
SELECT s.codigo,c.nombre AS ciudadano,v.nombre AS servicio,e.nombre AS estado FROM solicitud s JOIN ciudadano c ON c.id=s.ciudadano_id JOIN servicio v ON v.id=s.servicio_id JOIN estado_solicitud e ON e.id=s.estado_id;

-- JOIN-02 Volumen por sede
SELECT d.nombre,COUNT(s.id) AS total FROM sede d LEFT JOIN solicitud s ON s.sede_id=d.id GROUP BY d.nombre;

-- JOIN-03 Demanda por servicio
SELECT v.nombre,COUNT(s.id) AS total FROM servicio v LEFT JOIN solicitud s ON s.servicio_id=v.id GROUP BY v.nombre ORDER BY total DESC;

-- JOIN-04 Trabajadores por área
SELECT a.nombre,COUNT(t.id) AS total FROM area a LEFT JOIN trabajador t ON t.area_id=a.id GROUP BY a.nombre;

-- JOIN-05 Historial por solicitud
SELECT s.codigo,h.fecha_evento,e.nombre,h.observacion FROM historial_solicitud h JOIN solicitud s ON s.id=h.solicitud_id JOIN estado_solicitud e ON e.id=h.estado_id;

-- JOIN-06 Responsable asignado
SELECT s.codigo,t.nombre,a.fecha_inicio FROM asignacion a JOIN solicitud s ON s.id=a.solicitud_id JOIN trabajador t ON t.id=a.trabajador_id WHERE a.fecha_fin IS NULL;

-- JOIN-07 Recaudación por sede
SELECT d.nombre,SUM(dp.cantidad*dp.importe_unitario) AS monto FROM detalle_pago dp JOIN pago p ON p.id=dp.pago_id JOIN solicitud s ON s.id=p.solicitud_id JOIN sede d ON d.id=s.sede_id WHERE p.estado='REGISTRADO' GROUP BY d.nombre;

-- JOIN-08 Conceptos más utilizados
SELECT c.nombre,SUM(dp.cantidad) AS unidades FROM detalle_pago dp JOIN concepto_pago c ON c.id=dp.concepto_id JOIN pago p ON p.id=dp.pago_id WHERE p.estado='REGISTRADO' GROUP BY c.nombre ORDER BY unidades DESC;

-- JOIN-09 Atención por operador
SELECT t.nombre,COUNT(a.id) AS total FROM trabajador t LEFT JOIN atencion a ON a.trabajador_id=t.id GROUP BY t.nombre;

-- JOIN-10 Citas por sede
SELECT d.nombre,c.fecha_hora,v.nombre AS servicio FROM cita c JOIN sede d ON d.id=c.sede_id JOIN servicio v ON v.id=c.servicio_id;

-- JOIN-11 Inspecciones programadas
SELECT i.id,s.codigo,t.nombre,i.fecha_programada FROM inspeccion i JOIN solicitud s ON s.id=i.solicitud_id JOIN trabajador t ON t.id=i.trabajador_id WHERE i.estado='PROGRAMADA';

-- JOIN-12 Permisos por rol
SELECT r.nombre,p.codigo FROM rol r JOIN rol_permiso rp ON rp.rol_id=r.id JOIN permiso p ON p.id=rp.permiso_id;

-- JOIN-13 Demanda por gerencia
SELECT g.nombre,COUNT(s.id) AS total FROM gerencia g JOIN area a ON a.gerencia_id=g.id JOIN servicio v ON v.area_id=a.id LEFT JOIN solicitud s ON s.servicio_id=v.id GROUP BY g.nombre;

-- JOIN-14 Ciudadanos recurrentes
SELECT c.codigo,COUNT(s.id) AS total FROM ciudadano c JOIN solicitud s ON s.ciudadano_id=c.id GROUP BY c.codigo HAVING COUNT(s.id)>1 ORDER BY total DESC;

-- JOIN-15 Solicitudes fuera de plazo al cierre
SELECT s.codigo,v.nombre,s.fecha_limite,s.fecha_cierre FROM solicitud s JOIN servicio v ON v.id=s.servicio_id WHERE s.fecha_cierre>s.fecha_limite;
-- SUB-01 Ciudadanos sin trámites
SELECT codigo FROM ciudadano c WHERE NOT EXISTS (SELECT 1 FROM solicitud s WHERE s.ciudadano_id=c.id);

-- SUB-02 Servicios con demanda superior a la media
SELECT nombre FROM servicio v WHERE (SELECT COUNT(*) FROM solicitud s WHERE s.servicio_id=v.id)>((SELECT COUNT(*) FROM solicitud) / NULLIF((SELECT COUNT(*) FROM servicio), 0));

-- SUB-03 Solicitudes sin pago
SELECT codigo FROM solicitud s WHERE NOT EXISTS (SELECT 1 FROM pago p WHERE p.solicitud_id=s.id AND p.estado='REGISTRADO');

-- SUB-04 Trabajadores con asignaciones
SELECT nombre FROM trabajador t WHERE EXISTS (SELECT 1 FROM asignacion a WHERE a.trabajador_id=t.id);

-- SUB-05 Solicitudes de sede central
SELECT codigo FROM solicitud WHERE sede_id IN (SELECT id FROM sede WHERE codigo='S1');

-- SUB-06 Servicios sin solicitudes
SELECT nombre FROM servicio v WHERE NOT EXISTS (SELECT 1 FROM solicitud s WHERE s.servicio_id=v.id);

-- SUB-07 Pagos sobre tarifa media
SELECT id FROM detalle_pago WHERE importe_unitario>(SELECT AVG(importe_unitario) FROM detalle_pago);

-- SUB-08 Último evento por solicitud
SELECT h.solicitud_id,h.estado_id,h.fecha_evento FROM historial_solicitud h WHERE h.id=(SELECT MAX(x.id) FROM historial_solicitud x WHERE x.solicitud_id=h.solicitud_id);
CREATE OR REPLACE VIEW v_solicitud_detalle AS SELECT s.codigo,c.nombre AS ciudadano,v.nombre AS servicio,e.nombre AS estado FROM solicitud s JOIN ciudadano c ON c.id=s.ciudadano_id JOIN servicio v ON v.id=s.servicio_id JOIN estado_solicitud e ON e.id=s.estado_id;

CREATE OR REPLACE VIEW v_demanda_sede AS SELECT d.nombre,COUNT(s.id) AS total FROM sede d LEFT JOIN solicitud s ON s.sede_id=d.id GROUP BY d.nombre;

CREATE OR REPLACE VIEW v_demanda_servicio AS SELECT v.nombre,COUNT(s.id) AS total FROM servicio v LEFT JOIN solicitud s ON s.servicio_id=v.id GROUP BY v.nombre;

CREATE OR REPLACE VIEW v_recaudacion_sede AS SELECT d.nombre,SUM(dp.cantidad*dp.importe_unitario) AS monto FROM detalle_pago dp JOIN pago p ON p.id=dp.pago_id JOIN solicitud s ON s.id=p.solicitud_id JOIN sede d ON d.id=s.sede_id WHERE p.estado='REGISTRADO' GROUP BY d.nombre;

CREATE OR REPLACE VIEW v_operador_atencion AS SELECT t.nombre,COUNT(a.id) AS total FROM trabajador t LEFT JOIN atencion a ON a.trabajador_id=t.id GROUP BY t.nombre;
