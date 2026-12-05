export const queries = {
  "postgresql": [
    {
      "id": "JOIN-01",
      "title": "Solicitudes con ciudadano y servicio",
      "sql": "SELECT s.codigo,c.nombre AS ciudadano,v.nombre AS servicio,e.nombre AS estado FROM solicitud s JOIN ciudadano c ON c.id=s.ciudadano_id JOIN servicio v ON v.id=s.servicio_id JOIN estado_solicitud e ON e.id=s.estado_id"
    },
    {
      "id": "JOIN-02",
      "title": "Volumen por sede",
      "sql": "SELECT d.nombre,COUNT(s.id) AS total FROM sede d LEFT JOIN solicitud s ON s.sede_id=d.id GROUP BY d.nombre"
    },
    {
      "id": "JOIN-03",
      "title": "Demanda por servicio",
      "sql": "SELECT v.nombre,COUNT(s.id) AS total FROM servicio v LEFT JOIN solicitud s ON s.servicio_id=v.id GROUP BY v.nombre ORDER BY total DESC"
    },
    {
      "id": "JOIN-04",
      "title": "Trabajadores por área",
      "sql": "SELECT a.nombre,COUNT(t.id) AS total FROM area a LEFT JOIN trabajador t ON t.area_id=a.id GROUP BY a.nombre"
    },
    {
      "id": "JOIN-05",
      "title": "Historial por solicitud",
      "sql": "SELECT s.codigo,h.fecha_evento,e.nombre,h.observacion FROM historial_solicitud h JOIN solicitud s ON s.id=h.solicitud_id JOIN estado_solicitud e ON e.id=h.estado_id"
    },
    {
      "id": "JOIN-06",
      "title": "Responsable asignado",
      "sql": "SELECT s.codigo,t.nombre,a.fecha_inicio FROM asignacion a JOIN solicitud s ON s.id=a.solicitud_id JOIN trabajador t ON t.id=a.trabajador_id WHERE a.fecha_fin IS NULL"
    },
    {
      "id": "JOIN-07",
      "title": "Recaudación por sede",
      "sql": "SELECT d.nombre,SUM(dp.cantidad*dp.importe_unitario) AS monto FROM detalle_pago dp JOIN pago p ON p.id=dp.pago_id JOIN solicitud s ON s.id=p.solicitud_id JOIN sede d ON d.id=s.sede_id WHERE p.estado='REGISTRADO' GROUP BY d.nombre"
    },
    {
      "id": "JOIN-08",
      "title": "Conceptos más utilizados",
      "sql": "SELECT c.nombre,SUM(dp.cantidad) AS unidades FROM detalle_pago dp JOIN concepto_pago c ON c.id=dp.concepto_id JOIN pago p ON p.id=dp.pago_id WHERE p.estado='REGISTRADO' GROUP BY c.nombre ORDER BY unidades DESC"
    },
    {
      "id": "JOIN-09",
      "title": "Atención por operador",
      "sql": "SELECT t.nombre,COUNT(a.id) AS total FROM trabajador t LEFT JOIN atencion a ON a.trabajador_id=t.id GROUP BY t.nombre"
    },
    {
      "id": "JOIN-10",
      "title": "Citas por sede",
      "sql": "SELECT d.nombre,c.fecha_hora,v.nombre AS servicio FROM cita c JOIN sede d ON d.id=c.sede_id JOIN servicio v ON v.id=c.servicio_id"
    },
    {
      "id": "JOIN-11",
      "title": "Inspecciones programadas",
      "sql": "SELECT i.id,s.codigo,t.nombre,i.fecha_programada FROM inspeccion i JOIN solicitud s ON s.id=i.solicitud_id JOIN trabajador t ON t.id=i.trabajador_id WHERE i.estado='PROGRAMADA'"
    },
    {
      "id": "JOIN-12",
      "title": "Permisos por rol",
      "sql": "SELECT r.nombre,p.codigo FROM rol r JOIN rol_permiso rp ON rp.rol_id=r.id JOIN permiso p ON p.id=rp.permiso_id"
    },
    {
      "id": "JOIN-13",
      "title": "Demanda por gerencia",
      "sql": "SELECT g.nombre,COUNT(s.id) AS total FROM gerencia g JOIN area a ON a.gerencia_id=g.id JOIN servicio v ON v.area_id=a.id LEFT JOIN solicitud s ON s.servicio_id=v.id GROUP BY g.nombre"
    },
    {
      "id": "JOIN-14",
      "title": "Ciudadanos recurrentes",
      "sql": "SELECT c.codigo,COUNT(s.id) AS total FROM ciudadano c JOIN solicitud s ON s.ciudadano_id=c.id GROUP BY c.codigo HAVING COUNT(s.id)>1 ORDER BY total DESC"
    },
    {
      "id": "JOIN-15",
      "title": "Solicitudes fuera de plazo al cierre",
      "sql": "SELECT s.codigo,v.nombre,s.fecha_limite,s.fecha_cierre FROM solicitud s JOIN servicio v ON v.id=s.servicio_id WHERE s.fecha_cierre>s.fecha_limite"
    },
    {
      "id": "SUB-01",
      "title": "Ciudadanos sin trámites",
      "sql": "SELECT codigo FROM ciudadano c WHERE NOT EXISTS (SELECT 1 FROM solicitud s WHERE s.ciudadano_id=c.id)"
    },
    {
      "id": "SUB-02",
      "title": "Servicios con demanda superior a la media",
      "sql": "SELECT nombre FROM servicio v WHERE (SELECT COUNT(*) FROM solicitud s WHERE s.servicio_id=v.id)>(SELECT COUNT(*)*1.0/(SELECT COUNT(*) FROM servicio) FROM solicitud)"
    },
    {
      "id": "SUB-03",
      "title": "Solicitudes sin pago",
      "sql": "SELECT codigo FROM solicitud s WHERE NOT EXISTS (SELECT 1 FROM pago p WHERE p.solicitud_id=s.id AND p.estado='REGISTRADO')"
    },
    {
      "id": "SUB-04",
      "title": "Trabajadores con asignaciones",
      "sql": "SELECT nombre FROM trabajador t WHERE EXISTS (SELECT 1 FROM asignacion a WHERE a.trabajador_id=t.id)"
    },
    {
      "id": "SUB-05",
      "title": "Solicitudes de sede central",
      "sql": "SELECT codigo FROM solicitud WHERE sede_id IN (SELECT id FROM sede WHERE codigo='S1')"
    },
    {
      "id": "SUB-06",
      "title": "Servicios sin solicitudes",
      "sql": "SELECT nombre FROM servicio v WHERE NOT EXISTS (SELECT 1 FROM solicitud s WHERE s.servicio_id=v.id)"
    },
    {
      "id": "SUB-07",
      "title": "Pagos sobre tarifa media",
      "sql": "SELECT id FROM detalle_pago WHERE importe_unitario>(SELECT AVG(importe_unitario) FROM detalle_pago)"
    },
    {
      "id": "SUB-08",
      "title": "Último evento por solicitud",
      "sql": "SELECT h.solicitud_id,h.estado_id,h.fecha_evento FROM historial_solicitud h WHERE h.id=(SELECT MAX(x.id) FROM historial_solicitud x WHERE x.solicitud_id=h.solicitud_id)"
    },
    {
      "id": "v_solicitud_detalle",
      "title": "v_solicitud_detalle",
      "sql": "SELECT * FROM v_solicitud_detalle"
    },
    {
      "id": "v_demanda_sede",
      "title": "v_demanda_sede",
      "sql": "SELECT * FROM v_demanda_sede"
    },
    {
      "id": "v_demanda_servicio",
      "title": "v_demanda_servicio",
      "sql": "SELECT * FROM v_demanda_servicio"
    },
    {
      "id": "v_recaudacion_sede",
      "title": "v_recaudacion_sede",
      "sql": "SELECT * FROM v_recaudacion_sede"
    },
    {
      "id": "v_operador_atencion",
      "title": "v_operador_atencion",
      "sql": "SELECT * FROM v_operador_atencion"
    }
  ],
  "oracle": [
    {
      "id": "JOIN-01",
      "title": "Solicitudes con ciudadano y servicio",
      "sql": "SELECT s.codigo,c.nombre AS ciudadano,v.nombre AS servicio,e.nombre AS estado FROM solicitud s JOIN ciudadano c ON c.id=s.ciudadano_id JOIN servicio v ON v.id=s.servicio_id JOIN estado_solicitud e ON e.id=s.estado_id"
    },
    {
      "id": "JOIN-02",
      "title": "Volumen por sede",
      "sql": "SELECT d.nombre,COUNT(s.id) AS total FROM sede d LEFT JOIN solicitud s ON s.sede_id=d.id GROUP BY d.nombre"
    },
    {
      "id": "JOIN-03",
      "title": "Demanda por servicio",
      "sql": "SELECT v.nombre,COUNT(s.id) AS total FROM servicio v LEFT JOIN solicitud s ON s.servicio_id=v.id GROUP BY v.nombre ORDER BY total DESC"
    },
    {
      "id": "JOIN-04",
      "title": "Trabajadores por área",
      "sql": "SELECT a.nombre,COUNT(t.id) AS total FROM area a LEFT JOIN trabajador t ON t.area_id=a.id GROUP BY a.nombre"
    },
    {
      "id": "JOIN-05",
      "title": "Historial por solicitud",
      "sql": "SELECT s.codigo,h.fecha_evento,e.nombre,h.observacion FROM historial_solicitud h JOIN solicitud s ON s.id=h.solicitud_id JOIN estado_solicitud e ON e.id=h.estado_id"
    },
    {
      "id": "JOIN-06",
      "title": "Responsable asignado",
      "sql": "SELECT s.codigo,t.nombre,a.fecha_inicio FROM asignacion a JOIN solicitud s ON s.id=a.solicitud_id JOIN trabajador t ON t.id=a.trabajador_id WHERE a.fecha_fin IS NULL"
    },
    {
      "id": "JOIN-07",
      "title": "Recaudación por sede",
      "sql": "SELECT d.nombre,SUM(dp.cantidad*dp.importe_unitario) AS monto FROM detalle_pago dp JOIN pago p ON p.id=dp.pago_id JOIN solicitud s ON s.id=p.solicitud_id JOIN sede d ON d.id=s.sede_id WHERE p.estado='REGISTRADO' GROUP BY d.nombre"
    },
    {
      "id": "JOIN-08",
      "title": "Conceptos más utilizados",
      "sql": "SELECT c.nombre,SUM(dp.cantidad) AS unidades FROM detalle_pago dp JOIN concepto_pago c ON c.id=dp.concepto_id JOIN pago p ON p.id=dp.pago_id WHERE p.estado='REGISTRADO' GROUP BY c.nombre ORDER BY unidades DESC"
    },
    {
      "id": "JOIN-09",
      "title": "Atención por operador",
      "sql": "SELECT t.nombre,COUNT(a.id) AS total FROM trabajador t LEFT JOIN atencion a ON a.trabajador_id=t.id GROUP BY t.nombre"
    },
    {
      "id": "JOIN-10",
      "title": "Citas por sede",
      "sql": "SELECT d.nombre,c.fecha_hora,v.nombre AS servicio FROM cita c JOIN sede d ON d.id=c.sede_id JOIN servicio v ON v.id=c.servicio_id"
    },
    {
      "id": "JOIN-11",
      "title": "Inspecciones programadas",
      "sql": "SELECT i.id,s.codigo,t.nombre,i.fecha_programada FROM inspeccion i JOIN solicitud s ON s.id=i.solicitud_id JOIN trabajador t ON t.id=i.trabajador_id WHERE i.estado='PROGRAMADA'"
    },
    {
      "id": "JOIN-12",
      "title": "Permisos por rol",
      "sql": "SELECT r.nombre,p.codigo FROM rol r JOIN rol_permiso rp ON rp.rol_id=r.id JOIN permiso p ON p.id=rp.permiso_id"
    },
    {
      "id": "JOIN-13",
      "title": "Demanda por gerencia",
      "sql": "SELECT g.nombre,COUNT(s.id) AS total FROM gerencia g JOIN area a ON a.gerencia_id=g.id JOIN servicio v ON v.area_id=a.id LEFT JOIN solicitud s ON s.servicio_id=v.id GROUP BY g.nombre"
    },
    {
      "id": "JOIN-14",
      "title": "Ciudadanos recurrentes",
      "sql": "SELECT c.codigo,COUNT(s.id) AS total FROM ciudadano c JOIN solicitud s ON s.ciudadano_id=c.id GROUP BY c.codigo HAVING COUNT(s.id)>1 ORDER BY total DESC"
    },
    {
      "id": "JOIN-15",
      "title": "Solicitudes fuera de plazo al cierre",
      "sql": "SELECT s.codigo,v.nombre,s.fecha_limite,s.fecha_cierre FROM solicitud s JOIN servicio v ON v.id=s.servicio_id WHERE s.fecha_cierre>s.fecha_limite"
    },
    {
      "id": "SUB-01",
      "title": "Ciudadanos sin trámites",
      "sql": "SELECT codigo FROM ciudadano c WHERE NOT EXISTS (SELECT 1 FROM solicitud s WHERE s.ciudadano_id=c.id)"
    },
    {
      "id": "SUB-02",
      "title": "Servicios con demanda superior a la media",
      "sql": "SELECT nombre FROM servicio v WHERE (SELECT COUNT(*) FROM solicitud s WHERE s.servicio_id=v.id)>((SELECT COUNT(*) FROM solicitud) / NULLIF((SELECT COUNT(*) FROM servicio), 0))"
    },
    {
      "id": "SUB-03",
      "title": "Solicitudes sin pago",
      "sql": "SELECT codigo FROM solicitud s WHERE NOT EXISTS (SELECT 1 FROM pago p WHERE p.solicitud_id=s.id AND p.estado='REGISTRADO')"
    },
    {
      "id": "SUB-04",
      "title": "Trabajadores con asignaciones",
      "sql": "SELECT nombre FROM trabajador t WHERE EXISTS (SELECT 1 FROM asignacion a WHERE a.trabajador_id=t.id)"
    },
    {
      "id": "SUB-05",
      "title": "Solicitudes de sede central",
      "sql": "SELECT codigo FROM solicitud WHERE sede_id IN (SELECT id FROM sede WHERE codigo='S1')"
    },
    {
      "id": "SUB-06",
      "title": "Servicios sin solicitudes",
      "sql": "SELECT nombre FROM servicio v WHERE NOT EXISTS (SELECT 1 FROM solicitud s WHERE s.servicio_id=v.id)"
    },
    {
      "id": "SUB-07",
      "title": "Pagos sobre tarifa media",
      "sql": "SELECT id FROM detalle_pago WHERE importe_unitario>(SELECT AVG(importe_unitario) FROM detalle_pago)"
    },
    {
      "id": "SUB-08",
      "title": "Último evento por solicitud",
      "sql": "SELECT h.solicitud_id,h.estado_id,h.fecha_evento FROM historial_solicitud h WHERE h.id=(SELECT MAX(x.id) FROM historial_solicitud x WHERE x.solicitud_id=h.solicitud_id)"
    },
    {
      "id": "v_solicitud_detalle",
      "title": "v_solicitud_detalle",
      "sql": "SELECT * FROM v_solicitud_detalle"
    },
    {
      "id": "v_demanda_sede",
      "title": "v_demanda_sede",
      "sql": "SELECT * FROM v_demanda_sede"
    },
    {
      "id": "v_demanda_servicio",
      "title": "v_demanda_servicio",
      "sql": "SELECT * FROM v_demanda_servicio"
    },
    {
      "id": "v_recaudacion_sede",
      "title": "v_recaudacion_sede",
      "sql": "SELECT * FROM v_recaudacion_sede"
    },
    {
      "id": "v_operador_atencion",
      "title": "v_operador_atencion",
      "sql": "SELECT * FROM v_operador_atencion"
    }
  ]
};
