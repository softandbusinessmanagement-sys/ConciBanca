import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  AlertTriangle, ArrowLeftRight, BarChart3, Building2, ChevronDown,
  Download, Eye, FileCheck2, FileText, LayoutDashboard, Landmark, LogOut,
  Plus, Search, Settings, UploadCloud, WalletCards, X
} from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import * as XLSX from 'xlsx'
import jsPDF from 'jspdf'
import type { Session } from '@supabase/supabase-js'
import { fetchApi, type Company, type DashboardMetrics, type Reconciliation } from './api'
import { supabase } from './supabase'
import './App.css'

type Movement = {
  id: number
  date: string
  description: string
  amount: number
  type: 'Ingreso' | 'Egreso'
  reference: string
  status: 'matched' | 'possible' | 'review' | 'pending'
  source: 'bank' | 'accounting'
}

const bankMovements: Movement[] = [
  { id: 1, date: '05/01/2026', description: 'REVERSION AUTOMATICA ABONO', amount: 1325, type: 'Ingreso', reference: 'RA 1752', status: 'matched', source: 'bank' },
  { id: 2, date: '05/01/2026', description: 'REVERSION AUTOMATICA ABONO', amount: 1404, type: 'Ingreso', reference: 'RA 1752', status: 'matched', source: 'bank' },
  { id: 3, date: '05/01/2026', description: 'REVERSION AUTOMATICA ABONO', amount: 1500, type: 'Ingreso', reference: 'RA 1752', status: 'matched', source: 'bank' },
  { id: 4, date: '05/01/2026', description: 'TRANSFERENCIA EXTERNA CARGO', amount: 1500, type: 'Egreso', reference: 'TE 1134', status: 'possible', source: 'bank' },
  { id: 5, date: '05/01/2026', description: 'TRANSFERENCIA EXTERNA CARGO', amount: 5160, type: 'Egreso', reference: 'TE 1134', status: 'review', source: 'bank' },
  { id: 6, date: '05/01/2026', description: 'TRANSFERENCIA INTERNA CARGO', amount: 1404, type: 'Egreso', reference: 'TI 1721', status: 'matched', source: 'bank' },
  { id: 7, date: '09/01/2026', description: 'REVERSION AUTOMATICA ABONO', amount: 9158, type: 'Ingreso', reference: 'RA 1752', status: 'possible', source: 'bank' },
]

const accountingMovements: Movement[] = [
  { id: 101, date: '05/01/2026', description: 'HURTADO LAZARO LILY ESTHER', amount: 1500, type: 'Egreso', reference: '25000034', status: 'matched', source: 'accounting' },
  { id: 102, date: '05/01/2026', description: 'SAEZ ARZAPALO SILVIA ALICIA', amount: 1500, type: 'Egreso', reference: '25000037', status: 'matched', source: 'accounting' },
  { id: 103, date: '05/01/2026', description: 'ORDAYA SEDANO LUIS ANGEL', amount: 1500, type: 'Egreso', reference: '25000038', status: 'possible', source: 'accounting' },
  { id: 104, date: '05/01/2026', description: 'ALMACENES DIGITALES Y COMERCIALES', amount: 1404, type: 'Egreso', reference: '25000045', status: 'matched', source: 'accounting' },
  { id: 105, date: '05/01/2026', description: 'INVERSIONES TECNOLOGICAS...', amount: 5160, type: 'Egreso', reference: '25000043', status: 'review', source: 'accounting' },
  { id: 106, date: '09/01/2026', description: 'W & M SAN NICOLAS S.A.C.', amount: 9158, type: 'Ingreso', reference: '26000003', status: 'possible', source: 'accounting' },
]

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
  const [session, setSession] = useState<Session | null>(null)
  const [authReady, setAuthReady] = useState(!supabase)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState<string | null>(
    supabase ? null : 'Supabase authentication is not configured.',
  )
  const [screen, setScreen] = useState('Panel')
  const [search, setSearch] = useState('')
  const [selectedBank, setSelectedBank] = useState<number[]>([])
  const [selectedAccounting, setSelectedAccounting] = useState<number[]>([])
  const [showUpload, setShowUpload] = useState(false)
  const [uploadType, setUploadType] = useState<'bank' | 'accounting'>('bank')
  const [toast, setToast] = useState('')

  useEffect(() => {
    if (!supabase) return

    let active = true
    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return
      if (error) setAuthError(error.message)
      setSession(data.session)
      setAuthReady(true)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setAuthReady(true)
      if (nextSession) setAuthError(null)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!supabase) {
      setAuthError('Supabase authentication is not configured.')
      return
    }

    setAuthError(null)
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
      setSession(data.session)
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : String(error))
    }
  }

  const handleLogout = async () => {
    if (!supabase) return
    const { error } = await supabase.auth.signOut()
    if (error) setAuthError(error.message)
  }

  const notify = (message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 2600)
  }

  const visibleBank = useMemo(() =>
    bankMovements.filter(m => `${m.description} ${m.reference} ${m.amount}`.toLowerCase().includes(search.toLowerCase())),
  [search])

  const visibleAccounting = useMemo(() =>
    accountingMovements.filter(m => `${m.description} ${m.reference} ${m.amount}`.toLowerCase().includes(search.toLowerCase())),
  [search])

  if (!session) {
    return (
      <div className="login-page">
        <div className="login-brand">
          <div className="brand-mark"><Landmark size={28} /></div>
          <div><strong>ConciBanca</strong><span>Conciliacion inteligente</span></div>
        </div>
        <form className="login-card" onSubmit={handleLogin}>
          <div className="login-icon"><Landmark size={34} /></div>
          <h1>Bienvenido</h1>
          <p>{authReady ? 'Accede a tu entorno privado de conciliaciones' : 'Verificando sesión...'}</p>
          <label>Correo electronico</label>
          <input type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} />
          <label>Contraseña</label>
          <input type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} />
          {authError && <p role="alert">{authError}</p>}
          <button type="submit" disabled={!authReady || !supabase}>Iniciar sesión</button>
          <small>Acceso privado. La cuenta debe estar creada en Supabase Auth.</small>
        </form>
      </div>
    )
  }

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
    setShowUpload(true)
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
          <div className="avatar">CO</div>
          <div><strong>Contador demo</strong><span>Acceso completo</span></div>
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
            <button className="icon-button" title="Cerrar sesión" onClick={handleLogout}><LogOut size={18} /></button>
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
              <button className="secondary" onClick={() => notify('Conciliacion ejecutada nuevamente')}><ArrowLeftRight size={16} /> Reconciliar</button>
            </div>
            <div className="movement-grid">
              <MovementPanel title="MOVIMIENTOS BANCARIOS" movements={visibleBank} selected={selectedBank} setSelected={setSelectedBank} />
              <MovementPanel title="MOVIMIENTOS CONTABLES" movements={visibleAccounting} selected={selectedAccounting} setSelected={setSelectedAccounting} />
            </div>
            <div className="relation-bar">
              <span>{selectedBank.length + selectedAccounting.length} movimientos seleccionados</span>
              <button className="secondary" onClick={() => { setSelectedBank([]); setSelectedAccounting([]) }}>Limpiar</button>
              <button className="primary" disabled={!selectedBank.length || !selectedAccounting.length} onClick={() => notify('Movimientos relacionados manualmente')}>Relacionar seleccionados</button>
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
            <p>PDF, XLS, XLSX o CSV · hasta 25 MB por archivo</p>
            <label className="dropzone">
              <UploadCloud size={30} />
              <strong>Arrastra archivos aqui</strong>
              <span>o haz clic para explorar</span>
              <input type="file" multiple accept=".pdf,.xls,.xlsx,.csv" onChange={() => notify('Archivo cargado y listo para previsualizar')} />
            </label>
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

  const chartData = [
    { name: 'Bancario', valor: 228518 },
    { name: 'Contable', valor: 221000 },
    { name: 'Conciliado', valor: 185829 },
  ]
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
              <YAxis tickFormatter={v => `${v / 1000}k`} />
              <Tooltip formatter={(v) => money(Number(v))} />
              <Bar dataKey="valor" fill="#2864c7" radius={[5, 5, 0, 0]} />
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
              <div className="move-value"><strong className={m.type === 'Ingreso' ? 'positive' : 'negative'}>{m.amount > 0 ? '+' : ''}{money(m.amount)}</strong><span>{label}</span></div>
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
