-- TEÓRICO. Sustituir dc1 por nombre real del centro de datos.
CREATE KEYSPACE IF NOT EXISTS muninexus WITH replication = {'class':'NetworkTopologyStrategy','dc1':3};
CREATE TABLE muninexus.eventos_por_vehiculo_dia (vehiculo_id text, dia date, instante timestamp, evento_id uuid, tipo text, valor double, PRIMARY KEY ((vehiculo_id,dia),instante,evento_id)) WITH CLUSTERING ORDER BY (instante DESC, evento_id ASC);
INSERT INTO muninexus.eventos_por_vehiculo_dia (vehiculo_id,dia,instante,evento_id,tipo,valor) VALUES ('VEH-01','2026-12-01','2026-12-01T13:00:00Z',11111111-1111-4111-8111-111111111111,'TEMPERATURA',23.2);
UPDATE muninexus.eventos_por_vehiculo_dia SET valor=23.4 WHERE vehiculo_id='VEH-01' AND dia='2026-12-01' AND instante='2026-12-01T13:00:00Z' AND evento_id=11111111-1111-4111-8111-111111111111;
SELECT * FROM muninexus.eventos_por_vehiculo_dia WHERE vehiculo_id='VEH-01' AND dia='2026-12-01' LIMIT 100;
DELETE FROM muninexus.eventos_por_vehiculo_dia WHERE vehiculo_id='VEH-01' AND dia='2026-12-01' AND instante='2026-12-01T13:00:00Z' AND evento_id=11111111-1111-4111-8111-111111111111;
