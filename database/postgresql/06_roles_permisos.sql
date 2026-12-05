-- MUNINEXUS V5.0 - Fase 05 - Roles PostgreSQL
-- Roles de grupo NOLOGIN. No cambia el usuario de conexion de Render.
-- Ejecutar como propietario de los objetos, en muninexus_db, una sola vez.
BEGIN;
SET LOCAL search_path TO public;
DO $$ BEGIN
 IF current_database() <> 'muninexus_db' THEN
   RAISE EXCEPTION 'Base de datos incorrecta';
 END IF;
END $$;
CREATE ROLE mnx_pg_reportes NOLOGIN;
CREATE ROLE mnx_pg_operador NOLOGIN;
CREATE ROLE mnx_pg_admin NOLOGIN;
GRANT USAGE ON SCHEMA public TO mnx_pg_reportes, mnx_pg_operador, mnx_pg_admin;
GRANT SELECT ON public.v_demanda_sede, public.v_demanda_servicio,
 public.v_recaudacion_sede TO mnx_pg_reportes;
-- Procedimientos existentes son SECURITY INVOKER: requieren privilegios subyacentes.
GRANT SELECT ON public.solicitud, public.trabajador, public.asignacion,
 public.ciudadano, public.servicio, public.sede, public.estado_solicitud,
 public.cita, public.atencion TO mnx_pg_operador;
GRANT UPDATE (estado_id, version, fecha_cierre) ON public.solicitud TO mnx_pg_operador;
GRANT UPDATE (estado) ON public.cita TO mnx_pg_operador;
GRANT INSERT ON public.historial_solicitud, public.atencion, public.outbox_evento TO mnx_pg_operador;
GRANT USAGE ON SEQUENCE public.historial_solicitud_id_seq, public.atencion_id_seq,
 public.outbox_evento_id_seq TO mnx_pg_operador;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO mnx_pg_admin;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO mnx_pg_admin;
-- PostgreSQL concede EXECUTE a PUBLIC por defecto. Retirar solo de rutinas del proyecto.
REVOKE EXECUTE ON PROCEDURE public.cambiar_estado(bigint,bigint,bigint,bigint,varchar),
 public.registrar_atencion(bigint,bigint,varchar), public.cancelar_cita(bigint),
 public.desactivar_servicio(bigint) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.fn_total_ciudadano(bigint), public.fn_total_servicio(bigint),
 public.fn_total_sede(bigint), public.fn_atenciones_trabajador(bigint) FROM PUBLIC;
GRANT EXECUTE ON PROCEDURE public.cambiar_estado(bigint,bigint,bigint,bigint,varchar),
 public.registrar_atencion(bigint,bigint,varchar), public.cancelar_cita(bigint) TO mnx_pg_operador, mnx_pg_admin;
GRANT EXECUTE ON PROCEDURE public.desactivar_servicio(bigint) TO mnx_pg_admin;
GRANT EXECUTE ON FUNCTION public.fn_total_ciudadano(bigint), public.fn_total_servicio(bigint),
 public.fn_total_sede(bigint), public.fn_atenciones_trabajador(bigint) TO mnx_pg_operador, mnx_pg_admin;
DO $$ BEGIN
 IF NOT has_table_privilege('mnx_pg_reportes','public.v_demanda_sede','SELECT')
 OR has_table_privilege('mnx_pg_reportes','public.solicitud','SELECT')
 OR has_any_column_privilege('mnx_pg_reportes','public.solicitud','UPDATE')
 OR has_table_privilege('mnx_pg_reportes','public.usuario','SELECT')
 OR has_function_privilege('mnx_pg_reportes','public.cancelar_cita(bigint)','EXECUTE') THEN
   RAISE EXCEPTION 'Permisos incorrectos: reportes'; END IF;
 IF NOT has_column_privilege('mnx_pg_operador','public.solicitud','estado_id','UPDATE')
 OR NOT has_table_privilege('mnx_pg_operador','public.outbox_evento','INSERT')
 OR NOT has_function_privilege('mnx_pg_operador','public.cambiar_estado(bigint,bigint,bigint,bigint,varchar)','EXECUTE')
 OR has_any_column_privilege('mnx_pg_operador','public.servicio','UPDATE')
 OR has_table_privilege('mnx_pg_operador','public.usuario','SELECT')
 OR has_table_privilege('mnx_pg_operador','public.solicitud','DELETE')
 OR has_function_privilege('mnx_pg_operador','public.desactivar_servicio(bigint)','EXECUTE') THEN
   RAISE EXCEPTION 'Permisos incorrectos: operador'; END IF;
 IF NOT has_table_privilege('mnx_pg_admin','public.usuario','SELECT')
 OR NOT has_function_privilege('mnx_pg_admin','public.desactivar_servicio(bigint)','EXECUTE')
 OR NOT has_table_privilege('mnx_pg_admin','public.solicitud','DELETE') THEN
   RAISE EXCEPTION 'Permisos incorrectos: admin'; END IF;
END $$;
COMMIT;
SELECT rolname AS rol, rolcanlogin AS permite_login,
 has_table_privilege(rolname,'public.v_demanda_sede','SELECT') AS reportes,
 has_any_column_privilege(rolname,'public.solicitud','UPDATE') AS modificar_solicitud,
 has_table_privilege(rolname,'public.usuario','SELECT') AS leer_usuario,
 has_function_privilege(rolname,'public.desactivar_servicio(bigint)','EXECUTE') AS desactivar_servicio
FROM pg_roles WHERE rolname IN ('mnx_pg_reportes','mnx_pg_operador','mnx_pg_admin') ORDER BY rolname;
