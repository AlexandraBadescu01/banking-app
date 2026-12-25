import { useState, useEffect } from 'react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'

// ── API types ───────────────────────────────────────────────────

interface Account {
  id: number
  type: 'CURRENT' | 'SAVINGS'
  iban: string
  balance: number
  currency: string
  createdAt: string
}

interface Transaction {
  id: number
  fromAccount: Pick<Account, 'id' | 'type' | 'iban'> | null
  toAccount: Pick<Account, 'id' | 'type' | 'iban'> | null
  amount: number
  type: 'TRANSFER' | 'DEPOSIT' | 'WITHDRAWAL'
  description: string | null
  status: string
  createdAt: string
}

// ── Static mock data (charts, categories, goals) ───────────────

interface DashboardPageProps {
  user?: { firstName: string; email: string }
  onLogout?: () => void
  onNavigate?: (page: string) => void
}

const NAV_ITEMS = [
  { id: 'dashboard',     label: 'Dashboard',  icon: HomeIcon },
  { id: 'accounts',     label: 'Conturi',     icon: WalletIcon },
  { id: 'deposits',     label: 'Depozite',    icon: DepositIcon },
  { id: 'transactions', label: 'Tranzacții',  icon: ArrowsIcon },
  { id: 'cards',        label: 'Carduri',     icon: CardIcon },
  { id: 'settings',     label: 'Setări',      icon: SettingsIcon },
]

const ACTIVITY_DATA = [
  { month: 'Ian', venituri: 4800, cheltuieli: 3200 },
  { month: 'Feb', venituri: 5200, cheltuieli: 2900 },
  { month: 'Mar', venituri: 4900, cheltuieli: 3600 },
  { month: 'Apr', venituri: 5800, cheltuieli: 3100 },
  { month: 'Mai', venituri: 5200, cheltuieli: 2643 },
]

const CATEGORIES = [
  { label: 'Alimente', amount: 423.5, percent: 32 },
  { label: 'Transport', amount: 186.2, percent: 14 },
  { label: 'Abonamente', amount: 124.98, percent: 10 },
  { label: 'Shopping', amount: 349.0, percent: 26 },
  { label: 'Altele', amount: 235.4, percent: 18 },
]

const GOALS = [
  { label: 'Vacanță în Grecia', icon: '🏖️', saved: 1800, target: 3000 },
  { label: 'Laptop nou', icon: '💻', saved: 2200, target: 4500 },
  { label: 'Fond de urgență', icon: '🛡️', saved: 5000, target: 10000 },
]

const API = 'http://localhost:8080'

const fmt = (n: number) =>
  Math.abs(n).toLocaleString('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('ro-RO', { day: 'numeric', month: 'short' })

// ── Transaction logo with fallback ─────────────────────────────

function TransactionLogo({ name }: { name: string }) {
  return (
    <span className="text-sm font-bold text-slate-400 uppercase">
      {name[0]}
    </span>
  )
}

// ── Transfer rapid modal ────────────────────────────────────────

interface TransferForm {
  iban: string
  beneficiary: string
  amount: string
  description: string
}

interface TransferModalProps {
  step: 1 | 2 | 3
  type: 'iban' | 'savings' | null
  form: TransferForm
  error: string | null
  loading: boolean
  onTypeSelect: (t: 'iban' | 'savings') => void
  onFormChange: (field: keyof TransferForm, value: string) => void
  onNext: () => void
  onBack: () => void
  onClose: () => void
  onConfirm: () => void
}

function StepIndicator({ step }: { step: 1 | 2 | 3 }) {
  return (
    <div className="flex items-center justify-center gap-0 mb-6">
      {[1, 2, 3].map((s, i) => (
        <div key={s} className="flex items-center">
          <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors
            ${step >= s ? 'bg-blue-500 text-white' : 'bg-[#1e3a5f] text-slate-500'}`}>
            {s}
          </div>
          {i < 2 && (
            <div className={`w-10 h-[2px] transition-colors ${step > s ? 'bg-blue-500' : 'bg-[#1e3a5f]'}`} />
          )}
        </div>
      ))}
    </div>
  )
}

function TransferModal({
  step, type, form, error, loading,
  onTypeSelect, onFormChange,
  onNext, onBack, onClose, onConfirm,
}: TransferModalProps) {
  const inputClass = `w-full bg-[#060d1f] border border-[#1e3a5f] rounded-xl px-4 py-3
    text-slate-100 placeholder-slate-600 text-sm
    focus:outline-none focus:border-blue-500 transition-colors`

  const labelClass = "block text-xs font-medium text-slate-400 mb-1.5"

  const canNext1 = type !== null
  const canNext2 = step === 2 && Number(form.amount) > 0

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="bg-[#0d1530] border border-[#1e3a5f] rounded-2xl w-full max-w-md p-6 shadow-2xl">

        {/* Header */}
        <div className="flex justify-between items-center mb-2">
          <h2 className="text-base font-bold text-slate-100">Transfer rapid</h2>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-lg bg-[#1e3a5f] text-slate-400 hover:text-slate-200 hover:bg-[#2d5282] transition-colors flex items-center justify-center text-sm"
          >
            ✕
          </button>
        </div>

        <StepIndicator step={step} />

        {/* ── Pas 1: Selectare tip ── */}
        {step === 1 && (
          <div className="space-y-3">
            <p className="text-sm text-slate-400 mb-4">Selectează tipul transferului:</p>

            {[
              { id: 'iban' as const, icon: '🏦', title: 'Către IBAN extern', desc: 'Transfer bancar standard' },
              { id: 'savings' as const, icon: '💰', title: 'Contul meu de economii', desc: 'Transfer intern instant' },
            ].map(opt => (
              <button
                key={opt.id}
                onClick={() => onTypeSelect(opt.id)}
                className={`w-full flex items-center gap-4 p-4 rounded-xl border text-left transition-all
                  ${type === opt.id
                    ? 'border-blue-500 bg-blue-500/10'
                    : 'border-[#1e3a5f] bg-[#0a1628] hover:border-blue-500/40'
                  }`}
              >
                <span className="text-2xl">{opt.icon}</span>
                <div>
                  <p className="text-sm font-semibold text-slate-100">{opt.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{opt.desc}</p>
                </div>
                {type === opt.id && (
                  <span className="ml-auto w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs shrink-0">✓</span>
                )}
              </button>
            ))}

            <button
              onClick={onNext}
              disabled={!canNext1}
              className="w-full mt-4 py-3 rounded-xl bg-blue-500 hover:bg-blue-400 disabled:bg-blue-500/30 disabled:cursor-not-allowed text-white font-semibold text-sm transition-colors"
            >
              Continuă →
            </button>
          </div>
        )}

        {/* ── Pas 2: Formular ── */}
        {step === 2 && (
          <div className="space-y-4">
            {type === 'iban' && (
              <>
                <div>
                  <label className={labelClass}>IBAN destinatar</label>
                  <input
                    className={inputClass}
                    placeholder="RO49 AAAA 1B31 0075 9384 0000"
                    value={form.iban}
                    onChange={e => onFormChange('iban', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClass}>Nume beneficiar</label>
                  <input
                    className={inputClass}
                    placeholder="ex: Ion Popescu"
                    value={form.beneficiary}
                    onChange={e => onFormChange('beneficiary', e.target.value)}
                  />
                </div>
              </>
            )}

            {type === 'savings' && (
              <div className="flex items-center gap-3 p-3 bg-blue-500/10 border border-blue-500/30 rounded-xl mb-2">
                <span className="text-xl">💰</span>
                <p className="text-xs text-blue-300">Transfer către contul tău de economii — disponibil imediat</p>
              </div>
            )}

            <div>
              <label className={labelClass}>Sumă (RON)</label>
              <input
                className={inputClass}
                type="number"
                placeholder="0.00"
                min="0"
                value={form.amount}
                onChange={e => onFormChange('amount', e.target.value)}
              />
            </div>
            <div>
              <label className={labelClass}>Descriere <span className="text-slate-600">(opțional)</span></label>
              <input
                className={inputClass}
                placeholder="ex: Chirie mai 2026"
                value={form.description}
                onChange={e => onFormChange('description', e.target.value)}
              />
            </div>

            <div className="flex gap-3 mt-2">
              <button
                onClick={onBack}
                className="flex-1 py-3 rounded-xl border border-[#1e3a5f] text-slate-400 hover:text-slate-200 hover:border-[#2d5282] text-sm font-medium transition-colors"
              >
                ← Înapoi
              </button>
              <button
                onClick={onNext}
                disabled={!canNext2}
                className="flex-1 py-3 rounded-xl bg-blue-500 hover:bg-blue-400 disabled:bg-blue-500/30 disabled:cursor-not-allowed text-white font-semibold text-sm transition-colors"
              >
                Continuă →
              </button>
            </div>
          </div>
        )}

        {/* ── Pas 3: Confirmare ── */}
        {step === 3 && (
          <div className="space-y-4">
            <p className="text-sm text-slate-400 mb-2">Verifică detaliile transferului:</p>

            <div className="bg-[#0a1628] border border-[#1e3a5f] rounded-xl p-4 space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Tip transfer</span>
                <span className="text-slate-100 font-medium">
                  {type === 'iban' ? 'Towards IBAN extern' : 'Cont economii propriu'}
                </span>
              </div>

              {type === 'iban' && form.iban && (
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">IBAN</span>
                  <span className="text-slate-100 font-medium font-mono text-xs">{form.iban}</span>
                </div>
              )}

              {type === 'iban' && form.beneficiary && (
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Beneficiar</span>
                  <span className="text-slate-100 font-medium">{form.beneficiary}</span>
                </div>
              )}

              <div className="flex justify-between text-sm border-t border-[#1e3a5f] pt-3 mt-1">
                <span className="text-slate-500">Sumă</span>
                <span className="text-blue-400 font-bold text-base">
                  {Number(form.amount).toLocaleString('ro-RO', { minimumFractionDigits: 2 })} RON
                </span>
              </div>

              {form.description && (
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Descriere</span>
                  <span className="text-slate-100 font-medium">{form.description}</span>
                </div>
              )}
            </div>

            {error && (
              <div className="px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
                {error}
              </div>
            )}

            <div className="flex gap-3 mt-2">
              <button
                onClick={onBack}
                disabled={loading}
                className="flex-1 py-3 rounded-xl border border-[#1e3a5f] text-slate-400 hover:text-slate-200 hover:border-[#2d5282] text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Anulează
              </button>
              <button
                onClick={onConfirm}
                disabled={loading}
                className="flex-1 py-3 rounded-xl bg-blue-500 hover:bg-blue-400 disabled:bg-blue-500/50 disabled:cursor-not-allowed text-white font-semibold text-sm transition-colors"
              >
                {loading ? 'Se procesează...' : 'Confirmă transferul'}
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}

// ── Chart tooltip ───────────────────────────────────────────────

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-[#0f1d3a] border border-[#1e3a5f] rounded-xl px-4 py-3 text-sm shadow-xl">
      <p className="text-slate-400 mb-1">{label}</p>
      {payload.map((entry: any) => (
        <p key={entry.name} style={{ color: entry.color }}>
          {entry.name === 'venituri' ? 'Venituri' : 'Cheltuieli'}: {Number(entry.value).toLocaleString('ro-RO')} RON
        </p>
      ))}
    </div>
  )
}

// ── Dashboard ───────────────────────────────────────────────────

export default function DashboardPage({ user, onLogout, onNavigate }: DashboardPageProps) {
  const [activeNav, setActiveNav] = useState('dashboard')
  const [collapsed, setCollapsed] = useState(false)

  // Data state
  const [accounts, setAccounts] = useState<Account[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [dataLoading, setDataLoading] = useState(true)

  // Transfer modal state
  const [transferOpen, setTransferOpen] = useState(false)
  const [transferStep, setTransferStep] = useState<1 | 2 | 3>(1)
  const [transferType, setTransferType] = useState<'iban' | 'savings' | null>(null)
  const [transferForm, setTransferForm] = useState<TransferForm>({
    iban: '', beneficiary: '', amount: '', description: '',
  })
  const [transferError, setTransferError] = useState<string | null>(null)
  const [transferLoading, setTransferLoading] = useState(false)

  const currentAccount = accounts.find(a => a.type === 'CURRENT') ?? null
  const savingsAccount = accounts.find(a => a.type === 'SAVINGS') ?? null

  // ── API helpers ──────────────────────────────────────────────

  const authHeaders = () => ({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${localStorage.getItem('token')}`,
  })

  const createAccount = async (type: string) => {
    await fetch(`${API}/api/accounts/create`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ type }),
    })
  }

  const loadAccounts = async () => {
    const res = await fetch(`${API}/api/accounts/my`, { headers: authHeaders() })
    if (!res.ok) return

    let data: Account[] = await res.json()

    if (data.length === 0) {
      await createAccount('CURRENT')
      await createAccount('SAVINGS')
      const res2 = await fetch(`${API}/api/accounts/my`, { headers: authHeaders() })
      if (res2.ok) data = await res2.json()
    }

    setAccounts(data)
  }

  const loadTransactions = async () => {
    const res = await fetch(`${API}/api/transactions/history`, { headers: authHeaders() })
    if (res.ok) {
      const data: Transaction[] = await res.json()
      setTransactions(data)
    }
  }

  useEffect(() => {
    const init = async () => {
      setDataLoading(true)
      await loadAccounts()
      await loadTransactions()
      setDataLoading(false)
    }
    init()
  }, [])

  // ── Transfer handlers ────────────────────────────────────────

  const closeTransfer = () => {
    setTransferOpen(false)
    setTransferStep(1)
    setTransferType(null)
    setTransferForm({ iban: '', beneficiary: '', amount: '', description: '' })
    setTransferError(null)
  }

  const openSavingsTransfer = () => {
    setTransferType('savings')
    setTransferStep(2)
    setTransferOpen(true)
  }

  const handleConfirmTransfer = async () => {
    setTransferLoading(true)
    setTransferError(null)

    if (!currentAccount) {
      setTransferError('Nu aveți un cont curent activ.')
      setTransferLoading(false)
      return
    }

    let toAccountId: number | null = null

    if (transferType === 'savings') {
      if (!savingsAccount) {
        setTransferError('Nu aveți un cont de economii.')
        setTransferLoading(false)
        return
      }
      toAccountId = savingsAccount.id
    } else {
      // Cauta IBAN-ul in conturile proprii
      const ibanClean = transferForm.iban.replace(/\s/g, '').toUpperCase()
      const found = accounts.find(a => a.iban.toUpperCase() === ibanClean)
      if (!found) {
        setTransferError('IBAN-ul nu a fost găsit în conturile dvs. Transferurile externe vor fi disponibile în curând.')
        setTransferLoading(false)
        return
      }
      toAccountId = found.id
    }

    try {
      const res = await fetch(`${API}/api/transactions/transfer`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          fromAccountId: currentAccount.id,
          toAccountId,
          amount: parseFloat(transferForm.amount),
          description: transferForm.description || transferForm.beneficiary || '',
        }),
      })

      if (!res.ok) {
        const text = await res.text()
        setTransferError(text || 'Eroare la procesarea transferului.')
        setTransferLoading(false)
        return
      }

      await loadAccounts()
      await loadTransactions()
      closeTransfer()
    } catch {
      setTransferError('Eroare de conexiune. Verificați că backend-ul rulează pe portul 8080.')
    } finally {
      setTransferLoading(false)
    }
  }

  // ── Derived display values ───────────────────────────────────

  const myAccountIds = new Set(accounts.map(a => a.id))

  const firstName = user?.firstName ?? 'Alexandra'
  const initial = firstName[0]?.toUpperCase() ?? 'A'

  const currentBalance = currentAccount?.balance ?? 0
  const savingsBalance = savingsAccount?.balance ?? 0

  return (
    <div className="flex min-h-screen bg-[#060d1f] text-slate-200" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>

      {/* ── Sidebar ─────────────────────────────────────────────── */}
      <aside
        className={`relative flex flex-col bg-[#0a1628] border-r border-[#1e3a5f] transition-all duration-200 shrink-0 z-10 ${collapsed ? 'w-[72px]' : 'w-60'}`}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-6 border-b border-[#1e3a5f]">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shrink-0">
            <span className="text-white font-black text-base">₿</span>
          </div>
          {!collapsed && (
            <span className="text-lg font-bold text-slate-100 whitespace-nowrap flex items-center gap-1.5">
              <span className="text-blue-400">₿</span> Nexus Bank
            </span>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 flex flex-col gap-1 px-3 py-4">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeNav === id
            return (
              <button
                key={id}
                onClick={() => {
                  if (id === 'deposits' || id === 'accounts' || id === 'transactions' || id === 'cards' || id === 'settings') onNavigate?.(id)
                  else setActiveNav(id)
                }}
                className={`relative flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left
                  ${active
                    ? 'bg-blue-500/15 text-blue-400'
                    : 'text-slate-500 hover:bg-white/[0.04] hover:text-slate-300'
                  }`}
              >
                {active && (
                  <span className="absolute left-0 w-[3px] h-9 bg-blue-500 rounded-r-full" />
                )}
                <Icon size={20} active={active} />
                {!collapsed && <span className="whitespace-nowrap">{label}</span>}
              </button>
            )
          })}
        </nav>

        {/* User section */}
        <div className="border-t border-[#1e3a5f] px-3 py-4 space-y-2">
          <div className="flex items-center gap-3 px-2 py-1">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-xs font-bold text-white shrink-0">
              {initial}
            </div>
            {!collapsed && (
              <div className="overflow-hidden">
                <p className="text-[13px] font-semibold text-slate-100 truncate">{firstName}</p>
                <p className="text-[11px] text-slate-500 truncate">{user?.email ?? ''}</p>
              </div>
            )}
          </div>
          {!collapsed && onLogout && (
            <button
              onClick={onLogout}
              className="w-full py-2 rounded-lg bg-red-500/10 text-red-400 text-[13px] font-medium hover:bg-red-500/20 transition-colors"
            >
              Deconectare
            </button>
          )}
        </div>

        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed(c => !c)}
          className="absolute -right-3 top-6 w-6 h-6 rounded-full bg-[#1e3a5f] border border-[#2d5282] text-slate-400 text-xs flex items-center justify-center hover:bg-[#2d5282] transition-colors"
        >
          {collapsed ? '›' : '‹'}
        </button>
      </aside>

      {/* ── Main content ────────────────────────────────────────── */}
      <main className="flex-1 overflow-y-auto px-7 py-8">

        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-100">Bună ziua, {firstName} 👋</h1>
            <p className="text-sm text-slate-500 mt-1">Joi, 21 Mai 2026</p>
          </div>
          <div className="flex items-center px-4 py-2 bg-[#0a1628] border border-[#1e3a5f] rounded-xl text-sm text-slate-400">
            🔔 <span className="ml-2">3 notificări</span>
          </div>
        </div>

        {/* ── Row 1: Card + Cheltuieli ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">

          {/* Bank Card + Transfer rapid */}
          <div className="flex flex-col gap-4">
            <div className="relative rounded-2xl p-7 overflow-hidden min-h-[200px] shadow-[0_20px_60px_rgba(59,130,246,0.25)]"
              style={{ background: 'linear-gradient(135deg, #1d4ed8 0%, #3b82f6 55%, #06b6d4 100%)' }}>
              <div className="absolute -top-10 -right-10 w-44 h-44 rounded-full bg-white/[0.06]" />
              <div className="absolute -bottom-8 right-14 w-28 h-28 rounded-full bg-white/[0.04]" />

              <div className="relative z-10 flex flex-col h-full justify-between gap-6">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-xs text-white/70">Sold disponibil</p>
                    {dataLoading ? (
                      <div className="h-9 w-40 bg-white/10 rounded-lg mt-1 animate-pulse" />
                    ) : (
                      <h2 className="text-3xl font-bold text-white mt-1">
                        {fmt(currentBalance)} <span className="text-lg">RON</span>
                      </h2>
                    )}
                  </div>
                  <span className="text-3xl opacity-90">💳</span>
                </div>

                <p className="text-base text-white/85 tracking-[0.18em]">
                  {currentAccount ? currentAccount.iban.slice(-4).padStart(19, '•••• •••• •••• ') : '•••• •••• •••• ••••'}
                </p>

                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-[10px] uppercase tracking-widest text-white/60">Titular</p>
                    <p className="text-sm font-semibold text-white mt-0.5">{firstName.toUpperCase()}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] uppercase tracking-widest text-white/60">Tip cont</p>
                    <p className="text-sm font-semibold text-white mt-0.5">CURENT</p>
                  </div>
                  <div className="flex">
                    <div className="w-8 h-8 rounded-full bg-yellow-400/85" />
                    <div className="w-8 h-8 rounded-full bg-orange-500/75 -ml-3" />
                  </div>
                </div>
              </div>
            </div>

            {/* Transfer rapid button */}
            <button
              onClick={() => setTransferOpen(true)}
              className="flex items-center justify-center gap-3 w-full py-3.5 rounded-2xl border border-blue-500/40 bg-blue-500/10 text-blue-300 font-semibold text-sm hover:bg-blue-500/20 hover:border-blue-500/70 transition-all group"
            >
              <span className="w-8 h-8 rounded-xl bg-blue-500/20 flex items-center justify-center group-hover:bg-blue-500/30 transition-colors">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="22" y1="2" x2="11" y2="13" />
                  <polygon points="22 2 15 22 11 13 2 9 22 2" />
                </svg>
              </span>
              Transfer rapid
            </button>
          </div>

          {/* Expense categories */}
          <div className="bg-[#0a1628] border border-[#1e3a5f] rounded-2xl p-6">
            <div className="flex justify-between items-center mb-5">
              <h3 className="text-base font-semibold text-slate-100">Cheltuieli luna aceasta</h3>
              <span className="text-xl font-bold text-blue-400">1.319,08 RON</span>
            </div>
            <div className="space-y-4">
              {CATEGORIES.map(cat => (
                <div key={cat.label}>
                  <div className="flex justify-between mb-1.5">
                    <span className="text-[13px] text-slate-400">{cat.label}</span>
                    <span className="text-[13px] text-slate-200 font-medium">{fmt(cat.amount)} RON</span>
                  </div>
                  <div className="h-1.5 bg-[#1e3a5f] rounded-full overflow-hidden">
                    <div className="h-full rounded-full bg-blue-500" style={{ width: `${cat.percent}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Contul meu de economii ── */}
        <div className="bg-[#0a1628] border border-blue-500/30 rounded-2xl p-6 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">

            {/* Left: sold + dobândă */}
            <div className="flex items-center gap-5">
              <div className="w-12 h-12 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center shrink-0">
                <span className="text-blue-400 font-black text-xl">₿</span>
              </div>
              <div>
                <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Cont de economii</p>
                {dataLoading ? (
                  <div className="h-8 w-36 bg-white/5 rounded-lg animate-pulse" />
                ) : (
                  <p className="text-2xl font-bold text-slate-100">
                    {fmt(savingsBalance)} <span className="text-base font-medium text-slate-400">RON</span>
                  </p>
                )}
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-green-400" />
                  <p className="text-xs text-slate-500">Dobândă anuală: <span className="text-green-400 font-semibold">2,00%</span></p>
                </div>
              </div>
            </div>

            {/* Right: accrued interest + buttons */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
              <div className="bg-green-500/10 border border-green-500/20 rounded-xl px-4 py-2 text-center">
                <p className="text-[10px] text-slate-500 uppercase tracking-wider">Dobândă acumulată</p>
                <p className="text-sm font-bold text-green-400 mt-0.5">
                  + {fmt(savingsBalance * 0.02)} RON
                </p>
              </div>

              <button
                onClick={openSavingsTransfer}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-500 hover:bg-blue-400 text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                Adaugă bani
              </button>

              <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#1e3a5f] bg-[#0d1530] hover:border-blue-500/40 text-slate-300 hover:text-slate-100 text-sm font-medium transition-colors whitespace-nowrap">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/>
                </svg>
                Deschide depozit
              </button>
            </div>
          </div>
        </div>

        {/* ── Activity Chart ── */}
        <div className="bg-[#0a1628] border border-[#1e3a5f] rounded-2xl p-6 mb-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-base font-semibold text-slate-100">Activitate financiară</h3>
            <div className="flex gap-5 text-xs text-slate-400">
              <span className="flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-2.5 rounded-sm bg-blue-500" />
                Venituri
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-2.5 rounded-sm bg-red-500" />
                Cheltuieli
              </span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={ACTIVITY_DATA} margin={{ top: 5, right: 5, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="gradVenituri" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradCheltuieli" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false}
                tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="venituri" stroke="#3b82f6" strokeWidth={2}
                fill="url(#gradVenituri)" dot={false} activeDot={{ r: 5, fill: '#3b82f6' }} />
              <Area type="monotone" dataKey="cheltuieli" stroke="#ef4444" strokeWidth={2}
                fill="url(#gradCheltuieli)" dot={false} activeDot={{ r: 5, fill: '#ef4444' }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* ── Obiective de economisire ── */}
        <div className="bg-[#0a1628] border border-[#1e3a5f] rounded-2xl p-6 mb-6">
          <div className="flex justify-between items-center mb-5">
            <h3 className="text-base font-semibold text-slate-100">Obiective de economisire</h3>
            <button className="text-[13px] text-blue-400 font-medium hover:text-blue-300 transition-colors">
              + Adaugă obiectiv
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {GOALS.map(goal => {
              const pct = Math.round((goal.saved / goal.target) * 100)
              return (
                <div key={goal.label} className="bg-[#0d1530] border border-[#1e3a5f] rounded-xl p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{goal.icon}</span>
                    <p className="text-[13px] font-semibold text-slate-100 leading-tight">{goal.label}</p>
                  </div>
                  <div className="space-y-1.5">
                    <div className="h-2 bg-[#1e3a5f] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-blue-500 transition-all duration-700"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-500">
                      <span>{goal.saved.toLocaleString('ro-RO')} RON</span>
                      <span className="text-blue-400 font-semibold">{pct}%</span>
                      <span>{goal.target.toLocaleString('ro-RO')} RON</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* ── Recent Transactions ── */}
        <div className="bg-[#0a1628] border border-[#1e3a5f] rounded-2xl p-6">
          <div className="flex justify-between items-center mb-5">
            <h3 className="text-base font-semibold text-slate-100">Tranzacții recente</h3>
            <button className="text-[13px] text-blue-400 font-medium hover:text-blue-300 transition-colors">
              Vezi toate →
            </button>
          </div>

          {dataLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="flex items-center gap-4 py-3">
                  <div className="w-11 h-11 rounded-xl bg-[#1e3a5f] animate-pulse shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 w-32 bg-[#1e3a5f] rounded animate-pulse" />
                    <div className="h-3 w-20 bg-[#1e3a5f] rounded animate-pulse" />
                  </div>
                  <div className="space-y-2 text-right">
                    <div className="h-3.5 w-24 bg-[#1e3a5f] rounded animate-pulse" />
                    <div className="h-3 w-16 bg-[#1e3a5f] rounded animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          ) : transactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-slate-500">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#334155" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-3">
                <rect x="2" y="5" width="20" height="14" rx="2" />
                <line x1="2" y1="10" x2="22" y2="10" />
              </svg>
              <p className="text-sm">Nu există tranzacții recente</p>
            </div>
          ) : (
            <div className="divide-y divide-[#1e3a5f]">
              {transactions.slice(0, 10).map(tx => {
                const isOutgoing = tx.fromAccount !== null && myAccountIds.has(tx.fromAccount.id)
                const name = tx.description || (isOutgoing ? 'Transfer trimis' : 'Transfer primit')
                const amount = isOutgoing ? -tx.amount : tx.amount
                const category = tx.type === 'TRANSFER'
                  ? (isOutgoing ? 'Transfer ieșire' : 'Transfer intrare')
                  : tx.type

                return (
                  <div key={tx.id} className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
                    <div className="w-11 h-11 rounded-xl bg-[#0f1d3a] flex items-center justify-center shrink-0">
                      <TransactionLogo name={name} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[14px] font-semibold text-slate-100 truncate">{name}</p>
                      <p className="text-[12px] text-slate-500">{category}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className={`text-[15px] font-bold ${amount > 0 ? 'text-green-400' : 'text-slate-100'}`}>
                        {amount > 0 ? '+' : '-'}{fmt(amount)} RON
                      </p>
                      <p className="text-[12px] text-slate-500">{formatDate(tx.createdAt)}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </main>

      {/* ── Transfer rapid modal ── */}
      {transferOpen && (
        <TransferModal
          step={transferStep}
          type={transferType}
          form={transferForm}
          error={transferError}
          loading={transferLoading}
          onTypeSelect={setTransferType}
          onFormChange={(field, value) =>
            setTransferForm(f => ({ ...f, [field]: value }))
          }
          onNext={() => setTransferStep(s => (s + 1) as 1 | 2 | 3)}
          onBack={() => {
            setTransferError(null)
            setTransferStep(s => (s - 1) as 1 | 2 | 3)
          }}
          onClose={closeTransfer}
          onConfirm={handleConfirmTransfer}
        />
      )}
    </div>
  )
}

// ── SVG Icon components ─────────────────────────────────────────

function HomeIcon({ size, active }: { size: number; active: boolean }) {
  const c = active ? '#60a5fa' : '#64748b'
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  )
}

function WalletIcon({ size, active }: { size: number; active: boolean }) {
  const c = active ? '#60a5fa' : '#64748b'
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 7H4a2 2 0 00-2 2v10a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2z" />
      <path d="M16 3H8L4 7h16l-4-4z" />
      <circle cx="16" cy="13" r="1" fill={c} />
    </svg>
  )
}

function ArrowsIcon({ size, active }: { size: number; active: boolean }) {
  const c = active ? '#60a5fa' : '#64748b'
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="17 4 21 4 21 8" />
      <line x1="21" y1="4" x2="14" y2="11" />
      <polyline points="7 20 3 20 3 16" />
      <line x1="3" y1="20" x2="10" y2="13" />
    </svg>
  )
}

function CardIcon({ size, active }: { size: number; active: boolean }) {
  const c = active ? '#60a5fa' : '#64748b'
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
      <line x1="1" y1="10" x2="23" y2="10" />
    </svg>
  )
}

function DepositIcon({ size, active }: { size: number; active: boolean }) {
  const c = active ? '#60a5fa' : '#64748b'
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="1" x2="12" y2="23" />
      <path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
    </svg>
  )
}

function SettingsIcon({ size, active }: { size: number; active: boolean }) {
  const c = active ? '#60a5fa' : '#64748b'
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
    </svg>
  )
}
