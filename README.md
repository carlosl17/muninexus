# MUNINEXUS · prueba de concepto multimotor (Fase 04, V5.0)
Municipalidad Distrital de Nova Esperanza — demostración académica UTP. Paquete independiente: **no reemplazar** el proyecto existente ni su logo aprobado. El símbolo M× es temporal.

## 1. Abrir en Visual Studio Code
Extraer este ZIP en `D:\Proyectos\muninexus-poc` (carpeta distinta de `D:\Proyectos\muninexus`). Abrir la carpeta que contiene `package.json` mediante Archivo > Abrir carpeta. Requiere Node.js 22 y npm.
En la terminal PowerShell:
```powershell
npm install
Copy-Item .env.example .env.local
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```
Copiar el valor generado en `DIAGNOSTIC_TOKEN` de `.env.local`. No enviarlo por chat, ni mostrarlo en capturas. No ejecutar de nuevo Copy-Item si ya completaste el archivo. La instalación generará package-lock.json; conservarlo. No se pudo generar aquí por falta de acceso al registro npm.

## 2. Configurar los motores (solo cuentas de demostración)
En `.env.local`, completar únicamente variables del motor que tengas disponible. Las demás aparecerán Sin configurar.
- Neon: `POSTGRES_URL` desde Connect > connection string, preferir URL del usuario de aplicación, no administrador. Se fuerza TLS verificado en el código.
- Oracle: `ORACLE_USER`, `ORACLE_PASSWORD`, `ORACLE_CONNECT_STRING`: usar el descriptor TLS completo que proporciona OCI (TCPS), no la contraseña de la cuenta OCI ni alias como `muninexus_high`. Si la instancia exige mTLS, descargar wallet y utilizar `ewallet.pem` y su contraseña. Para Base64 del PEM, PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes('C:\ruta\ewallet.pem'))`. Pegar solo en variable privada `ORACLE_WALLET_PEM_B64`; completar `ORACLE_WALLET_PASSWORD`. No desactivar verificación de certificados, ni cambiar la ACL sin evaluar la exposición. Si OCI no permite el acceso requerido, detener y revisar la red/servidor persistente. La cadena TLS debe proceder del proveedor, incluyendo validación de identidad del servidor. El código no inicia Thick Mode.
- MongoDB Atlas: usuario de base de datos (distinto del login de Atlas), URI `mongodb+srv://...` con credenciales URL-encoded y `MONGODB_DB=muninexus`. Configurar acceso de red autorizado. No abrir el clúster al mundo por defecto. Un ping valida conexión, no permisos CRUD.
- Cassandra: crear base Astra DB **Serverless compatible con CQL**, keyspace `muninexus`, token con acceso al keyspace y Secure Connect Bundle de la región. Abrir CQL Console y ejecutar `database/cassandra/00_health_probe.cql` sentencia por sentencia (si cambia el keyspace, ajustar script y variable). En local, configurar `ASTRA_SCB_PATH` con ruta absoluta usando barras `/`; o Base64 del ZIP SCB con `[Convert]::ToBase64String([IO.File]::ReadAllBytes('C:\ruta\secure-connect.zip'))`. En Vercel usar `ASTRA_SCB_B64`, no ruta Windows. No publicar el bundle. Si la suma de variables excede 64 KB o el proveedor no admite acceso directo, usar backend persistente con archivos secretos montados. El código solo implementa Astra CQL; Cassandra autogestionado requiere adaptador específico.

## 3. Probar
```powershell
npm test
npm run build
npm run dev
```
Abrir http://localhost:3000, escribir la clave privada de diagnóstico y pulsar Verificar los cuatro motores. El diagnóstico usa POST, autorización Bearer, no-store y resultados reales; no expone cadenas ni contraseñas. Alternativamente `npm run diagnostico` carga `.env.local` y devuelve JSON; código de salida 1 si no conectan todos. El tiempo incluye conexión y consulta. Las operaciones tienen límites del driver y un límite de respuesta de 20 segundos; una llamada subyacente puede tardar en cerrar. No es monitor de disponibilidad continuo. Esta POC no implementa autenticación municipal ni RBAC; la clave es exclusivamente de diagnóstico. Usar una clave aleatoria privada, y no dejar una demo de diagnóstico pública indefinidamente.

## 4. Vercel (solo después de build exitoso)
1. Crear repositorio privado GitHub, subir solo código y archivos no sensibles. En VS Code revisar cambios antes de publicar. `git check-ignore .env.local` debe mostrar el archivo ignorado. Revisar que no existan wallets/bundles en el historial.
2. En Vercel > Add New > Project, importar repositorio, framework Next.js, Node 22, Hobby si elegible. En Environment Variables cargar valores de `.env.local` como variables privadas de Production (excepto `ASTRA_SCB_PATH`). No prefijar NEXT_PUBLIC_.
3. Deploy. Abrir URL asignada y repetir diagnóstico desde otro navegador. El estado local no acredita acceso cloud. Variables nuevas requieren redeploy. Vercel no ofrece IP estática de salida en Hobby; si el proveedor exige allowlist fija, usar backend persistente con IP autorizada. No desactivar TLS ni abrir indiscriminadamente la red.
4. Registrar las evidencias descritas en `docs/MATRIZ_EVIDENCIAS.md`. No compartir la clave de diagnóstico; el docente puede observar la sesión del expositor. Los cuatro estados Conectado requieren las cuatro operaciones reales, no solo un despliegue exitoso.

## 5. Bloqueos y estado
- Dos pruebas Node sin dependencias aprobadas; `node --check` aplicado a módulos JS. No se pudo instalar dependencias ni ejecutar build por DNS EAI_AGAIN al registro npm. No existe lockfile generado ni prueba visual de ejecución.
- No hay acceso a credenciales, redes ni cuentas cloud. No existe URL desplegada ni conexión comprobada. No se ha validado código previo MUNINEXUS: no se adjuntó y búsqueda de biblioteca recuperó prompts, no su código. No es un ZIP acumulativo del proyecto anterior; integrar solo tras revisar su arquitectura.
- Si se necesita backend persistente: conservar UI y contrato de diagnóstico, trasladar lib/diagnostics.mjs a Node en servidor autorizado, validar HTTPS, autenticación y CORS restringido si hay dos orígenes. No se implementó ese despliegue alternativo aún.
