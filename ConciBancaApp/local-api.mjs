import { createServer } from 'node:http'
import health from './api/health.ts'
import companies from './api/companies.ts'
import reconciliations from './api/reconciliations.ts'
import dashboard from './api/dashboard.ts'

const handlers = new Map([
  ['/api/health', health],
  ['/api/companies', companies],
  ['/api/reconciliations', reconciliations],
  ['/api/dashboard', dashboard],
])

const server = createServer(async (req, res) => {
  const pathname = new URL(req.url ?? '/', 'http://localhost').pathname
  const handler = handlers.get(pathname)

  if (!handler) {
    res.writeHead(404, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: 'Not found.' }))
    return
  }

  const vercelResponse = {
    status(code) {
      res.statusCode = code
      return this
    },
    setHeader(name, value) {
      res.setHeader(name, value)
    },
    json(body) {
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify(body))
      return this
    },
  }

  try {
    await handler(req, vercelResponse)
  } catch (error) {
    console.error('Local API request failed:', error)
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ error: 'Internal server error.' }))
    }
  }
})

server.listen(3001, '127.0.0.1', () => {
  console.log('Local API listening on http://127.0.0.1:3001')
})
