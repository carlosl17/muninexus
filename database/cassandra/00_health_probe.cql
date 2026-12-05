-- Crear primero el keyspace muninexus desde el portal Astra DB.
USE muninexus;
CREATE TABLE IF NOT EXISTS health_probe (id text PRIMARY KEY);
INSERT INTO health_probe (id) VALUES ('muninexus');
SELECT id FROM health_probe WHERE id = 'muninexus';
