import { accessSync, constants, existsSync, mkdirSync } from 'node:fs'
import { createServer } from 'node:net'
import { dirname } from 'node:path'
import { dataFile } from '../server/store.mjs'

let failures = 0

function ok(message) {
  console.log(`✓ ${message}`)
}

function fail(message, hint) {
  failures += 1
  console.log(`✗ ${message}`)
  if (hint) console.log(`  → ${hint}`)
}

function warn(message) {
  console.log(`! ${message}`)
}

function isPortFree(port) {
  return new Promise(resolve => {
    const server = createServer()
    server.once('error', () => resolve(false))
    server.once('listening', () => server.close(() => resolve(true)))
    server.listen(port, '127.0.0.1')
  })
}

const nodeMajor = Number(process.versions.node.split('.')[0])
if (nodeMajor >= 22) ok(`Node.js ${process.versions.node}`)
else fail(`Node.js ${process.versions.node}`, 'Se requiere Node.js 22 o superior.')

try {
  mkdirSync(dirname(dataFile()), { recursive: true })
  accessSync(dirname(dataFile()), constants.W_OK)
  ok(`Carpeta de datos escribible (${dataFile()})`)
} catch (error) {
  fail(`No se puede escribir en la carpeta de datos: ${error.message}`)
}

if (existsSync('frontend/node_modules')) ok('Dependencias del frontend instaladas')
else fail('Faltan dependencias del frontend', 'Ejecuta: npm --prefix frontend install')

for (const port of [3001, 5173]) {
  if (await isPortFree(port)) ok(`Puerto ${port} disponible`)
  else warn(`Puerto ${port} ocupado (puede ser el entorno de desarrollo ya iniciado)`)
}

try {
  const health = await fetch('http://127.0.0.1:3001/api/health', { signal: AbortSignal.timeout(2_000) })
  if (health.ok) {
    const movements = await fetch('http://127.0.0.1:3001/api/movements', { signal: AbortSignal.timeout(2_000) }).then(response => response.json())
    ok(`API local activa: ${movements.bank.length} movimiento(s) bancario(s) y ${movements.accounting.length} contable(s)`)
  } else {
    warn(`La API local respondió con estado ${health.status}`)
  }
} catch {
  warn('La API local no está en ejecución (npm run dev la inicia)')
}

console.log('')
if (failures > 0) {
  console.log(`Diagnóstico con ${failures} problema(s). Revisa los mensajes anteriores.`)
  process.exitCode = 1
} else {
  console.log('Entorno listo para trabajar en local.')
}
