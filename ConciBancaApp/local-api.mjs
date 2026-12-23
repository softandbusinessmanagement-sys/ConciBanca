import { createServer } from 'node:http'
import {
  getCompanies,
  getDashboard,
  getMovements,
  getReconciliations,
  importMovements,
  matchMovements,
  resetDatabase,
} from './server/store.mjs'

const MAX_BODY_BYTES = 5 * 1024 * 1024

function send(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  })
  res.end(JSON.stringify(body))
}

async function readJson(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY_BYTES) {
      throw Object.assign(new Error('El cuerpo de la solicitud es demasiado grande.'), { status: 413 })
    }
    chunks.push(chunk)
  }
  if (!chunks.length) return {}

  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw Object.assign(new Error('El cuerpo debe ser JSON válido.'), { status: 400 })
  }
}

const routes = [
  {
    path: '/api/health',
    methods: { GET: () => ({ status: 'ok', service: 'ConciBanca API local' }) },
  },
  {
    path: '/api/companies',
    methods: { GET: () => getCompanies() },
  },
  {
    path: '/api/reconciliations',
    methods: { GET: () => getReconciliations() },
  },
  {
    path: '/api/dashboard',
    methods: { GET: () => getDashboard() },
  },
  {
    path: '/api/movements',
    methods: { GET: () => getMovements() },
  },
  {
    path: '/api/movements/match',
    methods: { POST: body => matchMovements({ bankIds: body.bankIds, accountingIds: body.accountingIds }) },
  },
  {
    path: '/api/movements/import',
    methods: { POST: body => importMovements(body.source, body.movements) },
  },
  {
    path: '/api/reset',
    methods: {
      POST: () => {
        resetDatabase()
        return { restored: true }
      },
    },
  },
]

const server = createServer(async (req, res) => {
  const pathname = new URL(req.url ?? '/', 'http://localhost').pathname
  const route = routes.find(candidate => candidate.path === pathname)

  if (!route) {
    send(res, 404, { error: 'Ruta no encontrada.' })
    return
  }

  const handler = route.methods[req.method ?? 'GET']
  if (!handler) {
    res.setHeader('Allow', Object.keys(route.methods).join(', '))
    send(res, 405, { error: 'Método no permitido.' })
    return
  }

  try {
    const body = req.method === 'POST' ? await readJson(req) : undefined
    send(res, 200, await handler(body, req))
  } catch (error) {
    console.error('Local API request failed:', error.message)
    send(res, error.status ?? 500, {
      error: error.status ? error.message : 'Error interno del servidor local.',
    })
  }
})

const port = Number(process.env.PORT ?? 3001)
server.listen(port, '127.0.0.1', () => {
  console.log(`Local API listening on http://127.0.0.1:${port}`)
})
