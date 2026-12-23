# Guía de uso - ConciBanca

ConciBanca es una aplicación web de conciliación bancaria para contadores. Funciona en
local sin credenciales ni servicios externos: el frontend está hecho con React + Vite +
TypeScript, la API con Node.js y los datos se guardan en un archivo JSON del propio
proyecto.

> Para el análisis del proyecto y el plan de mejoras, consulta
> [DIAGNOSTICO_Y_PLAN.md](DIAGNOSTICO_Y_PLAN.md).

## 1. Requisitos

- Node.js 22 o superior (probado con Node 24).
- npm 10 o superior.

No se necesita Supabase, base de datos ni conexión a internet para usarla.

## 2. Instalación

Desde `ConciBancaApp/`:

```bash
npm install
npm --prefix frontend install
```

## 3. Ejecutar en desarrollo

```bash
npm run dev
```

- Frontend: http://localhost:5173
- API local: http://127.0.0.1:3001 (el frontend la usa mediante proxy en `/api`)

También puedes levantarlas por separado:

```bash
npm run dev:api   # API local
npm run dev:web   # frontend Vite
```

No hay pantalla de inicio de sesión: la aplicación abre directamente en modo local.

## 4. Datos locales

En el primer arranque se crea `ConciBancaApp/data/db.json` con el caso demostrativo de
la UNACHU (enero 2026): empresa, conciliación, 7 movimientos bancarios y 6 contables.

- Los cambios de conciliación e importaciones se guardan en ese archivo.
- Para volver a los datos de demostración: `npm run reset`.
- Para respaldar o mover la información, copia `data/db.json`.
- El archivo está en `.gitignore`; no se versiona.

## 5. Uso de la aplicación

1. **Panel**: movimientos bancarios, contables, conciliados, diferencia y avance del
   período. Las métricas se calculan desde los datos guardados.
2. **Empresas**: empresas registradas con su cuenta, banco y moneda.
3. **Conciliaciones**: compara movimientos bancarios y contables.
   - Busca por descripción, referencia o importe.
   - Selecciona movimientos de ambos lados y usa **Relacionar seleccionados**.
   - Usa **Reconciliar** para emparejar automáticamente movimientos del mismo tipo
     (ingreso/egreso) e importe.
   - Las relaciones quedan guardadas en la base local.
4. **Importación**: carga documentos bancarios o contables. Se procesan XLS, XLSX y
   CSV; los PDF se listan pero todavía no se interpretan.
5. **Formatos**: biblioteca de plantillas de documentos.
6. **Inconsistencias**: posibles diferencias de importe, fecha o comisiones.
7. **Reportes**: exporta la conciliación a Excel o PDF desde el navegador.
8. **Flujo de caja**: comparación de ingresos y egresos del período.
9. **Configuración**: tolerancia de fechas, moneda base y reglas de coincidencia.

## 6. Importar movimientos

Desde **Importación** o **Nueva conciliación** abre el modal, elige si cargas
documentación bancaria o contable y selecciona archivos XLS, XLSX o CSV (máximo 25 MB).

Todas las hojas de cada archivo se interpretan buscando la fila de encabezados (aunque
haya títulos encima) con columnas como:

| Dato | Encabezados reconocidos |
| --- | --- |
| Fecha | `fecha`, `fecha operacion`, `fecha contable`, `date` |
| Descripción | `descripcion`, `concepto`, `detalle`, `glosa`, `beneficiario` |
| Importe | `importe`, `monto`, `amount`, `total`, `valor` |
| Cargo / abono | `cargo`/`debito`/`debe` y `abono`/`credito`/`haber` |
| Referencia | `referencia`, `documento`, `comprobante`, `numero`, `nro` |

Si existe una columna de importe se usa su signo; si no, se calcula como
`abono - cargo`. El resultado se muestra en una vista previa y se confirma con
**Importar N movimiento(s)**.

## 7. API local

La API escucha en `http://127.0.0.1:3001`.

| Método y ruta | Descripción |
| --- | --- |
| `GET /api/health` | Estado del servicio |
| `GET /api/companies` | Empresas registradas |
| `GET /api/reconciliations` | Conciliaciones del período |
| `GET /api/dashboard` | Métricas calculadas del panel |
| `GET /api/movements` | Movimientos bancarios y contables |
| `POST /api/movements/match` | Relaciona movimientos (`{ bankIds, accountingIds }`) |
| `POST /api/movements/import` | Importa movimientos (`{ source, movements }`) |
| `POST /api/reset` | Restaura los datos demostrativos |

Ejemplos:

```bash
curl http://127.0.0.1:3001/api/health
curl http://127.0.0.1:3001/api/dashboard
curl -X POST http://127.0.0.1:3001/api/movements/match \
  -H 'Content-Type: application/json' \
  -d '{"bankIds":[4],"accountingIds":[103]}'
curl -X POST http://127.0.0.1:3001/api/reset
```

## 8. Pruebas y diagnóstico

```bash
npm test         # pruebas de la base local, el importador y el motor de coincidencias
npm run lint     # oxlint del frontend
npm run build    # compilación de producción
npm run verify   # test + lint + build
npm run doctor   # Node, carpeta de datos, dependencias, puertos y API activa
```

## 9. Persistencia y respaldo

- Los datos viven en `ConciBancaApp/data/db.json`.
- Las escrituras son atómicas (archivo temporal + renombrado).
- Para respaldar: copia el archivo. Para restaurar: reemplázalo y reinicia la API.
- `npm run reset` lo regenera con los datos demostrativos.

## 10. Supabase (archivado)

La integración original con Supabase (API de Vercel, Auth, RLS y migraciones) se
conservó en `ConciBancaApp/archive/supabase/`. La aplicación activa no la usa. Las
instrucciones para restaurarla están en el README de esa carpeta.

## 11. Despliegue

El modo actual es local: los datos se guardan en disco, por lo que un despliegue
estático (por ejemplo Vercel) no tendría persistencia. Para publicarlo en la nube haría
falta volver a un backend con base de datos o desplegar la API local en un servidor con
almacenamiento persistente. Esa decisión forma parte de la siguiente fase del plan.

## 12. Solución de problemas

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| `No se pudo conectar con el servidor` | La API local está apagada | Ejecuta `npm run dev` o `npm run dev:api` |
| Puerto 3001/5173 ocupado | Otro proceso usando el puerto | Detén el proceso o revisa `npm run doctor` |
| No aparecen movimientos | Datos vacíos o archivo dañado | Ejecuta `npm run reset` |
| La importación no detecta filas | Encabezados no reconocidos | Renombra las columnas según la tabla de la sección 6 |
| Los PDF no importan | Aún no hay extracción de PDF | Usa XLS/XLSX/CSV o registra los movimientos manualmente |
| `data/db.json` no se actualiza | Falta permiso de escritura | Revisa permisos de la carpeta del proyecto |

## 13. Estructura

```
ConciBanca/
├── CONCILIACION/                 # Documentos originales del caso
├── ConciBancaApp/
│   ├── server/                   # Base local, datos semilla y reinicio
│   ├── scripts/doctor.mjs         # Diagnóstico del entorno
│   ├── data/db.json              # Datos de ejecución (generado, no versionado)
│   ├── frontend/                 # React + Vite
│   │   └── src/App.tsx            # Interfaz
│   │   └── src/matching.ts        # Motor de coincidencias
│   ├── tests/                    # Pruebas con node:test
│   ├── dev.mjs                   # API + frontend en un comando
│   ├── local-api.mjs             # API local
│   └── archive/supabase/         # Integración Supabase original
├── DIAGNOSTICO_Y_PLAN.md
└── GUIA_DE_USO.md
```

## 14. Limitaciones actuales

- La extracción de movimientos desde PDF aún no está implementada.
- Los datos se guardan en un archivo JSON, no en una base de datos relacional.
- Las secciones Formatos, Inconsistencias, Flujo de caja y Configuración siguen siendo
  demostrativas (no persisten cambios).
- No hay autenticación ni multiusuario en el modo local.
