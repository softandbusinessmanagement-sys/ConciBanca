import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle, ArrowLeftRight, BarChart3, Building2, ChevronDown,
  Download, Eye, FileCheck2, FileText, LayoutDashboard, Landmark,
  Plus, Search, Settings, UploadCloud, WalletCards, X
} from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import * as XLSX from 'xlsx'
import jsPDF from 'jspdf'
import { fetchApi, fetchMovements, importMovements, matchMovements, type Company, type DashboardMetrics, type Movement, type Reconciliation } from './api'
import { parseWorkbookData, type ImportRow } from './importing'
import { findMatches } from './matching'
import './App.css'

const statusLabels = {
  matched: ['Coincidencia', 'green'],
  possible: ['Posible coincidencia', 'orange'],
  review: ['Requiere revision', 'red'],
  pending: ['Pendiente', 'gray'],
} as const

function money(value: number) {
  return `S/ ${value.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function App() {
  const [screen, setScreen] = useState('Panel')
  const [search, setSearch] = useState('')
  const [selectedBank, setSelectedBank] = useState<number[]>([])
  const [selectedAccounting, setSelectedAccounting] = useState<number[]>([])
  const [showUpload, setShowUpload] = useState(false)
  const [uploadType, setUploadType] = useState<'bank' | 'accounting'>('bank')
  const [toast, setToast] = useState('')
  const [bankData, setBankData] = useState<Movement[]>([])
  const [accountingData, setAccountingData] = useState<Movement[]>([])
  const [movementsLoading, setMovementsLoading] = useState(true)
  const [movementsError, setMovementsError] = useState<string | null>(null)
  const [uploadFiles, setUploadFiles] = useState<File[]>([])
  const [uploadRows, setUploadRows] = useState<ImportRow[]>([])
  const [uploadError, setUploadError] = useState<string | null>(null)

  const loadMovements = async () => {
    try {
      const data = await fetchMovements()
      setBankData(data.bank)
      setAccountingData(data.accounting)
      setMovementsError(null)
    } catch (reason) {
      setMovementsError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setMovementsLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    fetchMovements()
      .then(data => {
        if (!active) return
        setBankData(data.bank)
        setAccountingData(data.accounting)
        setMovementsError(null)
      })
      .catch(reason => {
        if (active) setMovementsError(reason instanceof Error ? reason.message : String(reason))
      })
      .finally(() => {
        if (active) setMovementsLoading(false)
      })

    return () => { active = false }
  }, [])

  const notify = (message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 2600)
  }

  const reconcile = async () => {
    const matches = findMatches(bankData, accountingData)
    if (!matches.length) {
      notify('No se encontraron nuevas coincidencias automáticas')
      return
    }

    try {
      const result = await matchMovements(
        matches.map(match => match.bankId),
        matches.map(match => match.accountingId),
      )
      setBankData(result.movements.bank)
      setAccountingData(result.movements.accounting)
      notify(`${result.updated} movimiento(s) relacionado(s) automáticamente`)
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : String(reason))
    }
  }

  const relateSelected = async () => {
    if (!selectedBank.length || !selectedAccounting.length) return

    try {
      const result = await matchMovements(selectedBank, selectedAccounting)
      setBankData(result.movements.bank)
      setAccountingData(result.movements.accounting)
      setSelectedBank([])
      setSelectedAccounting([])
      notify(`${result.updated} movimiento(s) relacionado(s) manualmente`)
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : String(reason))
    }
  }

  const visibleBank = useMemo(() =>
    bankData.filter(m => `${m.description} ${m.reference} ${m.amount}`.toLowerCase().includes(search.toLowerCase())),
  [bankData, search])

  const visibleAccounting = useMemo(() =>
    accountingData.filter(m => `${m.description} ${m.reference} ${m.amount}`.toLowerCase().includes(search.toLowerCase())),
  [accountingData, search])

  const nav = [
    ['Panel', LayoutDashboard], ['Empresas', Building2], ['Conciliaciones', ArrowLeftRight],
    ['Importacion', UploadCloud], ['Formatos', FileText], ['Inconsistencias', AlertTriangle],
    ['Reportes', Download], ['Flujo de caja', WalletCards], ['Configuracion', Settings],
  ] as const

  const exportExcel = () => {
    const ws = XLSX.utils.json_to_sheet([
      { Concepto: 'Saldo anterior segun registro', Importe: -48615.33 },
      { Concepto: 'Depositos efectuados en el mes', Importe: 228518.23 },
      { Concepto: 'Notas de pago banco', Importe: -140017.48 },
      { Concepto: 'Devengados ano 2025', Importe: -45811.75 },
      { Concepto: 'Saldo actual segun bancos', Importe: -5926.33 },
      { Concepto: 'Notas de pago en cartera', Importe: 5926.33 },
      { Concepto: 'Saldo segun extracto bancario', Importe: 0 },
    ])
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'ENERO')
    XLSX.writeFile(wb, 'Conciliacion_Banco_de_la_Nacion_Enero_2026.xlsx')
  }

  const exportPDF = () => {
    const pdf = new jsPDF()
    pdf.setFontSize(16)
    pdf.text('CONCILIACION BANCARIA', 105, 18, { align: 'center' })
    pdf.setFontSize(10)
    pdf.text('UNIVERSIDAD NACIONAL AUTONOMA DE CHUPACA - UNACHU', 105, 28, { align: 'center' })
    pdf.text('CTA. CTE. 00383-005248 | Banco de la Nacion | Enero 2026', 105, 35, { align: 'center' })
    const rows = [
      ['A.- SALDO ANTERIOR (Segun Registro)', 'S/ -48,615.33'],
      ['Depositos efectuados en el mes', 'S/ 228,518.23'],
      ['Notas de pago (Banco)', 'S/ -140,017.48'],
      ['Devengados ano 2025', 'S/ -45,811.75'],
      ['B.- SALDO ACTUAL (Segun Bancos)', 'S/ -5,926.33'],
      ['Notas de pago en cartera', 'S/ 5,926.33'],
      ['C.- SALDO SEGUN EXTRACTO BANCARIO', 'S/ 0.00'],
    ]
    let y = 55
    rows.forEach(row => {
      pdf.text(row[0], 15, y)
      pdf.text(row[1], 195, y, { align: 'right' })
      y += 10
    })
    pdf.save('Conciliacion_Enero_2026.pdf')
  }

  const openUpload = (type: 'bank' | 'accounting') => {
    setUploadType(type)
    setUploadFiles([])
    setUploadRows([])
    setUploadError(null)
    setShowUpload(true)
  }

  const handleUploadFiles = async (files: FileList | null) => {
    const selected = Array.from(files ?? [])
    setUploadFiles(selected)
    setUploadRows([])
    setUploadError(null)
    if (!selected.length) return

    const spreadsheets = selected.filter(
      file => /\.(xls|xlsx|csv)$/i.test(file.name) && file.size <= 25 * 1024 * 1024,
    )
    const skipped = selected.length - spreadsheets.length

    if (!spreadsheets.length) {
      setUploadError('Por ahora solo se procesan XLS, XLSX y CSV. Los PDF quedan como referencia.')
      return
    }

    try {
      const rows: ImportRow[] = []
      for (const file of spreadsheets) {
        rows.push(...parseWorkbookData(await file.arrayBuffer()))
      }

      setUploadRows(rows)
      if (!rows.length) {
        setUploadError('No se encontraron movimientos. Se esperan columnas de fecha, descripción e importe (o cargo/abono).')
      } else {
        notify(`${rows.length} movimiento(s) detectado(s)${skipped ? `; ${skipped} archivo(s) omitido(s)` : ''}`)
      }
    } catch (reason) {
      setUploadError(reason instanceof Error ? reason.message : String(reason))
    }
  }

  const handleImport = async () => {
    if (!uploadRows.length) return

    try {
      const result = await importMovements(uploadType, uploadRows)
      await loadMovements()
      setShowUpload(false)
      setUploadFiles([])
      setUploadRows([])
      notify(`${result.added} movimiento(s) importado(s)`)
    } catch (reason) {
      setUploadError(reason instanceof Error ? reason.message : String(reason))
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Landmark size={22} /></div>
          <div><strong>ConciBanca</strong><span>Sistema de conciliacion</span></div>
        </div>
        <nav>
          {nav.map(([label, Icon]) => (
            <button key={label} className={screen === label ? 'active' : ''} onClick={() => setScreen(label)}>
              <Icon size={18} /><span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-user">
          <div className="avatar">CL</div>
          <div><strong>Contador local</strong><span>Modo local · sin credenciales</span></div>
        </div>
      </aside>

      <main>
        <header className="topbar">
          <div>
            <span className="breadcrumb">UNACHU / Enero 2026</span>
            <h2>{screen}</h2>
          </div>
          <div className="top-actions">
            <button className="icon-button" title="Buscar"><Search size={18} /></button>
            <button className="primary" onClick={() => openUpload('bank')}><Plus size={17} /> Nueva conciliacion</button>
          </div>
        </header>

        {screen === 'Panel' && <Dashboard setScreen={setScreen} exportExcel={exportExcel} />}
        {screen === 'Empresas' && <Companies />}
        {screen === 'Conciliaciones' && (
          <section className="workspace">
            <div className="workspace-head">
              <div><h3>Conciliacion Enero 2026</h3><p>UNACHU · Banco de la Nacion · Cta. 00383-005248</p></div>
              <div className="status-pill square">CUADRADA</div>
            </div>
            <div className="search-row">
              <div className="search"><Search size={16} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar fecha, importe, referencia o nombre" /></div>
              <button className="secondary" onClick={() => { void reconcile() }}><ArrowLeftRight size={16} /> Reconciliar</button>
            </div>
            {movementsLoading && <p className="workspace-note">Cargando movimientos...</p>}
            {movementsError && <p role="alert" className="workspace-note">{movementsError}</p>}
            <div className="movement-grid">
              <MovementPanel title="MOVIMIENTOS BANCARIOS" movements={visibleBank} selected={selectedBank} setSelected={setSelectedBank} />
              <MovementPanel title="MOVIMIENTOS CONTABLES" movements={visibleAccounting} selected={selectedAccounting} setSelected={setSelectedAccounting} />
            </div>
            <div className="relation-bar">
              <span>{selectedBank.length + selectedAccounting.length} movimientos seleccionados</span>
              <button className="secondary" onClick={() => { setSelectedBank([]); setSelectedAccounting([]) }}>Limpiar</button>
              <button className="primary" disabled={!selectedBank.length || !selectedAccounting.length} onClick={() => { void relateSelected() }}>Relacionar seleccionados</button>
            </div>
          </section>
        )}
        {screen === 'Importacion' && <ImportScreen openUpload={openUpload} />}
        {screen === 'Formatos' && <Formats />}
        {screen === 'Inconsistencias' && <Inconsistencies />}
        {screen === 'Reportes' && <Reports exportExcel={exportExcel} exportPDF={exportPDF} />}
        {screen === 'Flujo de caja' && <CashFlow />}
        {screen === 'Configuracion' && <Configuration />}
      </main>

      {showUpload && (
        <div className="modal-backdrop" onMouseDown={() => setShowUpload(false)}>
          <div className="modal" onMouseDown={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowUpload(false)}><X size={18} /></button>
            <div className="modal-icon"><UploadCloud size={28} /></div>
            <h3>Cargar documentacion {uploadType === 'bank' ? 'bancaria' : 'contable'}</h3>
            <p>XLS, XLSX o CSV · hasta 25 MB por archivo</p>
            <label className="dropzone">
              <UploadCloud size={30} />
              <strong>Arrastra archivos aqui</strong>
              <span>o haz clic para explorar</span>
              <input type="file" multiple accept=".pdf,.xls,.xlsx,.csv" onChange={event => { void handleUploadFiles(event.target.files) }} />
            </label>
            {uploadError && <p role="alert" className="upload-error">{uploadError}</p>}
            {uploadFiles.length > 0 && uploadRows.length === 0 && (
              <div className="existing-files">
                {uploadFiles.map(file => <span key={file.name}><FileText size={14} /> {file.name}</span>)}
              </div>
            )}
            {uploadRows.length > 0 && (
              <div className="existing-files">
                {uploadRows.slice(0, 4).map((row, index) => (
                  <span key={`${row.reference}-${index}`}><FileText size={14} /> {row.date} · {row.description} · {money(row.amount)}</span>
                ))}
                {uploadRows.length > 4 && <span>... y {uploadRows.length - 4} movimiento(s) más</span>}
              </div>
            )}
            {uploadRows.length > 0 && (
              <button className="primary import-button" onClick={() => { void handleImport() }}>
                Importar {uploadRows.length} movimiento(s)
              </button>
            )}
          </div>
        </div>
      )}
      {toast && <div className="toast"><FileCheck2 size={17} /> {toast}</div>}
    </div>
  )
}

function Dashboard({ setScreen, exportExcel }: { setScreen: (value: string) => void; exportExcel: () => void }) {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null)
  const [reconciliations, setReconciliations] = useState<Reconciliation[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    Promise.all([
      fetchApi<DashboardMetrics>('/api/dashboard'),
      fetchApi<Reconciliation[]>('/api/reconciliations'),
    ])
      .then(([dashboardData, reconciliationData]) => {
        if (!active) return
        setMetrics(dashboardData)
        setReconciliations(reconciliationData)
      })
      .catch(reason => {
        if (active) setError(reason instanceof Error ? reason.message : String(reason))
      })

    return () => { active = false }
  }, [])

  const chartData = metrics
    ? [
        { name: 'Bancarios', valor: metrics.bankMovements },
        { name: 'Contables', valor: metrics.accountingMovements },
        { name: 'Conciliados', valor: metrics.matched },
      ]
    : []
  return (
    <div className="page">
      <div className="summary-grid">
        <SummaryCard label="Movimientos bancarios" value={metrics ? String(metrics.bankMovements) : '-'} icon={<Landmark />} tone="blue" />
        <SummaryCard label="Movimientos contables" value={metrics ? String(metrics.accountingMovements) : '-'} icon={<FileText />} tone="purple" />
        <SummaryCard label="Conciliados" value={metrics ? String(metrics.matched) : '-'} icon={<FileCheck2 />} tone="green" />
        <SummaryCard label="Diferencias" value={metrics ? money(Math.abs(metrics.difference)) : '-'} icon={<AlertTriangle />} tone="orange" />
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="dashboard-grid">
        <div className="card wide">
        <div className="card-head"><div><h3>Avance de conciliacion</h3><p>Enero 2026 · Cta. 00383-005248</p></div><span className="status-pill square">CUADRADA</span></div>
          <div className="progress-wrap"><div className="progress-label"><span>Porcentaje conciliado</span><strong>{metrics ? `${metrics.percentage}%` : '-'}</strong></div><div className="progress"><span style={{ width: `${metrics?.percentage ?? 0}%` }} /></div></div>
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={chartData} margin={{ top: 20, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip formatter={(v) => `${Number(v)} movimientos`} />
              <Bar dataKey="valor" name="Movimientos" fill="#2864c7" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="card">
          <div className="card-head"><div><h3>Ultimas conciliaciones</h3><p>Historial de periodos</p></div></div>
          {(reconciliations ?? []).map(reconciliation => (
            <button className="period-row" key={reconciliation.name} onClick={() => setScreen('Conciliaciones')}>
              <div className="period-icon"><FileText size={17} /></div><div><strong>{reconciliation.name}</strong><span>{reconciliation.status}</span></div><ChevronDown size={16} />
            </button>
          ))}
          {!reconciliations && !error && <p aria-live="polite">Cargando conciliaciones...</p>}
          {reconciliations && reconciliations.length === 0 && <p>No hay conciliaciones registradas.</p>}
        </div>
      </div>
      <div className="card action-card">
        <div><h3>Conciliacion disponible</h3><p>UNACHU · Recursos ordinarios · Enero 2026</p></div>
        <div className="action-buttons"><button className="secondary" onClick={exportExcel}><Download size={16} /> Excel</button><button className="primary" onClick={() => setScreen('Conciliaciones')}>Abrir conciliacion</button></div>
      </div>
    </div>
  )
}

function SummaryCard({ label, value, icon, tone }: { label: string; value: string; icon: React.ReactNode; tone: string }) {
  return <div className="summary-card"><div className={`summary-icon ${tone}`}>{icon}</div><div><span>{label}</span><strong>{value}</strong></div></div>
}

function MovementPanel({ title, movements, selected, setSelected }: {
  title: string; movements: Movement[]; selected: number[]; setSelected: (ids: number[]) => void
}) {
  const toggle = (id: number) => setSelected(selected.includes(id) ? selected.filter(v => v !== id) : [...selected, id])
  return (
    <div className="movement-panel">
      <div className="panel-head"><h4>{title}</h4><span>{movements.length} registros</span></div>
      <div className="movement-table">
        {movements.map(m => {
          const [label, tone] = statusLabels[m.status]
          return (
            <button key={m.id} className={`movement-row ${selected.includes(m.id) ? 'selected' : ''}`} onClick={() => toggle(m.id)}>
              <div className={`move-status ${tone}`} />
              <div className="move-main"><strong>{m.description}</strong><span>{m.date} · {m.reference}</span></div>
              <div className="move-value"><strong className={m.type === 'Ingreso' ? 'positive' : 'negative'}>{m.type === 'Ingreso' ? '+' : '-'}{money(Math.abs(m.amount))}</strong><span>{label}</span></div>
            </button>
          )
        })}
      </div>
      <div className="panel-foot"><Eye size={15} /> Ver documento original</div>
    </div>
  )
}

function Companies() {
  const [companies, setCompanies] = useState<Company[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    fetchApi<Company[]>('/api/companies')
      .then(data => {
        if (active) setCompanies(data)
      })
      .catch(reason => {
        if (active) setError(reason instanceof Error ? reason.message : String(reason))
      })

    return () => { active = false }
  }, [])

  return <div className="page"><div className="card-head page-head"><div><h3>Empresas registradas</h3><p>Organiza cada empresa y sus conciliaciones</p></div><button className="primary"><Plus size={16} /> Nueva empresa</button></div>
    {error && <p role="alert">{error}</p>}
    <div className="company-grid">
      {(companies ?? []).map(company => <div className="company-card" key={company.shortName}><div className="company-icon"><Building2 /></div><h3>{company.shortName}</h3><p>{company.name}</p><div className="company-meta"><span>{company.account}</span><span>{company.bank} · {company.currency}</span></div><button className="secondary">Ver conciliaciones</button></div>)}
      {!companies && !error && <p aria-live="polite">Cargando empresas...</p>}
    </div>
  </div>
}

function ImportScreen({ openUpload }: { openUpload: (type: 'bank' | 'accounting') => void }) {
  return <div className="page"><div className="import-grid">
    <UploadCard title="Documentacion bancaria" description="Estados bancarios, extractos y movimientos" tone="blue" files={['ESTADO BANCARIO ... ENERO.pdf']} open={() => openUpload('bank')} />
    <UploadCard title="Documentacion contable" description="SIAF, registros contables y notas de pago" tone="purple" files={['MOVIMIENTO DE CUENTAS SIAF.pdf', 'Reporte notas de pago.xls']} open={() => openUpload('accounting')} />
  </div><div className="card"><div className="card-head"><div><h3>Archivos del caso de prueba</h3><p>Enero 2026 · Banco de la Nacion</p></div></div>
  <div className="file-table"><div><strong>Archivo</strong><strong>Tipo</strong><strong>Estado</strong></div>
    {['ESTADO BANCARIO CTA. CTE. 00383-005248.pdf','MOVIMIENTO DE CUENTAS REGISTRO ENERO.pdf','Reporte Notas de Pago en Cartera Enero.xls','CONCILIACION CTA.CTE. ENERO.xlsx'].map((file, i) => <div key={file}><span><FileText size={16} /> {file}</span><span>{i === 3 ? 'XLSX' : i === 2 ? 'XLS' : 'PDF'}</span><span className="file-ok">Cargado</span></div>)}
  </div></div></div>
}

function UploadCard({ title, description, tone, files, open }: { title: string; description: string; tone: string; files: string[]; open: () => void }) {
  return <div className="upload-card"><div className={`upload-icon ${tone}`}><UploadCloud /></div><h3>{title}</h3><p>{description}</p><div className="existing-files">{files.map(f => <span key={f}><FileText size={14} /> {f}</span>)}</div><button className="primary" onClick={open}><Plus size={16} /> Cargar archivos</button></div>
}

function Formats() {
  return <div className="page"><div className="card-head page-head"><div><h3>Biblioteca de formatos</h3><p>Plantillas reutilizables para bancos y documentos contables</p></div><button className="primary"><Plus size={16} /> Nuevo formato</button></div>
    <div className="format-grid">
      {['Estado Bancario - Banco de la Nacion','Movimiento SIAF','Notas de pago en cartera','Formato conciliacion bancaria'].map((name, i) => <div className="format-card" key={name}><div className="format-icon"><FileText /></div><div><h3>{name}</h3><p>{i < 2 ? 'Documentacion bancaria' : i === 2 ? 'Documentacion contable' : 'Reporte final'}</p><span>{i === 3 ? 'XLSX' : i === 2 ? 'XLS' : i === 0 ? 'PDF' : 'PDF / XLSX'}</span></div><button className="secondary">Editar</button></div>)}
    </div>
  </div>
}

function Inconsistencies() {
  const items = [
    ['INC03','Diferencia de importe','INVERSIONES TECNOLOGICAS...', 'S/ 5,160.00','error confirmado'],
    ['INC04','Diferencia de fecha','REVISION DEL 09-12 ENE','S/ 9,158.00','pendiente de revision'],
    ['INC10','Comision bancaria no registrada','MANTENIMIENTO DE CUENTA','S/ 15.00','justificada'],
  ] as const
  return <div className="page"><div className="card-head page-head"><div><h3>Inconsistencias</h3><p>Posibles causas y evidencia para revision</p></div><button className="secondary"><Download size={16} /> Exportar</button></div>
    <div className="card"><div className="inconsistency-head"><strong>Codigo</strong><strong>Tipo</strong><strong>Movimiento</strong><strong>Importe</strong><strong>Estado</strong><strong></strong></div>
      {items.map(row => <div className="inconsistency-row" key={row[0]}><span className="code">{row[0]}</span><strong>{row[1]}</strong><span>{row[2]}</span><strong>{row[3]}</strong><span className="review-state">{row[4]}</span><button className="secondary">Revisar</button></div>)}
    </div>
  </div>
}

function Reports({ exportExcel, exportPDF }: { exportExcel: () => void; exportPDF: () => void }) {
  return <div className="page"><div className="card-head page-head"><div><h3>Generacion de reportes</h3><p>Informacion editable antes de exportar</p></div></div>
    <div className="report-grid">
      <div className="report-card"><div className="report-icon green"><BarChart3 /></div><h3>Conciliacion bancaria - Excel</h3><p>Formato del caso de prueba con conceptos editables.</p><button className="primary" onClick={exportExcel}><Download size={16} /> Descargar XLSX</button></div>
      <div className="report-card"><div className="report-icon red"><FileText /></div><h3>Conciliacion bancaria - PDF</h3><p>Documento final con cabecera y resultados.</p><button className="primary" onClick={exportPDF}><Download size={16} /> Descargar PDF</button></div>
      <div className="report-card"><div className="report-icon blue"><AlertTriangle /></div><h3>Resumen de inconsistencias</h3><p>Clasificacion, observacion y estado de revision.</p><button className="secondary"><Download size={16} /> Exportar lista</button></div>
    </div>
  </div>
}

function CashFlow() {
  const data = [
    { name: 'Ene 1', ingreso: 1325, egreso: 0 }, { name: 'Ene 5', ingreso: 1404, egreso: 5160 },
    { name: 'Ene 9', ingreso: 9158, egreso: 1500 }, { name: 'Ene 12', ingreso: 3944, egreso: 12000 },
  ]
  return <div className="page"><div className="summary-grid"><SummaryCard label="Saldo inicial" value="S/ -48,615.33" icon={<WalletCards />} tone="blue" /><SummaryCard label="Ingresos" value="S/ 228,518.23" icon={<ArrowLeftRight />} tone="green" /><SummaryCard label="Egresos" value="S/ 185,829.23" icon={<ArrowLeftRight />} tone="orange" /><SummaryCard label="Saldo final" value="S/ -5,926.33" icon={<Landmark />} tone="purple" /></div>
    <div className="card"><div className="card-head"><div><h3>Flujo de caja efectivo</h3><p>Comparacion bancaria y contable</p></div><span className="status-pill square">Diferencia S/ 5,926.33</span></div><ResponsiveContainer width="100%" height={300}><BarChart data={data}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" /><YAxis /><Tooltip formatter={(v) => money(Number(v))} /><Bar dataKey="ingreso" name="Ingresos" fill="#20a779" radius={[4,4,0,0]} /><Bar dataKey="egreso" name="Egresos" fill="#e5a12f" radius={[4,4,0,0]} /></BarChart></ResponsiveContainer></div>
  </div>
}

function Configuration() {
  return <div className="page"><div className="card settings-card"><h3>Parametros de conciliacion</h3><div className="setting-row"><div><strong>Tolerancia de fechas</strong><p>Buscar coincidencias dentro de la ventana configurada</p></div><select defaultValue="3"><option value="1">1 dia</option><option value="3">3 dias</option><option value="7">7 dias</option></select></div><div className="setting-row"><div><strong>Moneda base</strong><p>Moneda utilizada para reportes</p></div><select defaultValue="PEN"><option value="PEN">PEN - Sol peruano</option><option value="USD">USD - Dolar americano</option></select></div><div className="setting-row"><div><strong>Coincidencias parciales</strong><p>Permitir agrupar uno a varios movimientos</p></div><label className="switch"><input type="checkbox" defaultChecked /><span /></label></div><div className="setting-row"><div><strong>Operaciones inversas</strong><p>Comparar cargo y abono como posible relacion</p></div><label className="switch"><input type="checkbox" defaultChecked /><span /></label></div></div></div>
}

export default App
