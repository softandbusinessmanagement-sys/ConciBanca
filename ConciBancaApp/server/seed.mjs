export function createSeed() {
  return {
    companies: [
      {
        name: 'Universidad Nacional Autonoma de Chupaca',
        shortName: 'UNACHU',
        account: '00383-005248',
        bank: 'Banco de la Nacion',
        currency: 'PEN',
      },
    ],
    reconciliations: [
      {
        name: 'Conciliacion Enero 2026',
        company: 'UNACHU',
        periodStart: '2026-01-01',
        periodEnd: '2026-01-31',
        bankBalance: -5926.33,
        statementBalance: 0,
        status: 'CUADRADA',
      },
    ],
    bankMovements: [
      { id: 1, date: '05/01/2026', description: 'REVERSION AUTOMATICA ABONO', amount: 1325, type: 'Ingreso', reference: 'RA 1752', status: 'matched' },
      { id: 2, date: '05/01/2026', description: 'REVERSION AUTOMATICA ABONO', amount: 1404, type: 'Ingreso', reference: 'RA 1752', status: 'matched' },
      { id: 3, date: '05/01/2026', description: 'REVERSION AUTOMATICA ABONO', amount: 1500, type: 'Ingreso', reference: 'RA 1752', status: 'matched' },
      { id: 4, date: '05/01/2026', description: 'TRANSFERENCIA EXTERNA CARGO', amount: 1500, type: 'Egreso', reference: 'TE 1134', status: 'possible' },
      { id: 5, date: '05/01/2026', description: 'TRANSFERENCIA EXTERNA CARGO', amount: 5160, type: 'Egreso', reference: 'TE 1134', status: 'review' },
      { id: 6, date: '05/01/2026', description: 'TRANSFERENCIA INTERNA CARGO', amount: 1404, type: 'Egreso', reference: 'TI 1721', status: 'matched' },
      { id: 7, date: '09/01/2026', description: 'REVERSION AUTOMATICA ABONO', amount: 9158, type: 'Ingreso', reference: 'RA 1752', status: 'possible' },
    ],
    accountingMovements: [
      { id: 101, date: '05/01/2026', description: 'HURTADO LAZARO LILY ESTHER', amount: 1500, type: 'Egreso', reference: '25000034', status: 'matched' },
      { id: 102, date: '05/01/2026', description: 'SAEZ ARZAPALO SILVIA ALICIA', amount: 1500, type: 'Egreso', reference: '25000037', status: 'matched' },
      { id: 103, date: '05/01/2026', description: 'ORDAYA SEDANO LUIS ANGEL', amount: 1500, type: 'Egreso', reference: '25000038', status: 'possible' },
      { id: 104, date: '05/01/2026', description: 'ALMACENES DIGITALES Y COMERCIALES', amount: 1404, type: 'Egreso', reference: '25000045', status: 'matched' },
      { id: 105, date: '05/01/2026', description: 'INVERSIONES TECNOLOGICAS...', amount: 5160, type: 'Egreso', reference: '25000043', status: 'review' },
      { id: 106, date: '09/01/2026', description: 'W & M SAN NICOLAS S.A.C.', amount: 9158, type: 'Ingreso', reference: '26000003', status: 'possible' },
    ],
  }
}
