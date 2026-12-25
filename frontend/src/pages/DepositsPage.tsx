import { useState, useEffect } from 'react'

// ── Types ───────────────────────────────────────────────────────

interface DepositsPageProps {
  user?: { firstName: string; email: string }
  onLogout?: () => void
  onNavigate?: (page: string) => void
}

interface Deposit {
  id: number
  type: 'FLEXIBIL' | 'STANDARD' | 'PLUS' | 'PREMIUM'
  amount: number
  interestRate: number
  durationMonths: number
  startDate: string
  endDate: string | null
  status: 'ACTIVE' | 'CLOSED'
  accumulatedInterest: number
}

// ── Constants ───────────────────────────────────────────────────

const API = 'http://localhost:8080'

const TYPE_CONFIG = {
  FLEXIBIL: {
    label: 'Flexibil',
    duration: 'Oricând',
    rate: 2,
    months: 0,
    desc: 'Retrage oricând, fără penalizare',
    badgeClass: 'bg-blue-500/20 text-blue-400',
    borderClass: 'border-blue-500/30',
    selectBorder: 'border-blue-500 bg-blue-500/10',
  },
  STANDARD: {
    label: 'Standard',
    duration: '3 luni',
    rate: 4,
    months: 3,
    desc: 'Dobândă solidă pe termen scurt',
    badgeClass: 'bg-emerald-500/20 text-emerald-400',
    borderClass: 'border-emerald-500/30',
    selectBorder: 'border-emerald-500 bg-emerald-500/10',
  },
  PLUS: {
    label: 'Plus',
    duration: '6 luni',
    rate: 6,
    months: 6,
    desc: 'Randament superior pe 6 luni',
    badgeClass: 'bg-violet-500/20 text-violet-400',
    borderClass: 'border-violet-500/30',
    selectBorder: 'border-violet-500 bg-violet-500/10',
  },
  PREMIUM: {
    label: 'Premium',
    duration: '12 luni',
    rate: 8,
    months: 12,
    desc: 'Rata maximă pe termen lung',
    badgeClass: 'bg-amber-500/20 text-amber-400',
    borderClass: 'border-amber-500/30',
    selectBorder: 'border-amber-500 bg-amber-500/10',
  },
} as const

type DepositTypeName = keyof typeof TYPE_CONFIG

const NAV_ITEMS = [
  { id: 'dashboard',     label: 'Dashboard',  icon: HomeIcon },
  { id: 'accounts',     label: 'Conturi',     icon: WalletIcon },
  { id: 'deposits',     label: 'Depozite',    icon: DepositIcon },
  { id: 'transactions', label: 'Tranzacții',  icon: ArrowsIcon },
  { id: 'cards',        label: 'Carduri',     icon: CardIcon },
  { id: 'settings',     label: 'Setări',      icon: SettingsIcon },
]

// ── Helpers ─────────────────────────────────────────────────────

const fmt = (n: number) =>
  Math.abs(n).toLocaleString('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('ro-RO', { day: 'numeric', month: 'short', year: 'numeric' })

const estimateInterest = (deposit: Deposit): number => {
  if (deposit.status === 'CLOSED') return deposit.accumulatedInterest
  if (deposit.type === 'FLEXIBIL') {
    const days = Math.max(0, Math.floor(
      (Date.now() - new Date(deposit.startDate).getTime()) / (1000 * 60 * 60 * 24)
    ))
    return deposit.amount * (deposit.interestRate / 100) * (days / 365)
  }
  return deposit.amount * (deposit.interestRate / 100) * (deposit.durationMonths / 12)
}

const estimateModalInterest = (type: DepositTypeName, amount: number): number => {
  const cfg = TYPE_CONFIG[type]
  if (type === 'FLEXIBIL') {
    return amount * 0.02 * 30 / 365
  }
  return amount * (cfg.rate / 100) * (cfg.months / 12)
}

// ── Create deposit modal ─────────────────────────────────────────

function CreateDepositModal({
  onClose,
  onSuccess,
}: {
  onClose: () => void
  onSuccess: () => void
}) {
  const [selectedType, setSelectedType] = useState<DepositTypeName | null>(null)
  const [amount, setAmount] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleCreate = async () => {
    if (!selectedType || !amount || Number(amount) <= 0) return
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`${API}/api/deposits/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ type: selectedType, amount: Number(amount) }),
      })
      if (!res.ok) {
        setError(await res.text() || 'Eroare la crearea depozitului.')
        return
      }
      onSuccess()
    } catch {
      setError('Eroare de conexiune cu serverul.')
    } finally {
      setLoading(false)
    }
  }

  const amountNum = Number(amount)
  const interestEstimate = selectedType && amountNum > 0
    ? estimateModalInterest(selectedType, amountNum)
    : null

  const inputClass =
    'w-full bg-[#060d1f] border border-[#1e3a5f] rounded-xl px-4 py-3 text-slate-100 placeholder-slate-600 text-sm focus:outline-none focus:border-blue-500 transition-colors'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="bg-[#0d1530] border border-[#1e3a5f] rounded-2xl w-full max-w-lg p-6 shadow-2xl max-h-[90vh] overflow-y-auto">

        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-base font-bold text-slate-100">Deschide depozit nou</h2>
            <p className="text-xs text-slate-500 mt-0.5">Suma se deduce din contul de economii</p>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-lg bg-[#1e3a5f] text-slate-400 hover:text-slate-200 transition-colors flex items-center justify-center text-sm"
          >
            ✕
          </button>
        </div>

        {/* Type selection */}
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
          Selectează tipul depozitului
        </p>
        <div className="grid grid-cols-2 gap-3 mb-6">
          {(Object.entries(TYPE_CONFIG) as [DepositTypeName, typeof TYPE_CONFIG[DepositTypeName]][]).map(
            ([key, cfg]) => (
              <button
                key={key}
                onClick={() => setSelectedType(key)}
                className={`relative flex flex-col p-4 rounded-xl border text-left transition-all ${
                  selectedType === key
                    ? cfg.selectBorder
                    : 'border-[#1e3a5f] bg-[#0a1628] hover:border-[#2d5282]'
                }`}
              >
                {selectedType === key && (
                  <span className="absolute top-2.5 right-2.5 w-4 h-4 rounded-full bg-blue-500 flex items-center justify-center text-white text-[10px]">
                    ✓
                  </span>
                )}
                <p className="text-sm font-bold text-slate-100">{cfg.label}</p>
                <p className="text-xs text-slate-500 mt-0.5">{cfg.duration}</p>
                <span className={`mt-2 self-start px-2 py-0.5 rounded-full text-xs font-bold ${cfg.badgeClass}`}>
                  {cfg.rate}% / an
                </span>
                <p className="text-[11px] text-slate-600 mt-1.5 leading-snug">{cfg.desc}</p>
              </button>
            )
          )}
        </div>

        {/* Amount */}
        <div className="mb-5">
          <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
            Suma de depus (RON)
          </label>
          <input
            className={inputClass}
            type="number"
            min="1"
            step="0.01"
            placeholder="0.00"
            value={amount}
            onChange={e => setAmount(e.target.value)}
          />

          {interestEstimate !== null && selectedType && (
            <div className="mt-3 flex items-center justify-between px-4 py-3 bg-green-500/5 border border-green-500/20 rounded-xl">
              <div>
                <p className="text-xs text-slate-500">
                  Dobândă estimată{selectedType === 'FLEXIBIL' ? ' (~30 zile)' : ' la scadență'}
                </p>
                <p className="text-sm font-bold text-green-400 mt-0.5">
                  +{fmt(interestEstimate)} RON
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">Total de primit</p>
                <p className="text-sm font-bold text-slate-200 mt-0.5">
                  {fmt(amountNum + interestEstimate)} RON
                </p>
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="mb-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
            {error}
          </div>
        )}

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-xl border border-[#1e3a5f] text-slate-400 hover:text-slate-200 text-sm font-medium transition-colors"
          >
            Anulează
          </button>
          <button
            onClick={handleCreate}
            disabled={!selectedType || amountNum <= 0 || loading}
            className="flex-1 py-3 rounded-xl bg-blue-500 hover:bg-blue-400 disabled:bg-blue-500/30 disabled:cursor-not-allowed text-white font-semibold text-sm transition-colors"
          >
            {loading ? 'Se creează...' : 'Deschide depozit'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Main page ────────────────────────────────────────────────────

export default function DepositsPage({ user, onLogout, onNavigate }: DepositsPageProps) {
  const [collapsed, setCollapsed] = useState(false)
  const [deposits, setDeposits] = useState<Deposit[]>([])
  const [loading, setLoading] = useState(true)
  const [createOpen, setCreateOpen] = useState(false)
  const [confirmClose, setConfirmClose] = useState<number | null>(null)
  const [closingId, setClosingId] = useState<number | null>(null)
  const [closeError, setCloseError] = useState<string | null>(null)

  const firstName = user?.firstName ?? 'Alexandra'
  const initial = firstName[0]?.toUpperCase() ?? 'A'

  // ── Data ─────────────────────────────────────────────────────

  const loadDeposits = async () => {
    try {
      const res = await fetch(`${API}/api/deposits/my`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      if (res.ok) setDeposits(await res.json())
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadDeposits() }, [])

  const handleCloseDeposit = async (id: number) => {
    setClosingId(id)
    setCloseError(null)
    try {
      const res = await fetch(`${API}/api/deposits/${id}/close`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      if (!res.ok) {
        setCloseError(await res.text() || 'Eroare la închiderea depozitului.')
      } else {
        setConfirmClose(null)
        setLoading(true)
        await loadDeposits()
      }
    } catch {
      setCloseError('Eroare de conexiune cu serverul.')
    } finally {
      setClosingId(null)
    }
  }

  // ── Derived ──────────────────────────────────────────────────

  const activeDeposits = deposits.filter(d => d.status === 'ACTIVE')
  const closedDeposits = deposits.filter(d => d.status === 'CLOSED')
  const totalInvested = activeDeposits.reduce((s, d) => s + d.amount, 0)
  const totalInterest = activeDeposits.reduce((s, d) => s + estimateInterest(d), 0)

  return (
    <div
      className="flex min-h-screen bg-[#060d1f] text-slate-200"
      style={{ fontFamily: 'Inter, system-ui, sans-serif' }}
    >
      {/* ── Sidebar ──────────────────────────────────────────── */}
      <aside
        className={`relative flex flex-col bg-[#0a1628] border-r border-[#1e3a5f] transition-all duration-200 shrink-0 z-10 ${
          collapsed ? 'w-[72px]' : 'w-60'
        }`}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-6 border-b border-[#1e3a5f]">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shrink-0">
            <span className="text-white font-black text-base">₿</span>
          </div>
          {!collapsed && (
            <span className="text-lg font-bold text-slate-100 whitespace-nowrap">
              <span className="text-blue-400">₿</span> Nexus Bank
            </span>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 flex flex-col gap-1 px-3 py-4">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = id === 'deposits'
            return (
              <button
                key={id}
                onClick={() => {
                  if (id !== 'deposits') onNavigate?.(id)
                }}
                className={`relative flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left ${
                  active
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

        {/* User */}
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

        <button
          onClick={() => setCollapsed(c => !c)}
          className="absolute -right-3 top-6 w-6 h-6 rounded-full bg-[#1e3a5f] border border-[#2d5282] text-slate-400 text-xs flex items-center justify-center hover:bg-[#2d5282] transition-colors"
        >
          {collapsed ? '›' : '‹'}
        </button>
      </aside>

      {/* ── Main ─────────────────────────────────────────────── */}
      <main className="flex-1 overflow-y-auto px-7 py-8">

        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-100">Depozitele mele</h1>
            <p className="text-sm text-slate-500 mt-1">
              Gestionează și monitorizează depozitele tale bancare
            </p>
          </div>
          <button
            onClick={() => setCreateOpen(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-blue-500 hover:bg-blue-400 text-white font-semibold text-sm rounded-xl transition-colors shadow-lg shadow-blue-500/20"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Depozit nou
          </button>
        </div>

        {/* ── Stats ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            {
              label: 'Total investit',
              value: loading ? '—' : `${fmt(totalInvested)} RON`,
              sub: `${activeDeposits.length} depozit${activeDeposits.length !== 1 ? 'e' : ''} active`,
              valueClass: 'text-blue-400',
              icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="7" width="20" height="14" rx="2" />
                  <path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2" />
                </svg>
              ),
            },
            {
              label: 'Dobândă estimată',
              value: loading ? '—' : `+${fmt(totalInterest)} RON`,
              sub: 'total la scadență',
              valueClass: 'text-green-400',
              icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4ade80" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
                  <polyline points="17 6 23 6 23 12" />
                </svg>
              ),
            },
            {
              label: 'Depozite active',
              value: loading ? '—' : String(activeDeposits.length),
              sub: 'în derulare',
              valueClass: 'text-slate-100',
              icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              ),
            },
            {
              label: 'Depozite închise',
              value: loading ? '—' : String(closedDeposits.length),
              sub: 'finalizate',
              valueClass: 'text-slate-400',
              icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              ),
            },
          ].map(stat => (
            <div key={stat.label} className="bg-[#0a1628] border border-[#1e3a5f] rounded-2xl p-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs text-slate-500 uppercase tracking-wider">{stat.label}</p>
                {stat.icon}
              </div>
              <p className={`text-xl font-bold ${stat.valueClass}`}>{stat.value}</p>
              <p className="text-xs text-slate-600 mt-1">{stat.sub}</p>
            </div>
          ))}
        </div>

        {/* ── Active deposits ── */}
        <section className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <h2 className="text-base font-semibold text-slate-100">Depozite active</h2>
            {!loading && activeDeposits.length > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 text-xs font-bold">
                {activeDeposits.length}
              </span>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="bg-[#0a1628] border border-[#1e3a5f] rounded-2xl p-5 animate-pulse space-y-4">
                  <div className="flex justify-between">
                    <div className="h-5 w-24 bg-[#1e3a5f] rounded-full" />
                    <div className="h-4 w-12 bg-[#1e3a5f] rounded" />
                  </div>
                  <div className="h-8 w-40 bg-[#1e3a5f] rounded" />
                  <div className="space-y-2">
                    <div className="h-3 w-full bg-[#1e3a5f] rounded" />
                    <div className="h-3 w-5/6 bg-[#1e3a5f] rounded" />
                    <div className="h-3 w-4/6 bg-[#1e3a5f] rounded" />
                  </div>
                  <div className="h-10 w-full bg-[#1e3a5f] rounded-xl" />
                </div>
              ))}
            </div>
          ) : activeDeposits.length === 0 ? (
            <div className="bg-[#0a1628] border border-[#1e3a5f] border-dashed rounded-2xl py-16 flex flex-col items-center justify-center text-slate-500">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#1e3a5f" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-4">
                <line x1="12" y1="1" x2="12" y2="23" />
                <path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
              </svg>
              <p className="text-base font-medium text-slate-400">Nu aveți depozite active</p>
              <p className="text-sm mt-1 mb-5">Investiți economiile cu o rată garantată</p>
              <button
                onClick={() => setCreateOpen(true)}
                className="px-5 py-2.5 bg-blue-500 hover:bg-blue-400 text-white text-sm font-semibold rounded-xl transition-colors"
              >
                Deschide primul depozit
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {activeDeposits.map(deposit => {
                const cfg = TYPE_CONFIG[deposit.type]
                const interest = estimateInterest(deposit)
                const isConfirming = confirmClose === deposit.id
                const isClosing = closingId === deposit.id

                return (
                  <div
                    key={deposit.id}
                    className={`bg-[#0a1628] border ${cfg.borderClass} rounded-2xl p-5 flex flex-col gap-4`}
                  >
                    {/* Card header */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${cfg.badgeClass}`}>
                          {cfg.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                        <span className="text-xs text-green-400 font-medium">ACTIV</span>
                      </div>
                    </div>

                    {/* Amount */}
                    <div>
                      <p className="text-xs text-slate-500 mb-0.5">Suma depusă</p>
                      <p className="text-2xl font-bold text-slate-100">
                        {fmt(deposit.amount)}{' '}
                        <span className="text-sm font-medium text-slate-400">RON</span>
                      </p>
                    </div>

                    {/* Details */}
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Rată dobândă</span>
                        <span className="text-slate-200 font-semibold">{deposit.interestRate}% / an</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Durată</span>
                        <span className="text-slate-200">
                          {deposit.type === 'FLEXIBIL' ? 'Fără scadență' : `${deposit.durationMonths} luni`}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Deschis la</span>
                        <span className="text-slate-200">{formatDate(deposit.startDate)}</span>
                      </div>
                      {deposit.endDate && (
                        <div className="flex justify-between">
                          <span className="text-slate-500">Scadență</span>
                          <span className="text-slate-200">{formatDate(deposit.endDate)}</span>
                        </div>
                      )}
                      <div className="flex justify-between border-t border-[#1e3a5f] pt-2">
                        <span className="text-slate-500">
                          {deposit.type === 'FLEXIBIL' ? 'Dobândă acumulată' : 'Dobândă estimată'}
                        </span>
                        <span className="text-green-400 font-semibold">+{fmt(interest)} RON</span>
                      </div>
                    </div>

                    {/* Close flow */}
                    {isConfirming && closeError && (
                      <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                        {closeError}
                      </p>
                    )}

                    {isConfirming ? (
                      <div className="space-y-3">
                        <div className="bg-[#060d1f] border border-[#1e3a5f] rounded-xl px-4 py-3 text-center">
                          <p className="text-xs text-slate-500 mb-1">Vei primi înapoi</p>
                          <p className="text-lg font-bold text-blue-400">
                            {fmt(deposit.amount + interest)} RON
                          </p>
                          <p className="text-[11px] text-slate-600 mt-0.5">
                            capital + dobândă estimată
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => { setConfirmClose(null); setCloseError(null) }}
                            disabled={isClosing}
                            className="flex-1 py-2.5 rounded-xl border border-[#1e3a5f] text-slate-400 text-xs font-medium hover:text-slate-200 transition-colors disabled:opacity-50"
                          >
                            Anulează
                          </button>
                          <button
                            onClick={() => handleCloseDeposit(deposit.id)}
                            disabled={isClosing}
                            className="flex-1 py-2.5 rounded-xl bg-blue-500 hover:bg-blue-400 disabled:bg-blue-500/50 text-white text-xs font-semibold transition-colors"
                          >
                            {isClosing ? 'Se procesează...' : 'Da, închide'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => { setConfirmClose(deposit.id); setCloseError(null) }}
                        className="w-full py-2.5 rounded-xl border border-[#1e3a5f] text-slate-400 text-sm font-medium hover:border-blue-500/40 hover:text-slate-200 transition-all"
                      >
                        Închide depozit
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </section>

        {/* ── Closed deposits ── */}
        {closedDeposits.length > 0 && (
          <section>
            <div className="flex items-center gap-3 mb-4">
              <h2 className="text-base font-semibold text-slate-500">Depozite închise</h2>
              <span className="px-2 py-0.5 rounded-full bg-slate-700/50 text-slate-500 text-xs font-bold">
                {closedDeposits.length}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {closedDeposits.map(deposit => {
                const cfg = TYPE_CONFIG[deposit.type]
                return (
                  <div
                    key={deposit.id}
                    className="bg-[#0a1628]/50 border border-[#1e3a5f]/40 rounded-2xl p-5 opacity-60"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-700/50 text-slate-500">
                          {cfg.label}
                        </span>
                      </div>
                      <span className="text-xs text-slate-600 font-medium">ÎNCHIS</span>
                    </div>

                    <p className="text-xl font-bold text-slate-500 mb-3">
                      {fmt(deposit.amount)}{' '}
                      <span className="text-sm font-normal text-slate-600">RON</span>
                    </p>

                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-slate-600">Dobândă obținută</span>
                        <span className="text-green-700 font-medium">
                          +{fmt(deposit.accumulatedInterest)} RON
                        </span>
                      </div>
                      <div className="flex justify-between border-t border-[#1e3a5f]/30 pt-2">
                        <span className="text-slate-600">Total primit</span>
                        <span className="text-slate-400 font-semibold">
                          {fmt(deposit.amount + deposit.accumulatedInterest)} RON
                        </span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        )}
      </main>

      {createOpen && (
        <CreateDepositModal
          onClose={() => setCreateOpen(false)}
          onSuccess={async () => {
            setCreateOpen(false)
            setLoading(true)
            await loadDeposits()
          }}
        />
      )}
    </div>
  )
}

// ── SVG Icons ────────────────────────────────────────────────────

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

function DepositIcon({ size, active }: { size: number; active: boolean }) {
  const c = active ? '#60a5fa' : '#64748b'
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="1" x2="12" y2="23" />
      <path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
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

function SettingsIcon({ size, active }: { size: number; active: boolean }) {
  const c = active ? '#60a5fa' : '#64748b'
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
    </svg>
  )
}
