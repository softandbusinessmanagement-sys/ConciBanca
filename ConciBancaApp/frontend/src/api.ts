export type Company = {
  name: string
  shortName: string
  account: string
  bank: string
  currency: string
}

export type Reconciliation = {
  name: string
  company: string
  periodStart: string
  periodEnd: string
  bankBalance: number
  statementBalance: number
  status: string
}

export type DashboardMetrics = {
  bankMovements: number
  accountingMovements: number
  matched: number
  difference: number
  percentage: number
}

export type MovementStatus = 'matched' | 'possible' | 'review' | 'pending'

export type Movement = {
  id: number
  date: string
  description: string
  amount: number
  type: 'Ingreso' | 'Egreso'
  reference: string
  status: MovementStatus
}

export type Movements = {
  bank: Movement[]
  accounting: Movement[]
}

export type MatchResult = {
  updated: number
  movements: Movements
}

export type ImportResult = {
  added: number
  movements: Movement[]
}

const REQUEST_TIMEOUT_MS = 15_000

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      ...init,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
  } catch (reason) {
    if (reason instanceof DOMException && reason.name === 'TimeoutError') {
      throw new Error('La solicitud tardó demasiado. Intenta nuevamente.')
    }
    throw new Error('No se pudo conectar con el servidor. Verifica que la API local esté en ejecución.')
  }

  const text = await response.text()
  let body: unknown = null
  if (text) {
    try {
      body = JSON.parse(text)
    } catch {
      body = null
    }
  }

  if (!response.ok) {
    const message =
      typeof body === 'object' &&
      body !== null &&
      'error' in body &&
      typeof body.error === 'string'
        ? body.error
        : `La solicitud falló con estado ${response.status}`
    throw new Error(message)
  }

  if (body === null) throw new Error('El servidor devolvió una respuesta vacía o no válida.')

  return body as T
}

export function fetchApi<T>(path: string): Promise<T> {
  return request<T>(path)
}

export function fetchMovements(): Promise<Movements> {
  return request<Movements>('/api/movements')
}

export function matchMovements(bankIds: number[], accountingIds: number[]): Promise<MatchResult> {
  return request<MatchResult>('/api/movements/match', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bankIds, accountingIds }),
  })
}

export function importMovements(
  source: 'bank' | 'accounting',
  movements: Array<Omit<Movement, 'id' | 'status'>>,
): Promise<ImportResult> {
  return request<ImportResult>('/api/movements/import', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ source, movements }),
  })
}
