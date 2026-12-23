# Diagnóstico y plan de trabajo - ConciBanca

Fecha del análisis: 22 de diciembre de 2026.
Última actualización: modo local sin Supabase.

## 1. Resumen ejecutivo

ConciBanca es una aplicación web de conciliación bancaria para contadores construida
con React + Vite + TypeScript en el frontend y, originalmente, funciones serverless de
Vercel con PostgreSQL en Supabase (Auth + RLS).

El proyecto compila, pasa sus pruebas y el lint está limpio. El backend Supabase
configurado apuntaba a un host que ya no existe, así que se archivó esa integración y se
implementó un **modo local completo**: una API Node.js y una base de datos JSON en el
propio proyecto. La aplicación ahora funciona sin credenciales ni servicios externos,
persiste las conciliaciones e importa movimientos desde XLS, XLSX y CSV.

## 2. Estado verificado

| Comprobación | Resultado |
| --- | --- |
| Node.js / npm | v24.21.0 / 11.19.0 |
| `npm test` | 18 pruebas, 18 correctas |
| `npm run lint` | Sin hallazgos |
| `npm run build` | Correcto (aviso: bundle JS de ~1.49 MB) |
| `npm run doctor` | Entorno listo (API activa) |
| API local | health, companies, reconciliations, dashboard y movements responden |
| Conciliación | `POST /api/movements/match` persiste y actualiza el panel |
| Importación | `POST /api/movements/import` agrega movimientos y actualiza el panel |
| Reinicio de datos | `POST /api/reset` restaura el caso demostrativo |

## 3. Arquitectura actual

```
React + Vite (frontend/src)
        │  /api (proxy de Vite)
        ▼
local-api.mjs (servidor HTTP Node)
        │
        ▼
server/store.mjs  ──►  data/db.json
        ▲
server/seed.mjs (caso demostrativo)
```

La integración original con Supabase quedó archivada en `ConciBancaApp/archive/supabase/`
(functions de Vercel, Auth, RLS, migraciones y pruebas).

## 4. Hallazgos y estado

### Resueltos en esta etapa

1. **Backend no disponible.** El host Supabase ya no existía. Se archivó Supabase y se
   creó una API local con almacenamiento persistente.
2. **Datos demostrativos fijos en el frontend.** Los movimientos vienen de la API local
   y los cambios se guardan.
3. **Conciliación sin lógica.** `findMatches` (frontend) empareja por tipo e importe y
   las relaciones se persisten en la API.
4. **Importación simulada.** Se procesan archivos XLS/XLSX/CSV, con detección de la fila
   de encabezados, mapeo de columnas, vista previa y confirmación; las filas se guardan
   como movimientos. Probado con el reporte de notas de pago real del caso.
5. **API de solo lectura.** Se agregaron endpoints POST de conciliación,
   importación y reinicio.
6. **Credenciales externas.** La aplicación activa no requiere `.env` ni claves.
7. **Manejo de errores de red.** `fetchApi` tiene tiempo máximo, manejo de respuestas
   no JSON y mensajes claros.
8. **Detalles de interfaz.** Se corrigieron el idioma/título del HTML, el signo de los
   egresos, el gráfico derivado de métricas reales y los estados de carga/vacío.
9. **Cobertura de pruebas.** Se pasó de 4 a 18 pruebas: base local, métricas,
   persistencia, importación (incluido un XLS real) y motor de coincidencias.

### Pendientes

10. **Extracción desde PDF.** Los estados bancarios y movimientos SIAF están en PDF; hoy
    solo se aceptan como referencia. Falta una biblioteca de extracción y reglas por
    banco.
11. **Base de datos relacional.** `data/db.json` es suficiente para uso local de un
    usuario, pero no para concurrencia o multiusuario. Evaluar SQLite (incluido en
    Node) o regresar a un backend gestionado.
12. **Pantallas demostrativas.** Formatos, Inconsistencias, Flujo de caja y Configuración
    aún no persisten cambios ni calculan desde los datos.
13. **Bundle grande.** Un chunk de ~1.49 MB por xlsx, jspdf, recharts y html2canvas.
    Conviene importarlos de forma dinámica.
14. **Sin CI.** Falta un flujo de GitHub Actions con pruebas, lint y build.
15. **Estructura residual.** `backend/src/main` vacío y `.github/modernize` con
    artefactos de herramientas anteriores. El `package-lock.json` de la raíz del
    repositorio está huérfano (no hay `package.json` asociado).
16. **Despliegue.** El almacenamiento en disco no es compatible con un despliegue
    estático; hay que definir el destino antes de publicar.

## 5. Fortalezas

- Arquitectura simple y entendible, con separación entre API, datos y frontend.
- Sin dependencias externas para funcionar: arranca con Node y npm.
- Datos demostrativos completos y documentos originales en `frontend/public/samples`.
- Escrituras atómicas del archivo de datos y datos de ejecución fuera de git.
- Interfaz funcional y adaptativa, con exportación Excel/PDF.
- Motor de coincidencias puro y probado, reutilizable si se conecta otro backend.

## 6. Plan de trabajo

### Fase 1 - Modo local operativo (completada)

- [x] Archivar Supabase y quitar sus credenciales de la aplicación activa.
- [x] Crear la base local persistente con datos semilla y reinicio.
- [x] Implementar la API local de lectura y escritura.
- [x] Quitar el inicio de sesión del frontend.
- [x] Conectar movimientos, conciliación e importación a la API.
- [x] Importar XLS/XLSX/CSV con vista previa y validación.
- [x] Corregir detalles de interfaz y errores de red.
- [x] Agregar `npm run dev`, `npm run doctor`, `npm run reset` y `npm run verify`.
- [x] Ampliar pruebas y documentación (guía de uso y READMEs).

### Fase 2 - Importación y datos (siguiente)

- [ ] Extraer movimientos de PDF (estados bancarios y SIAF) con reglas configurables.
- [ ] Evaluar SQLite para reemplazar el archivo JSON.
- [ ] Persistir inconsistencias, formatos, flujo de caja y configuración.
- [ ] Pruebas de componentes del frontend (Vitest + Testing Library).
- [ ] División del bundle con importaciones dinámicas.
- [ ] CI en GitHub Actions.
- [ ] Limpiar estructura residual y decidir estrategia de despliegue.

## 7. Criterios de aceptación de la Fase 1

- `npm test`, `npm run lint` y `npm run build` terminan sin errores.
- `npm run dev` levanta API y frontend sin credenciales.
- La API responde health, datos, conciliación, importación y reinicio.
- Los cambios sobreviven a un reinicio de la API.
- Existe una guía de uso completa para instalar, operar y respaldar el proyecto.
