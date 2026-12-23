import { spawn } from 'node:child_process'

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const children = []
let shuttingDown = false

function shutdown(code = 0) {
  if (shuttingDown) return
  shuttingDown = true
  for (const child of children) child.kill('SIGTERM')
  setTimeout(() => process.exit(code), 500)
}

function run(name, command, args) {
  const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'] })
  children.push(child)

  for (const stream of [child.stdout, child.stderr]) {
    stream.on('data', chunk => {
      for (const line of String(chunk).split('\n')) {
        if (line.trim()) console.log(`[${name}] ${line}`)
      }
    })
  }

  child.on('error', error => {
    console.error(`[${name}] No se pudo iniciar: ${error.message}`)
    shutdown(1)
  })

  child.on('exit', code => {
    if (shuttingDown) return
    console.error(`[${name}] El proceso terminó con código ${code ?? 1}. Deteniendo el entorno...`)
    shutdown(code ?? 1)
  })
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => shutdown(0))
}

run('api', process.execPath, ['local-api.mjs'])
run('web', npm, ['--prefix', 'frontend', 'run', 'dev'])

console.log('ConciBanca en desarrollo: API en http://127.0.0.1:3001 y web en http://localhost:5173')
