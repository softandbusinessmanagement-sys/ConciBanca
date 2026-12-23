export type MovementStatus = 'matched' | 'possible' | 'review' | 'pending'

export type MatchCandidate = {
  id: number
  amount: number
  type: 'Ingreso' | 'Egreso'
  status: MovementStatus
}

export type MovementMatch = {
  bankId: number
  accountingId: number
  amount: number
}

/**
 * Busca coincidencias exactas entre movimientos bancarios y contables.
 * Solo relaciona movimientos del mismo tipo (Ingreso/Egreso) y con el mismo
 * importe absoluto, y nunca reutiliza un movimiento ya relacionado.
 */
export function findMatches(
  bankMovements: MatchCandidate[],
  accountingMovements: MatchCandidate[],
): MovementMatch[] {
  const usedAccounting = new Set<number>()
  const matches: MovementMatch[] = []

  for (const bank of bankMovements) {
    if (bank.status === 'matched') continue

    const accounting = accountingMovements.find(candidate =>
      !usedAccounting.has(candidate.id) &&
      candidate.status !== 'matched' &&
      candidate.type === bank.type &&
      Math.abs(candidate.amount) === Math.abs(bank.amount),
    )

    if (!accounting) continue

    usedAccounting.add(accounting.id)
    matches.push({ bankId: bank.id, accountingId: accounting.id, amount: Math.abs(bank.amount) })
  }

  return matches
}
