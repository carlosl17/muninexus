-- MUNINEXUS V5.0 | Fase 05 | PostgreSQL
-- Instala tres triggers sobre el modelo de Etapa I.
-- Las pruebas se revierten; las definiciones se confirman solo si pasan.
BEGIN;
SET LOCAL search_path TO public;

CREATE OR REPLACE FUNCTION public.fn_trg_validar_solicitud_activa()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.ciudadano
                   WHERE id = NEW.ciudadano_id AND activo = 1)
       OR NOT EXISTS (SELECT 1 FROM public.servicio
                      WHERE id = NEW.servicio_id AND activo = 1) THEN
        RAISE EXCEPTION 'Ciudadano o servicio no habilitado'
            USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.fn_trg_validar_transicion()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.estado_id IS DISTINCT FROM OLD.estado_id THEN
        IF NOT ((OLD.estado_id = 1 AND NEW.estado_id = 2)
             OR (OLD.estado_id = 2 AND NEW.estado_id = 3)
             OR (OLD.estado_id = 3 AND NEW.estado_id IN (4,5)))
           OR NEW.version IS DISTINCT FROM OLD.version + 1 THEN
            RAISE EXCEPTION 'Transicion o version invalida'
                USING ERRCODE = '23514';
        END IF;
    END IF;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.fn_trg_evento_estado()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.estado_id IS DISTINCT FROM OLD.estado_id THEN
        INSERT INTO public.outbox_evento
            (solicitud_id, tipo, clave_evento, payload, fecha_creacion, estado)
        VALUES (NEW.id, 'CAMBIO_ESTADO',
                'PG:SOL:' || NEW.id || ':V:' || NEW.version,
                jsonb_build_object('solicitud_id',NEW.id,
                    'estado_anterior',OLD.estado_id,
                    'estado_nuevo',NEW.estado_id,
                    'version',NEW.version)::text,
                CURRENT_TIMESTAMP, 'PENDIENTE');
    END IF;
    RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_solicitud_activa ON public.solicitud;
CREATE TRIGGER trg_solicitud_activa
BEFORE INSERT ON public.solicitud
FOR EACH ROW EXECUTE FUNCTION public.fn_trg_validar_solicitud_activa();

DROP TRIGGER IF EXISTS trg_solicitud_transicion ON public.solicitud;
CREATE TRIGGER trg_solicitud_transicion
BEFORE UPDATE OF estado_id ON public.solicitud
FOR EACH ROW EXECUTE FUNCTION public.fn_trg_validar_transicion();

DROP TRIGGER IF EXISTS trg_solicitud_evento ON public.solicitud;
CREATE TRIGGER trg_solicitud_evento
AFTER UPDATE OF estado_id ON public.solicitud
FOR EACH ROW EXECUTE FUNCTION public.fn_trg_evento_estado();

-- Pruebas positivas y negativas en una subtransaccion reversible.
DO $$
DECLARE v_id bigint; v_eventos bigint; v_historial bigint;
BEGIN
    SELECT COUNT(*) INTO v_eventos FROM public.outbox_evento;
    SELECT COUNT(*) INTO v_historial FROM public.historial_solicitud;
    IF NOT EXISTS (SELECT 1 FROM public.solicitud WHERE id=12 AND estado_id=1 AND version=0) THEN
        RAISE EXCEPTION 'Precondicion de prueba incumplida: solicitud 12';
    END IF;
    BEGIN
        INSERT INTO public.solicitud
            (codigo, ciudadano_id, servicio_id, sede_id, estado_id,
             fecha_registro, fecha_limite, asunto, version)
        VALUES ('TEST-F05-TRG',341,24,2,1,CURRENT_DATE,CURRENT_DATE+6,'Prueba reversible',0)
        RETURNING id INTO v_id;

        UPDATE public.servicio SET activo=0 WHERE id=24;
        BEGIN
            INSERT INTO public.solicitud
                (codigo, ciudadano_id, servicio_id, sede_id, estado_id,
                 fecha_registro, fecha_limite, asunto, version)
            VALUES ('TEST-F05-RECHAZO',341,24,2,1,CURRENT_DATE,CURRENT_DATE+6,'Prueba reversible',0);
            RAISE EXCEPTION 'Fallo: se acepto un servicio inactivo';
        EXCEPTION WHEN check_violation THEN
            IF SQLERRM <> 'Ciudadano o servicio no habilitado' THEN RAISE; END IF;
        END;

        BEGIN
            UPDATE public.solicitud SET estado_id=4, version=1 WHERE id=v_id;
            RAISE EXCEPTION 'Fallo: se acepto una transicion invalida';
        EXCEPTION WHEN check_violation THEN
            IF SQLERRM <> 'Transicion o version invalida' THEN RAISE; END IF;
        END;
        BEGIN
            UPDATE public.solicitud SET estado_id=2 WHERE id=v_id;
            RAISE EXCEPTION 'Fallo: se acepto una version invalida';
        EXCEPTION WHEN check_violation THEN
            IF SQLERRM <> 'Transicion o version invalida' THEN RAISE; END IF;
        END;

        CALL public.cambiar_estado(12,0,2,2,'PRUEBA TRIGGERS FASE 05');
        IF NOT EXISTS (SELECT 1 FROM public.solicitud WHERE id=12 AND estado_id=2 AND version=1)
           OR NOT EXISTS (SELECT 1 FROM public.outbox_evento WHERE solicitud_id=12
               AND clave_evento='PG:SOL:12:V:1' AND estado='PENDIENTE'
               AND payload::jsonb->>'estado_nuevo'='2')
           OR (SELECT COUNT(*) FROM public.outbox_evento) <> v_eventos+1
           OR (SELECT COUNT(*) FROM public.historial_solicitud) <> v_historial+1 THEN
            RAISE EXCEPTION 'Fallo: cambio de estado, historial o evento';
        END IF;
        -- Solo se alcanza esta excepcion si todas las comprobaciones pasan.
        RAISE EXCEPTION 'Revertir pruebas exitosas' USING ERRCODE='PZ005';
    EXCEPTION WHEN SQLSTATE 'PZ005' THEN
        NULL;
    END;
    IF EXISTS (SELECT 1 FROM public.solicitud WHERE codigo IN ('TEST-F05-TRG','TEST-F05-RECHAZO'))
       OR NOT EXISTS (SELECT 1 FROM public.solicitud WHERE id=12 AND estado_id=1 AND version=0)
       OR NOT EXISTS (SELECT 1 FROM public.servicio WHERE id=24 AND activo=1)
       OR (SELECT COUNT(*) FROM public.outbox_evento) <> v_eventos
       OR (SELECT COUNT(*) FROM public.historial_solicitud) <> v_historial THEN
        RAISE EXCEPTION 'Fallo: reversion de pruebas';
    END IF;
    RAISE NOTICE '3 triggers validados; modificaciones de prueba revertidas';
END $$;
COMMIT;

SELECT t.tgname AS trigger, c.relname AS tabla,
       CASE WHEN t.tgenabled='O' THEN 'HABILITADO' ELSE t.tgenabled::text END AS estado
FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid
JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE NOT t.tgisinternal AND n.nspname='public' AND c.relname='solicitud'
AND t.tgname IN ('trg_solicitud_activa','trg_solicitud_transicion','trg_solicitud_evento')
ORDER BY t.tgname;
