# Auditoría inicial y plan de cierre de conectividad
## Fuentes y alcance
- Word oficial (7 páginas): requisitos y rúbrica. Cap. II exige la misma solución en PostgreSQL y Oracle; cap. III define mínimos; cap. IV no exige distribución física; cap. V Cassandra teórico, demostración final menciona cuatro motores; cap. VI CSV y análisis; cap. VII conclusiones. Cassandra real es ampliación del prompt V5.0, no condición textual de ejecución CQL del Word.
- PDF hospitalario (73 páginas): ejemplo de siete capítulos; pp. 2–5 problema/requerimientos/selección; pp. 6–9 modelo/diccionario/DDL; capítulo V desarrolla Cassandra teórico y VI análisis. No trasladar supuestos ni métricas hospitalarias. PPT (42 diapositivas): diap. 8 RF/RNF, 13 roles de motores, 14 modelo relacional, 15–29 consultas/subconsultas. Útil como esquema visual; capturas hospitalarias no acreditan MUNINEXUS.
- ZIP PolyglotDB: Express, rutas y servicios independientes, cinco motores PG/Mongo/Cassandra/Redis/Neo4j, `src/config/cassandra.js` usa localhost, `src/index.js` devuelve health estático; no Oracle. Sin LICENSE en el archivo ZIP inspeccionado: no reutilizar código. Adoptar patrones, no copiar implementación.
- ZIP Restaurante: Maven/Java Swing, `ConexionManager.java`, DAOs y vistas, scripts PostgreSQL/Oracle, Mongo y Hive. LICENSE MIT presente; no copiar secretos ni código sin necesidad. Es referencia de separación de repositorios y SQL, no interfaz web ni Cassandra.
- Proyecto MUNINEXUS existente: prompts previos recuperados, código ejecutable e informe Etapa I no disponibles en este conjunto. Estado real de sus módulos pendiente de auditoría. No inferir ausencia de implementación.

## Arquitectura objetivo (provisional)
Next.js / React / TS en Vercel Node runtime → adaptadores pg, oracledb Thin, mongodb, cassandra-driver → Neon / OCI Autonomous / Atlas / Astra Serverless. Backend en servidor persistente si ACL fija, mTLS/bundle o restricciones serverless bloquean Vercel. Presupuesto objetivo S/0, no garantizado: comprobar elegibilidad y cuotas. Primero probar conectividad; después integrar en el proyecto original. En esta POC el diseño CSS propio sustituye temporalmente Tailwind/shadcn; no se instalaron esos componentes ni gráficos antes de la conexión.

## Distribución de datos propuesta
PG: dueño de ciudadanos, catálogos, trámites y estados; Oracle: equivalente relacional académico con scripts y datos de prueba propios, más módulo de asignación administrativa como fuente maestra de esas asignaciones. Mongo: expediente/documentos con tramite_id. Cassandra: eventos por trámite/fecha. ID común, sin FK entre motores. Outbox PG, identificadores de operación únicos, estados pendientes y reintentos idempotentes; no se promete atomicidad distribuida. No se ha implementado el flujo todavía. Propuesta se reconciliará con el MER existente antes de modificarlo.

## Matriz inicial (no es calificación)
| Criterio | Máximo | Entregable de aceptación | Estado |
|---|---:|---|---|
| Análisis | 2 | RF/RNF y justificación por motor | Documento previo no verificado |
| Relacional | 3 | MER, relacional, 3FN, diccionario, DDL/DML equivalentes | Pendiente de auditoría |
| PostgreSQL | 3 | 10 JOIN, 5 subconsultas, 3 vistas, 2 procedimientos, seguridad | Adaptador POC escrito; conexión/SQL no verificados |
| Oracle | 3 | 10 JOIN, 5 funciones, 2 procedimientos, vistas, índices, usuarios/roles | Adaptador POC escrito; conexión/SQL no verificados |
| Distribuida | 2 | Sedes, fragmentación horizontal/vertical, diagrama, concurrencia | Pendiente de auditoría |
| MongoDB | 2 | DB, colecciones, JSON, inserciones, actualizaciones, consultas, índices | Ping POC escrito; conexión/CRUD no verificados |
| Cassandra | 2 | Teoría completa, CQL y demostración; conexión adicional V5 | CQL diagnóstico escrito; ejecución no verificada |
| Indicadores | 1 | Exportación CSV, análisis descriptivo, gráficos, tablas, conclusiones | Pendiente de auditoría |
| Informe | 1 | 7 capítulos y evidencias trazables | Informe previo no disponible |
| Sustentación | 1 | 20 min, todos los integrantes y demo | Pendiente |
| Total | 20 | Evaluar al finalizar con evidencia | Sin nota asignada |

## Fases y puertas de aceptación
Etapa I: recuperar informe/código, cotejar RF/MER/rúbrica (no rehacer). Etapa II F04: validar instalación y build, configuración individual, cuatro consultas locales y remotas; F05–08 scripts equivalentes, procedimientos y NoSQL; F09 flujo integrado, F10 seguridad. Etapa III F11–16 interfaz premium, gestión municipal, laboratorio y reportes. Etapa IV F17–20 pruebas, despliegue, informe, sustentación. No avanzar a módulos dependientes sin evidencia de conectividad. Numeración V5, conservar códigos históricos si se recuperan.

## Riesgos y mitigación
- OCI login/IAM ≠ usuario SQL; revisar disponibilidad de cuenta antes de comprar nada.
- Astra free con créditos limitados: hibernación al agotar; seleccionar serverless CQL.
- Vercel Hobby sin IP fija, límites de secretos: si bloquea allowlist o bundle, mover backend a instancia autorizada. No abrir ACL general sin evaluación.
- Restricciones de Oracle administrado: probar permisos de usuario/roles en esquema académico. Si faltan, elegir entorno Oracle autorizado que permita demostrar esos requisitos.
- Dependencias y versiones: npm no accesible aquí; generar lockfile, revisar avisos y compilar antes de subir. No se ha verificado visualmente la POC.
- Duplicación de datos: separar fuente maestra y modelo equivalente académico; outbox/reintentos.

## Referencias oficiales de infraestructura
https://vercel.com/docs/plans/hobby
https://vercel.com/docs/environment-variables
https://vercel.com/docs/functions/limitations
https://vercel.com/changelog/static-ips-are-now-available-for-more-secure-connectivity
https://neon.com/docs/introduction/plans
https://www.oracle.com/cloud/free/
https://node-oracledb.readthedocs.io/en/latest/user_guide/connection_handling.html
https://www.mongodb.com/pricing
https://docs.datastax.com/en/astra-db-serverless/administration/subscription-plans.html
https://docs.datastax.com/en/astra-db-serverless/drivers/nodejs-driver.html
