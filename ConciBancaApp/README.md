# ConciBanca

Aplicacion web de conciliacion bancaria para contadores. Incluye un frontend React,
funciones API de Vercel y PostgreSQL alojado en Supabase.

## Desarrollo local

Requiere Node.js 22 o superior.

```bash
npm install
npm --prefix frontend install
npm run build
npm test
```

Para ejecutar las funciones localmente, instala Vercel CLI (`npm install -g vercel`),
crea `.env` desde `.env.example`, reemplaza sus valores por las credenciales de tu
proyecto Supabase y ejecuta:

```bash
cp .env.example .env
vercel dev
```

## Supabase

1. Crea un proyecto PostgreSQL en Supabase.
2. Ejecuta `supabase/migrations/20261209180000_initial_schema.sql` en el SQL Editor.
   La migracion crea el esquema protegido y carga los datos demostrativos de enero de 2026.
3. Configura `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` en los entornos local y de Vercel.
   La clave `service_role` es secreta: no la uses en variables `VITE_*` ni en el frontend.

Las funciones consultan Supabase en el servidor. Row Level Security esta activado en las
tablas y la clave de servicio solo se usa desde las funciones; no se exponen escrituras
publicas.

## Despliegue en Vercel

Importa el repositorio en Vercel usando la raiz del proyecto `ConciBancaApp`. La
configuracion de `vercel.json` compila `frontend/` y publica sus archivos estaticos; las
funciones de `api/` quedan disponibles bajo `/api`.

Define `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` en Project Settings > Environment
Variables antes del despliegue. Endpoints disponibles:

- `GET /api/health`
- `GET /api/companies`
- `GET /api/reconciliations`
- `GET /api/dashboard`

## Contenido incluido

- Caso demostrativo de UNACHU, enero de 2026.
- Documentos originales en `frontend/public/samples`.
- Dashboard, empresas, conciliacion, importacion, formatos, inconsistencias,
  reportes, flujo de caja y configuracion.
- Exportacion Excel y PDF desde el navegador.
