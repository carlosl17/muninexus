-- Ejecutar conectado como MUNINEXUS_PROBE, NO ADMIN.
CREATE OR REPLACE PROCEDURE MNX_FASE01_PROBE (
  p_entrada IN NUMBER,
  p_salida OUT NUMBER
) AS
BEGIN
  p_salida := p_entrada + 1;
END;
/
SELECT object_name, status FROM user_objects WHERE object_name='MNX_FASE01_PROBE';
