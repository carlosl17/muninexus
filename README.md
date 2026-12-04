# MUNINEXUS — Gestión Municipal Inteligente
**Conectamos servicios, transformamos ciudades.**
Municipalidad Distrital de Nova Esperanza (ficticia) | UTP Base de Datos II 2026-2

## Estado
Etapa II, Fase 01: diagnóstico de infraestructura. Código y pruebas de HTTP con dobles de prueba preparados; instalación de drivers, conectividad remota y costos reales pendientes. No se ha desplegado ninguna cuenta. No hay datos reales. Fase 02 bloqueada hasta validar los 3 motores desde Render.

## Inicio en Windows PowerShell
Lea `ACTUALIZACION_FASE_01.txt` y `docs/architecture/GUIA_FASE_01.md`. Instale Node.js 24 LTS, Git, VS Code. Desde la raíz:
```powershell
npm install
npm run check
npm test
Copy-Item .env.example .env
code .env
node --env-file=.env apps/api/src/server.ts
```
En otra terminal:
```powershell
Invoke-RestMethod http://localhost:8080/health
powershell -NoProfile -ExecutionPolicy Bypass -File .\infrastructure\fase01\diagnostico.ps1
```
`/health` no consulta bases de datos. `POST /api/v1/diagnostico` exige token Bearer y ejecuta pruebas reales; HTTP 503 si hay un fallo o falta configuración. No se deben compartir tokens, contraseñas, wallet, URI ni datos de facturación. `apps/web` y paquetes UI quedan reservados para las siguientes fases. No ejecutar los scripts DDL/DML de Etapa I todavía.

## Archivos acumulativos
`docs/etapa-I/` contiene los tres archivos originales y anexos extraídos, sin edición. `database/` conserva los scripts preliminares (no ejecutados). `docs/diagrams` y `docs/matrices` conservan los diseños. `infrastructure/fase01/` contiene el procedimiento de prueba Oracle y el cliente PowerShell. No se dispone de archivo de logotipo independiente en los anexos recuperados; se preserva el informe y se recuperará el recurso oficial antes de Fase 06.
