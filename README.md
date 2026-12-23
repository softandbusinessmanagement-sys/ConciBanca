# ConciBanca

Aplicación web de conciliación bancaria para contadores. Funciona en local sin
credenciales: React + Vite en el frontend, una API Node.js y los datos persistidos en el
propio proyecto. El caso demostrativo es la conciliación de la UNACHU, cuenta
00383-005248 del Banco de la Nación, enero de 2026.

- [Guía de uso](GUIA_DE_USO.md): instalación, operación, importación, respaldo y despliegue.
- [Diagnóstico y plan de trabajo](DIAGNOSTICO_Y_PLAN.md): hallazgos y mejoras.
- Código de la aplicación: [ConciBancaApp](ConciBancaApp).
- Documentos originales del caso: [CONCILIACION](CONCILIACION).

Inicio rápido:

```bash
cd ConciBancaApp
npm install && npm --prefix frontend install
npm run dev
```

Abre http://localhost:5173. No se necesita ningún servicio externo.
