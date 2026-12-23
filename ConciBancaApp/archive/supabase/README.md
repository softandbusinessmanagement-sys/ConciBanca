# Integración Supabase (archivada)

Esta carpeta conserva la integración original de ConciBanca con Supabase: funciones API
de Vercel, cliente Supabase, migraciones SQL, pruebas y configuración de entorno
(`.env`). La aplicación activa ya no la usa y funciona en modo local.

## Por qué está archivada

El proyecto Supabase configurado dejó de existir (el host no resuelve) y se decidió
priorizar una aplicación completamente local y operativa, sin credenciales externas.

## Cómo restaurarla

Desde `ConciBancaApp/`:

```bash
mv archive/supabase/api .
mv archive/supabase/lib .
mv archive/supabase/supabase .
mv archive/supabase/tsconfig.json .
mv archive/supabase/vercel.json .
mv archive/supabase/.env.example .
mv archive/supabase/.env .env          # o crea uno nuevo desde .env.example
mv archive/supabase/frontend-supabase.ts frontend/src/supabase.ts
mv archive/supabase/api.test.mjs.disabled tests/api.test.mjs
mv archive/supabase/supabase-lib.test.mjs.disabled tests/supabase-lib.test.mjs
npm install @supabase/supabase-js
npm --prefix frontend install @supabase/supabase-js
```

Después habría que volver a conectar el frontend con la sesión de Supabase y restaurar
el proyecto (aplicar la migración, crear el usuario y configurar las claves). La
[guía de uso](../../../GUIA_DE_USO.md) documenta el flujo original de Supabase.
