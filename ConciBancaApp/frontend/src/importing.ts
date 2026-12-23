import * as XLSX from 'xlsx'
import type { Movement } from './api'

export type ImportRow = Omit<Movement, 'id' | 'status'>

const FIELD_ALIASES = {
  date: ['fecha', 'fecha operacion', 'fecha de operacion', 'fecha contable', 'fecha movimiento', 'date', 'f operacion'],
  description: ['descripcion', 'concepto', 'detalle', 'glosa', 'operacion', 'beneficiario', 'nombre', 'proveedor', 'description'],
  amount: ['importe', 'monto', 'amount', 'total', 'valor'],
  debit: ['cargo', 'debito', 'debe', 'egreso', 'salida'],
  credit: ['abono', 'credito', 'haber', 'ingreso', 'entrada'],
  reference: ['referencia', 'documento', 'comprobante', 'numero', 'nro', 'nro documento', 'referencia bancaria'],
} as const

type Field = keyof typeof FIELD_ALIASES
type ColumnMap = Map<Field, number>

function normalizeHeader(value: unknown) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\(.*?\)/g, ' ')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function parseAmount(value: unknown) {
  if (typeof value === 'number') return value
  const original = String(value ?? '').trim()
  if (!original) return Number.NaN

  const negative = original.startsWith('-') || (original.startsWith('(') && original.endsWith(')'))
  let text = original.replace(/[^\d.,]/g, '')
  if (!text) return Number.NaN

  const lastComma = text.lastIndexOf(',')
  const lastDot = text.lastIndexOf('.')
  if (lastComma !== -1 && lastDot !== -1) {
    text = lastComma > lastDot
      ? text.replace(/\./g, '').replace(',', '.')
      : text.replace(/,/g, '')
  } else if (lastComma !== -1) {
    text = text.replace(',', '.')
  }

  const amount = Number(text)
  if (!Number.isFinite(amount)) return Number.NaN
  return negative ? -amount : amount
}

function formatCellDate(value: unknown) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' })
  }
  if (typeof value === 'number') {
    const ssf = XLSX.SSF as typeof XLSX.SSF & {
      parse_date_code?: (serial: number) => { d: number; m: number; y: number } | null
    }
    const parsed = ssf.parse_date_code?.(value)
    if (parsed) {
      return `${String(parsed.d).padStart(2, '0')}/${String(parsed.m).padStart(2, '0')}/${parsed.y}`
    }
  }
  return String(value ?? '').trim()
}

function findHeaderRow(rows: unknown[][]) {
  let best = { index: -1, columns: new Map() as ColumnMap, score: 0 }
  const limit = Math.min(rows.length, 40)

  for (let index = 0; index < limit; index += 1) {
    const candidates = new Map<Field, Array<{ column: number; priority: number }>>()

    rows[index].forEach((cell, column) => {
      const header = normalizeHeader(cell)
      if (!header) return
      for (const [field, aliases] of Object.entries(FIELD_ALIASES) as Array<[Field, readonly string[]]>) {
        const priority = aliases.indexOf(header)
        if (priority === -1) continue
        const list = candidates.get(field) ?? []
        list.push({ column, priority })
        candidates.set(field, list)
      }
    })

    const columns: ColumnMap = new Map()
    for (const [field, list] of candidates) {
      list.sort((a, b) => a.priority - b.priority || a.column - b.column)
      columns.set(field, list[0].column)
    }

    const hasAmount = columns.has('amount') || columns.has('debit') || columns.has('credit')
    if (!columns.has('description') || !hasAmount) continue
    if (columns.size > best.score) best = { index, columns, score: columns.size }
  }

  return best.index === -1 ? null : best
}

function valueAt(row: unknown[], column: number | undefined) {
  if (column === undefined) return undefined
  const value = row[column]
  return value === '' || value === null ? undefined : value
}

export function parseRows(rows: unknown[][]): ImportRow[] {
  const header = findHeaderRow(rows)
  if (!header) return []

  const result: ImportRow[] = []
  for (const row of rows.slice(header.index + 1)) {
    if (!row.some(cell => cell !== '' && cell !== null && cell !== undefined)) continue

    const description = String(valueAt(row, header.columns.get('description')) ?? '').trim()
    if (!description || /^(total|subtotal|suma|saldo)\b/i.test(description)) continue

    const explicit = parseAmount(valueAt(row, header.columns.get('amount')))
    const debit = parseAmount(valueAt(row, header.columns.get('debit')))
    const credit = parseAmount(valueAt(row, header.columns.get('credit')))

    let amount = Number.isFinite(explicit) && explicit !== 0 ? explicit : Number.NaN
    if (!Number.isFinite(amount)) {
      const hasDebit = Number.isFinite(debit)
      const hasCredit = Number.isFinite(credit)
      if (!hasDebit && !hasCredit) continue
      amount = (hasCredit ? Math.abs(credit) : 0) - (hasDebit ? Math.abs(debit) : 0)
    }
    if (!Number.isFinite(amount) || amount === 0) continue

    result.push({
      date: formatCellDate(valueAt(row, header.columns.get('date'))) || 'Sin fecha',
      description,
      amount: Math.abs(amount),
      type: amount >= 0 ? 'Ingreso' : 'Egreso',
      reference: String(valueAt(row, header.columns.get('reference')) ?? '').trim(),
    })
  }

  return result
}

export function parseWorkbookData(data: ArrayBuffer | Uint8Array): ImportRow[] {
  const workbook = XLSX.read(data, { cellDates: true })
  const movements: ImportRow[] = []

  for (const sheetName of workbook.SheetNames) {
    const rows = XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets[sheetName], {
      header: 1,
      defval: '',
    })
    movements.push(...parseRows(rows))
  }

  return movements
}
