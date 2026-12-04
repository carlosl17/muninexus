-- Ejecutar con usuario propietario. Pruebas pendientes.
CREATE OR REPLACE PROCEDURE cambiar_estado(p_id bigint,p_version bigint,p_estado bigint,p_actor bigint,p_obs varchar)
LANGUAGE plpgsql AS $$
DECLARE v_anterior bigint; v_fecha date; v_sede bigint;
BEGIN
 SELECT estado_id,fecha_registro,sede_id INTO STRICT v_anterior,v_fecha,v_sede FROM solicitud WHERE id=p_id AND version=p_version FOR UPDATE;
 IF NOT ((v_anterior=1 AND p_estado=2) OR (v_anterior=2 AND p_estado=3) OR (v_anterior=3 AND p_estado IN (4,5))) THEN RAISE EXCEPTION 'Transición inválida'; END IF;
 IF NOT EXISTS(SELECT 1 FROM trabajador WHERE id=p_actor AND sede_id=v_sede AND activo=1) THEN RAISE EXCEPTION 'Actor no habilitado'; END IF;
 UPDATE solicitud SET estado_id=p_estado,version=version+1,fecha_cierre=CASE WHEN p_estado IN(4,5) THEN CURRENT_DATE ELSE NULL END WHERE id=p_id;
 INSERT INTO historial_solicitud(solicitud_id,estado_id,trabajador_id,fecha_evento,observacion) VALUES(p_id,p_estado,p_actor,CURRENT_DATE,p_obs);
END $$;
CREATE OR REPLACE PROCEDURE registrar_atencion(p_sol bigint,p_actor bigint,p_detalle varchar)
LANGUAGE plpgsql AS $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM asignacion WHERE solicitud_id=p_sol AND trabajador_id=p_actor AND fecha_fin IS NULL) THEN RAISE EXCEPTION 'Sin asignación activa'; END IF;
 INSERT INTO atencion(solicitud_id,trabajador_id,fecha_atencion,detalle) VALUES(p_sol,p_actor,CURRENT_DATE,p_detalle);
END $$;
CREATE OR REPLACE PROCEDURE desactivar_servicio(p_id bigint) LANGUAGE plpgsql AS $$ BEGIN UPDATE servicio SET activo=0 WHERE id=p_id; END $$;
CREATE OR REPLACE PROCEDURE cancelar_cita(p_id bigint) LANGUAGE plpgsql AS $$ BEGIN UPDATE cita SET estado='CANCELADA' WHERE id=p_id AND estado='PROGRAMADA'; END $$;
CREATE OR REPLACE FUNCTION fn_total_ciudadano(p_id bigint) RETURNS bigint LANGUAGE sql STABLE AS $$ SELECT COUNT(*) FROM solicitud WHERE ciudadano_id=p_id $$;
CREATE OR REPLACE FUNCTION fn_total_servicio(p_id bigint) RETURNS bigint LANGUAGE sql STABLE AS $$ SELECT COUNT(*) FROM solicitud WHERE servicio_id=p_id $$;
CREATE OR REPLACE FUNCTION fn_total_sede(p_id bigint) RETURNS bigint LANGUAGE sql STABLE AS $$ SELECT COUNT(*) FROM solicitud WHERE sede_id=p_id $$;
CREATE OR REPLACE FUNCTION fn_atenciones_trabajador(p_id bigint) RETURNS bigint LANGUAGE sql STABLE AS $$ SELECT COUNT(*) FROM atencion WHERE trabajador_id=p_id $$;
