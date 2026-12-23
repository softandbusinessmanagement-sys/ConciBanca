import { resetDatabase, dataFile } from './store.mjs'

const database = resetDatabase()
console.log(`Datos demostrativos restaurados en ${dataFile()}`)
console.log(`- ${database.companies.length} empresa(s)`)
console.log(`- ${database.reconciliations.length} conciliacion(es)`)
console.log(`- ${database.bankMovements.length} movimiento(s) bancario(s)`)
console.log(`- ${database.accountingMovements.length} movimiento(s) contable(s)`)
