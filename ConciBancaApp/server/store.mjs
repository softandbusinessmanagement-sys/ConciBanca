import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createSeed } from './seed.mjs'

const DEFAULT_DATA_FILE = fileURLToPath(new URL('../data/db.json', import.meta.url))
const MOVEMENT_STATUSES = new Set(['matched', 'possible', 'review', 'pending'])
const MOVEMENT_TYPES = new Set(['Ingreso', 'Egreso'])

function invalid(message) {
  return Object.assign(new Error(message), { status: 400 })
}

export function dataFile() {
  return process.env.CONCIBANCA_DATA_FILE
    ? resolve(process.env.CONCIBANCA_DATA_FILE)
    : DEFAULT_DATA_FILE
}

export function loadDatabase() {
  const file = dataFile()
  if (!existsSync(file)) {
    const database = createSeed()
    saveDatabase(database)
    return database
  }

  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch (error) {
    throw new Error(`No se pudo leer la base local ${file}: ${error.message}`)
  }
}

export function saveDatabase(database) {
  const file = dataFile()
  mkdirSync(dirname(file), { recursive: true })
  const temporary = `${file}.tmp`
  writeFileSync(temporary, `${JSON.stringify(database, null, 2)}\n`)
  renameSync(temporary, file)
  return database
}

export function resetDatabase() {
  return saveDatabase(createSeed())
}

export function getCompanies() {
  return loadDatabase().companies
}

export function getReconciliations() {
  return loadDatabase().reconciliations
}

export function getMovements() {
  const database = loadDatabase()
  return { bank: database.bankMovements, accounting: database.accountingMovements }
}

function signedTotal(movements) {
  return movements.reduce(
    (total, movement) => total + (movement.type === 'Egreso' ? -Math.abs(movement.amount) : Math.abs(movement.amount)),
    0,
  )
}

export function getDashboard() {
  const { bank, accounting } = getMovements()
  const matched = bank.filter(movement => movement.status === 'matched').length
  const pendingBank = bank.filter(movement => movement.status !== 'matched')
  const pendingAccounting = accounting.filter(movement => movement.status !== 'matched')
  const difference = Math.abs(signedTotal(pendingBank) - signedTotal(pendingAccounting))

  return {
    bankMovements: bank.length,
    accountingMovements: accounting.length,
    matched,
    difference: Number(difference.toFixed(2)),
    percentage: bank.length ? Math.round((matched / bank.length) * 100) : 0,
  }
}

function toIdList(value) {
  if (!Array.isArray(value)) throw invalid('Se esperaba una lista de identificadores.')
  return [...new Set(value.map(Number).filter(Number.isInteger))]
}

export function matchMovements({ bankIds, accountingIds }) {
  const database = loadDatabase()
  const bankSet = new Set(toIdList(bankIds))
  const accountingSet = new Set(toIdList(accountingIds))

  let updated = 0
  for (const movement of database.bankMovements) {
    if (bankSet.has(movement.id) && movement.status !== 'matched') {
      movement.status = 'matched'
      updated += 1
    }
  }
  for (const movement of database.accountingMovements) {
    if (accountingSet.has(movement.id) && movement.status !== 'matched') {
      movement.status = 'matched'
      updated += 1
    }
  }

  saveDatabase(database)
  return { updated, movements: { bank: database.bankMovements, accounting: database.accountingMovements } }
}

function normalizeImportedMovement(raw, id) {
  const amount = Math.abs(Number(raw.amount))
  if (!Number.isFinite(amount) || amount === 0) throw invalid('El importe de un movimiento no es válido.')
  if (!MOVEMENT_TYPES.has(raw.type)) throw invalid('El tipo debe ser Ingreso o Egreso.')

  const description = String(raw.description ?? '').trim()
  if (!description) throw invalid('La descripción de un movimiento es obligatoria.')

  return {
    id,
    date: String(raw.date ?? '').trim() || 'Sin fecha',
    description,
    amount,
    type: raw.type,
    reference: String(raw.reference ?? '').trim(),
    status: MOVEMENT_STATUSES.has(raw.status) ? raw.status : 'pending',
  }
}

export function importMovements(source, movements) {
  if (source !== 'bank' && source !== 'accounting') {
    throw invalid('El origen debe ser bank o accounting.')
  }
  if (!Array.isArray(movements) || movements.length === 0) {
    throw invalid('No hay movimientos para importar.')
  }

  const database = loadDatabase()
  const target = source === 'bank' ? database.bankMovements : database.accountingMovements
  let nextId = target.reduce((maximum, movement) => Math.max(maximum, movement.id), 0) + 1

  const imported = []
  for (const raw of movements) {
    let movement
    try {
      movement = normalizeImportedMovement(raw, nextId)
    } catch (error) {
      throw invalid(`Fila ${imported.length + 1}: ${error.message}`)
    }
    nextId += 1
    imported.push(movement)
    target.push(movement)
  }

  saveDatabase(database)
  return { added: imported.length, movements: imported }
}
