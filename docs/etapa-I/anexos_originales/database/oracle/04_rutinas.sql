-- Ejecutar como propietario mediante SQL Developer / SQLcl. Pruebas pendientes.
CREATE OR REPLACE PROCEDURE cambiar_estado(p_id NUMBER,p_version NUMBER,p_estado NUMBER,p_actor NUMBER,p_obs VARCHAR2) AS
 v_anterior NUMBER; v_sede NUMBER; v_actor NUMBER;
BEGIN
 SELECT estado_id,sede_id INTO v_anterior,v_sede FROM solicitud WHERE id=p_id AND version=p_version FOR UPDATE;
 IF NOT ((v_anterior=1 AND p_estado=2) OR (v_anterior=2 AND p_estado=3) OR (v_anterior=3 AND p_estado IN (4,5))) THEN RAISE_APPLICATION_ERROR(-20001,'Transición inválida'); END IF;
 SELECT COUNT(*) INTO v_actor FROM trabajador WHERE id=p_actor AND sede_id=v_sede AND activo=1;
 IF v_actor=0 THEN RAISE_APPLICATION_ERROR(-20002,'Actor no habilitado'); END IF;
 UPDATE solicitud SET estado_id=p_estado,version=version+1,fecha_cierre=CASE WHEN p_estado IN(4,5) THEN TRUNC(CURRENT_DATE) ELSE NULL END WHERE id=p_id;
 INSERT INTO historial_solicitud(solicitud_id,estado_id,trabajador_id,fecha_evento,observacion) VALUES(p_id,p_estado,p_actor,TRUNC(CURRENT_DATE),p_obs);
END;
/
CREATE OR REPLACE PROCEDURE registrar_atencion(p_sol NUMBER,p_actor NUMBER,p_detalle VARCHAR2) AS v_count NUMBER;
BEGIN SELECT COUNT(*) INTO v_count FROM asignacion WHERE solicitud_id=p_sol AND trabajador_id=p_actor AND fecha_fin IS NULL;
 IF v_count=0 THEN RAISE_APPLICATION_ERROR(-20003,'Sin asignación activa'); END IF;
 INSERT INTO atencion(solicitud_id,trabajador_id,fecha_atencion,detalle) VALUES(p_sol,p_actor,TRUNC(CURRENT_DATE),p_detalle);
END;
/
CREATE OR REPLACE PROCEDURE desactivar_servicio(p_id NUMBER) AS BEGIN UPDATE servicio SET activo=0 WHERE id=p_id; END;
/
CREATE OR REPLACE PROCEDURE cancelar_cita(p_id NUMBER) AS BEGIN UPDATE cita SET estado='CANCELADA' WHERE id=p_id AND estado='PROGRAMADA'; END;
/
CREATE OR REPLACE FUNCTION fn_total_ciudadano(p_id NUMBER) RETURN NUMBER AS v_count NUMBER; BEGIN SELECT COUNT(*) INTO v_count FROM solicitud WHERE ciudadano_id=p_id; RETURN v_count; END;
/
CREATE OR REPLACE FUNCTION fn_total_servicio(p_id NUMBER) RETURN NUMBER AS v_count NUMBER; BEGIN SELECT COUNT(*) INTO v_count FROM solicitud WHERE servicio_id=p_id; RETURN v_count; END;
/
CREATE OR REPLACE FUNCTION fn_total_sede(p_id NUMBER) RETURN NUMBER AS v_count NUMBER; BEGIN SELECT COUNT(*) INTO v_count FROM solicitud WHERE sede_id=p_id; RETURN v_count; END;
/
CREATE OR REPLACE FUNCTION fn_atenciones_trabajador(p_id NUMBER) RETURN NUMBER AS v_count NUMBER; BEGIN SELECT COUNT(*) INTO v_count FROM atencion WHERE trabajador_id=p_id; RETURN v_count; END;
/
CREATE OR REPLACE FUNCTION fn_total_estado(p_id NUMBER) RETURN NUMBER AS v_count NUMBER; BEGIN SELECT COUNT(*) INTO v_count FROM solicitud WHERE estado_id=p_id; RETURN v_count; END;
/
CREATE OR REPLACE FUNCTION fn_total_inspector(p_id NUMBER) RETURN NUMBER AS v_count NUMBER; BEGIN SELECT COUNT(*) INTO v_count FROM inspeccion WHERE trabajador_id=p_id; RETURN v_count; END;
/
CREATE OR REPLACE FUNCTION fn_citas_ciudadano(p_id NUMBER) RETURN NUMBER AS v_count NUMBER; BEGIN SELECT COUNT(*) INTO v_count FROM cita WHERE ciudadano_id=p_id; RETURN v_count; END;
/
CREATE OR REPLACE FUNCTION fn_pagos_solicitud(p_id NUMBER) RETURN NUMBER AS v_count NUMBER; BEGIN SELECT COUNT(*) INTO v_count FROM pago WHERE solicitud_id=p_id; RETURN v_count; END;
/
