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

export async function fetchApi<T>(path: string): Promise<T> {
  const response = await fetch(path)
  const body: unknown = await response.json()

  if (!response.ok) {
    const message =
      typeof body === 'object' &&
      body !== null &&
      'error' in body &&
      typeof body.error === 'string'
        ? body.error
        : `Request failed with status ${response.status}`
    throw new Error(message)
  }

  return body as T
}
