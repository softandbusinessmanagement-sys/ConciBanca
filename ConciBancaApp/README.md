# ConciBanca

Aplicación web de conciliación bancaria para contadores. El frontend está hecho con
React + Vite + TypeScript; la API local con Node.js y los datos se guardan en
`data/db.json`.

La guía completa está en [../GUIA_DE_USO.md](../GUIA_DE_USO.md) y el diagnóstico del
proyecto en [../DIAGNOSTICO_Y_PLAN.md](../DIAGNOSTICO_Y_PLAN.md).

## Desarrollo local

Requiere Node.js 22 o superior. No necesita credenciales ni Supabase.

```bash
npm install
npm --prefix frontend install
npm run doctor   # revisa Node, datos, dependencias y puertos
npm run dev      # levanta API (3001) y frontend (5173)
```

Para ejecutar por separado:

```bash
npm run dev:api  # API local
npm run dev:web  # frontend Vite
```

Verificación completa:

```bash
npm run verify   # pruebas + lint + build
```

El frontend queda en http://localhost:5173 y la API en http://127.0.0.1:3001.

## Datos

Los datos de ejecución viven en `data/db.json` (no se versiona) y se inicializan con el
caso demostrativo. Para restaurarlos:

```bash
npm run reset
```

## Supabase

La integración original quedó archivada en [`archive/supabase/`](archive/supabase/) y no
la usa la aplicación activa. Ahí están las funciones de Vercel, las migraciones SQL y las
instrucciones para restaurarla.

## Endpoints locales

- `GET /api/health`
- `GET /api/companies`
- `GET /api/reconciliations`
- `GET /api/dashboard`
- `GET /api/movements`
- `POST /api/movements/match`
- `POST /api/movements/import`
- `POST /api/reset`

## Contenido incluido

- Caso demostrativo de UNACHU, enero de 2026.
- Documentos originales en `frontend/public/samples`.
- Dashboard, empresas, conciliación, importación, formatos, inconsistencias,
  reportes, flujo de caja y configuración.
- Exportación Excel y PDF desde el navegador.
