-- Usar keyspace muninexus existente, creado mediante Astra DB.
CREATE TABLE IF NOT EXISTS eventos_por_tramite (
 solicitud_id int, instante timestamp, evento_id text, tipo text, origen text,
 PRIMARY KEY ((solicitud_id), instante, evento_id)
) WITH CLUSTERING ORDER BY (instante DESC, evento_id ASC);
