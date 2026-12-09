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

Para ejecutar la aplicacion localmente, crea `.env` desde `.env.example` y configura
los valores del proyecto Supabase:

```bash
cp .env.example .env
npm run dev:api
```

Inicia el frontend en otra terminal con `npm --prefix frontend run dev` y abre
http://localhost:5173. El API local usa las mismas funciones que Vercel.

## Supabase

1. Crea un proyecto PostgreSQL en Supabase.
2. Ejecuta `supabase/migrations/20261209180000_initial_schema.sql` en el SQL Editor.
   La migracion crea el esquema protegido y carga los datos demostrativos de enero de 2026.
3. En Authentication, crea el usuario individual y desactiva el registro público.
4. Configura `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_URL` y
   `VITE_SUPABASE_PUBLISHABLE_KEY` localmente y en Vercel.

Las tablas tienen RLS habilitado y solo permiten lectura a usuarios autenticados. Las
funciones exigen el token de sesión de Supabase; no configures una clave `service_role`
en el frontend ni habilites el registro público.

## Despliegue en Vercel

Importa el repositorio en Vercel usando la raiz del proyecto `ConciBancaApp`. La
configuracion de `vercel.json` compila `frontend/` y publica sus archivos estaticos; las
funciones de `api/` quedan disponibles bajo `/api`.

Define las cuatro variables indicadas arriba en Project Settings > Environment Variables
antes del despliegue. Endpoints disponibles:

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
