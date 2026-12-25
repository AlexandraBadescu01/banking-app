import { useState, useEffect } from 'react'

// ── Types ────────────────────────────────────────────────────────

interface CardsPageProps {
  user?: { firstName: string; email: string }
  onLogout?: () => void
  onNavigate?: (page: string) => void
}

interface Account {
  id: number
  type: 'CURRENT' | 'SAVINGS'
  iban: string
}

interface Card {
  id: number
  account: Account
  maskedNumber: string
  expiryDate: string
  cardholderName: string
  type: 'VIRTUAL' | 'PHYSICAL'
  status: 'ACTIVE' | 'FROZEN' | 'CANCELLED'
  dailyLimit: number
  monthlyLimit: number
  createdAt: string
}

// ── Constants ────────────────────────────────────────────────────

const API = 'http://localhost:8080'

const NAV_ITEMS = [
  { id: 'dashboard',     label: 'Dashboard',  icon: HomeIcon },
  { id: 'accounts',     label: 'Conturi',     icon: WalletIcon },
  { id: 'deposits',     label: 'Depozite',    icon: DepositIcon },
  { id: 'transactions', label: 'Tranzacții',  icon: ArrowsIcon },
  { id: 'cards',        label: 'Carduri',     icon: CardIcon },
  { id: 'settings',     label: 'Setări',      icon: SettingsIcon },
]

// ── Helpers ──────────────────────────────────────────────────────

const authHeader = () => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${localStorage.getItem('token')}`,
})

const fmt = (n: number) =>
  Number(n).toLocaleString('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const formatExpiry = (date: string) => {
  const d = new Date(date)
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const year = String(d.getFullYear()).slice(-2)
  return `${month}/${year}`
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('ro-RO', { day: 'numeric', month: 'short', year: 'numeric' })

// ── Create card modal ─────────────────────────────────────────────

function CreateCardModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleCreate = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`${API}/api/cards/create`, {
        method: 'POST',
        headers: authHeader(),
      })
      if (!res.ok) {
        setError(await res.text() || 'Eroare la crearea cardului.')
        return
      }
      onSuccess()
    } catch {
      setError('Eroare de conexiune cu serverul.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="bg-[#0d1530] border border-[#1e3a5f] rounded-2xl w-full max-w-sm p-6 shadow-2xl">
        <div className="flex justify-between items-center mb-5">
          <div>
            <h2 className="text-base font-bold text-slate-100">Card virtual nou</h2>
            <p className="text-xs text-slate-500 mt-0.5">Asociat contului tău curent</p>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-lg bg-[#1e3a5f] text-slate-400 hover:text-slate-200 transition-colors flex items-center justify-center text-sm"
          >
            ✕
          </button>
        </div>

        {/* Preview card */}
        <div
          className="relative rounded-xl p-5 mb-5 overflow-hidden"
          style={{ background: 'linear-gradient(135deg, #1d4ed8 0%, #3b82f6 55%, #06b6d4 100%)' }}
        >
          <div className="absolute -top-6 -right-6 w-28 h-28 rounded-full bg-white/[0.06]" />
          <div className="absolute -bottom-4 right-10 w-20 h-20 rounded-full bg-white/[0.04]" />
          <div className="relative z-10 space-y-4">
            <div className="flex justify-between items-start">
              <ChipSvg />
              <span className="text-xs text-white/60 uppercase tracking-widest">Virtual</span>
            </div>
            <p className="text-white/80 tracking-[0.2em] text-sm font-mono">
              **** **** **** ????
            </p>
            <div className="flex justify-between items-end">
              <div>
                <p className="text-[9px] text-white/50 uppercase tracking-widest">Titular</p>
                <p className="text-xs text-white font-semibold uppercase tracking-wide">PRENUME NUME</p>
              </div>
              <div className="text-right">
                <p className="text-[9px] text-white/50 uppercase tracking-widest">Expiră</p>
                <p className="text-xs text-white/80 font-mono">MM/AA</p>
              </div>
            </div>
          </div>
        </div>

        <div className="text-sm text-slate-400 mb-5 space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400 text-[10px]">✓</span>
            <span>Limită zilnică: <span className="text-slate-200">1.000 RON</span></span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400 text-[10px]">✓</span>
            <span>Limită lunară: <span className="text-slate-200">5.000 RON</span></span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400 text-[10px]">✓</span>
            <span>Valabilitate: <span className="text-slate-200">3 ani</span></span>
          </div>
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
            disabled={loading}
            className="flex-1 py-3 rounded-xl bg-blue-500 hover:bg-blue-400 disabled:bg-blue-500/50 text-white font-semibold text-sm transition-colors"
          >
            {loading ? 'Se creează...' : 'Emite cardul'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Card visual component ─────────────────────────────────────────

function CardVisual({ card }: { card: Card }) {
  const isFrozen    = card.status === 'FROZEN'
  const isCancelled = card.status === 'CANCELLED'

  const gradient = isCancelled
    ? 'linear-gradient(135deg, #374151 0%, #1f2937 55%, #111827 100%)'
    : isFrozen
    ? 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 55%, #1e40af 100%)'
    : 'linear-gradient(135deg, #1d4ed8 0%, #3b82f6 55%, #06b6d4 100%)'

  return (
    <div
      className="relative rounded-2xl p-6 overflow-hidden min-h-[190px] flex flex-col justify-between shadow-[0_16px_40px_rgba(59,130,246,0.15)]"
      style={{ background: gradient }}
    >
      <div className="absolute -top-8 -right-8 w-40 h-40 rounded-full bg-white/[0.05]" />
      <div className="absolute -bottom-6 right-12 w-24 h-24 rounded-full bg-white/[0.04]" />

      {isFrozen && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" opacity="0.08">
            <line x1="12" y1="2" x2="12" y2="22" />
            <path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
          </svg>
        </div>
      )}

      <div className="relative z-10 flex justify-between items-start">
        <ChipSvg />
        <div className="flex items-center gap-2">
          <StatusBadge status={card.status} />
          <span className="text-[10px] text-white/50 uppercase tracking-widest">{card.type}</span>
        </div>
      </div>

      <div className="relative z-10 space-y-3 mt-4">
        <p className="text-white/80 tracking-[0.22em] text-base font-mono select-none">
          {card.maskedNumber}
        </p>
        <div className="flex justify-between items-end">
          <div>
            <p className="text-[9px] text-white/50 uppercase tracking-widest mb-0.5">Titular</p>
            <p className="text-sm text-white font-semibold tracking-wide">
              {card.cardholderName}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[9px] text-white/50 uppercase tracking-widest mb-0.5">Expiră</p>
            <p className="text-sm text-white/80 font-mono">{formatExpiry(card.expiryDate)}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

function StatusBadge({ status }: { status: Card['status'] }) {
  if (status === 'ACTIVE') {
    return (
      <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-500/20 border border-green-500/30 text-green-400 text-[10px] font-bold uppercase tracking-wider">
        <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
        Activ
      </span>
    )
  }
  if (status === 'FROZEN') {
    return (
      <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-400/20 border border-blue-400/30 text-blue-300 text-[10px] font-bold uppercase tracking-wider">
        <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
        Înghetat
      </span>
    )
  }
  return (
    <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-500/20 border border-red-500/30 text-red-400 text-[10px] font-bold uppercase tracking-wider">
      <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
      Anulat
    </span>
  )
}

function ChipSvg() {
  return (
    <svg width="38" height="28" viewBox="0 0 38 28" fill="none">
      <rect width="38" height="28" rx="4" fill="#fbbf24" fillOpacity="0.65" />
      <rect x="12" y="0"  width="14" height="28" fill="#f59e0b" fillOpacity="0.35" />
      <rect x="0"  y="9"  width="38" height="10" fill="#f59e0b" fillOpacity="0.35" />
      <rect x="12" y="9"  width="14" height="10" fill="#d97706" fillOpacity="0.55" />
      <line x1="19" y1="0" x2="19" y2="28" stroke="#d97706" strokeOpacity="0.3" strokeWidth="0.5" />
      <line x1="0" x2="38" y1="14" y2="14" stroke="#d97706" strokeOpacity="0.3" strokeWidth="0.5" />
    </svg>
  )
}

// ── Main page ─────────────────────────────────────────────────────

export default function CardsPage({ user, onLogout, onNavigate }: CardsPageProps) {
  const [collapsed, setCollapsed]     = useState(false)
  const [cards, setCards]             = useState<Card[]>([])
  const [loading, setLoading]         = useState(true)
  const [createOpen, setCreateOpen]   = useState(false)
  const [cancelConfirm, setCancelConfirm] = useState<number | null>(null)
  const [actionLoading, setActionLoading] = useState<number | null>(null)
  const [actionError, setActionError] = useState<Record<number, string>>({})

  // Limits state per card id
  const [limitsEdit, setLimitsEdit]   = useState<Record<number, { daily: string; monthly: string }>>({})
  const [limitsLoading, setLimitsLoading] = useState<number | null>(null)
  const [limitsError, setLimitsError] = useState<Record<number, string>>({})
  const [limitsSuccess, setLimitsSuccess] = useState<number | null>(null)

  const firstName = user?.firstName ?? 'Alexandra'
  const initial   = firstName[0]?.toUpperCase() ?? 'A'

  // ── Data ─────────────────────────────────────────────────────

  const loadCards = async () => {
    setLoading(true)
    try {
      const res = await fetch(`${API}/api/cards/my`, { headers: authHeader() })
      if (res.ok) {
        const data: Card[] = await res.json()
        setCards(data)
        // Pre-populate limits edit state
        const initial: Record<number, { daily: string; monthly: string }> = {}
        data.forEach(c => {
          initial[c.id] = {
            daily:   String(c.dailyLimit),
            monthly: String(c.monthlyLimit),
          }
        })
        setLimitsEdit(initial)
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadCards() }, [])

  // ── Actions ──────────────────────────────────────────────────

  const doAction = async (id: number, endpoint: string) => {
    setActionLoading(id)
    setActionError(prev => ({ ...prev, [id]: '' }))
    try {
      const res = await fetch(`${API}/api/cards/${id}/${endpoint}`, {
        method: 'POST',
        headers: authHeader(),
      })
      if (!res.ok) {
        const msg = await res.text()
        setActionError(prev => ({ ...prev, [id]: msg || 'Eroare la procesare.' }))
        return
      }
      setCancelConfirm(null)
      await loadCards()
    } catch {
      setActionError(prev => ({ ...prev, [id]: 'Eroare de conexiune.' }))
    } finally {
      setActionLoading(null)
    }
  }

  const handleUpdateLimits = async (id: number) => {
    const edit = limitsEdit[id]
    if (!edit) return
    setLimitsLoading(id)
    setLimitsError(prev => ({ ...prev, [id]: '' }))
    setLimitsSuccess(null)
    try {
      const res = await fetch(`${API}/api/cards/${id}/limits`, {
        method: 'PUT',
        headers: authHeader(),
        body: JSON.stringify({
          dailyLimit:   Number(edit.daily),
          monthlyLimit: Number(edit.monthly),
        }),
      })
      if (!res.ok) {
        const msg = await res.text()
        setLimitsError(prev => ({ ...prev, [id]: msg || 'Eroare la actualizare.' }))
        return
      }
      setLimitsSuccess(id)
      setTimeout(() => setLimitsSuccess(null), 3000)
      await loadCards()
    } catch {
      setLimitsError(prev => ({ ...prev, [id]: 'Eroare de conexiune.' }))
    } finally {
      setLimitsLoading(null)
    }
  }

  // ── Derived ──────────────────────────────────────────────────

  const activeCards    = cards.filter(c => c.status === 'ACTIVE')
  const frozenCards    = cards.filter(c => c.status === 'FROZEN')
  const cancelledCards = cards.filter(c => c.status === 'CANCELLED')

  const inputClass =
    'w-full bg-[#060d1f] border border-[#1e3a5f] rounded-xl px-3 py-2.5 text-slate-100 ' +
    'placeholder-slate-600 text-sm focus:outline-none focus:border-blue-500 transition-colors'

  return (
    <div
      className="flex min-h-screen bg-[#060d1f] text-slate-200"
      style={{ fontFamily: 'Inter, system-ui, sans-serif' }}
    >
      {/* ── Sidebar ─────────────────────────────────────────── */}
      <aside
        className={`relative flex flex-col bg-[#0a1628] border-r border-[#1e3a5f] transition-all duration-200 shrink-0 z-10 ${
          collapsed ? 'w-[72px]' : 'w-60'
        }`}
      >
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

        <nav className="flex-1 flex flex-col gap-1 px-3 py-4">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = id === 'cards'
            return (
              <button
                key={id}
                onClick={() => { if (id !== 'cards') onNavigate?.(id) }}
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

      {/* ── Main ────────────────────────────────────────────── */}
      <main className="flex-1 overflow-y-auto px-7 py-8">

        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-100">Cardurile mele</h1>
            <p className="text-sm text-slate-500 mt-1">Gestionează cardurile și limitele tale bancare</p>
          </div>
          <button
            onClick={() => setCreateOpen(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-blue-500 hover:bg-blue-400 text-white font-semibold text-sm rounded-xl transition-colors shadow-lg shadow-blue-500/20"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Card nou
          </button>
        </div>

        {/* ── Stats ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            {
              label: 'Total carduri',
              value: loading ? '—' : String(cards.length),
              sub: 'emise',
              valueClass: 'text-slate-100',
              icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
                  <line x1="1" y1="10" x2="23" y2="10" />
                </svg>
              ),
            },
            {
              label: 'Carduri active',
              value: loading ? '—' : String(activeCards.length),
              sub: 'funcționale',
              valueClass: 'text-green-400',
              icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4ade80" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              ),
            },
            {
              label: 'Înghetate',
              value: loading ? '—' : String(frozenCards.length),
              sub: 'blocate temporar',
              valueClass: 'text-blue-300',
              icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#93c5fd" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="2" x2="12" y2="22" />
                  <path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
                </svg>
              ),
            },
            {
              label: 'Anulate',
              value: loading ? '—' : String(cancelledCards.length),
              sub: 'inactive',
              valueClass: 'text-slate-400',
              icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="15" y1="9" x2="9" y2="15" />
                  <line x1="9" y1="9" x2="15" y2="15" />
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

        {/* ── Cards grid ── */}
        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {[1, 2].map(i => (
              <div key={i} className="animate-pulse space-y-4">
                <div className="rounded-2xl h-[190px] bg-[#0a1628] border border-[#1e3a5f]" />
                <div className="bg-[#0a1628] border border-[#1e3a5f] rounded-2xl p-5 space-y-3">
                  <div className="h-4 w-32 bg-[#1e3a5f] rounded" />
                  <div className="h-10 w-full bg-[#1e3a5f] rounded-xl" />
                  <div className="h-10 w-full bg-[#1e3a5f] rounded-xl" />
                </div>
              </div>
            ))}
          </div>
        ) : cards.length === 0 ? (
          <div className="bg-[#0a1628] border border-[#1e3a5f] border-dashed rounded-2xl py-20 flex flex-col items-center justify-center text-slate-500">
            <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="#1e3a5f" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-4">
              <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
              <line x1="1" y1="10" x2="23" y2="10" />
            </svg>
            <p className="text-base font-medium text-slate-400">Nu aveți carduri emise</p>
            <p className="text-sm mt-1 mb-5">Emiteți primul card virtual gratuit</p>
            <button
              onClick={() => setCreateOpen(true)}
              className="px-5 py-2.5 bg-blue-500 hover:bg-blue-400 text-white text-sm font-semibold rounded-xl transition-colors"
            >
              Emite primul card
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {cards.map(card => {
              const isCancelled  = card.status === 'CANCELLED'
              const isFrozen     = card.status === 'FROZEN'
              const isActioning  = actionLoading === card.id
              const isConfirming = cancelConfirm === card.id
              const cardError    = actionError[card.id]
              const edit         = limitsEdit[card.id] ?? { daily: String(card.dailyLimit), monthly: String(card.monthlyLimit) }

              return (
                <div key={card.id} className="flex flex-col gap-4">

                  {/* Visual card */}
                  <CardVisual card={card} />

                  {/* Info + actions panel */}
                  <div className="bg-[#0a1628] border border-[#1e3a5f] rounded-2xl p-5 space-y-4">

                    {/* Meta info */}
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>Emis: {formatDate(card.createdAt)}</span>
                      <span className="font-mono text-slate-400">{card.account.iban.slice(-8)}</span>
                    </div>

                    {/* Error banner */}
                    {cardError && (
                      <div className="px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
                        {cardError}
                      </div>
                    )}

                    {/* Action buttons */}
                    {!isCancelled && (
                      <div className="flex gap-2">
                        {isFrozen ? (
                          <button
                            onClick={() => doAction(card.id, 'unfreeze')}
                            disabled={isActioning}
                            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-300 hover:bg-blue-500/20 text-xs font-semibold transition-colors disabled:opacity-50"
                          >
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="23 7 23 1 17 1" /><line x1="23" y1="1" x2="16" y2="8" />
                              <polyline points="1 17 1 23 7 23" /><line x1="1" y1="23" x2="8" y2="16" />
                            </svg>
                            {isActioning ? '...' : 'Deblochează'}
                          </button>
                        ) : (
                          <button
                            onClick={() => doAction(card.id, 'freeze')}
                            disabled={isActioning}
                            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#060d1f] border border-[#1e3a5f] text-slate-400 hover:border-blue-500/40 hover:text-slate-200 text-xs font-semibold transition-colors disabled:opacity-50"
                          >
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <line x1="12" y1="2" x2="12" y2="22" />
                              <path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
                            </svg>
                            {isActioning ? '...' : 'Îngheață'}
                          </button>
                        )}

                        {/* Cancel button / confirm flow */}
                        {isConfirming ? (
                          <div className="flex gap-1.5 flex-1">
                            <button
                              onClick={() => setCancelConfirm(null)}
                              disabled={isActioning}
                              className="flex-1 py-2.5 rounded-xl border border-[#1e3a5f] text-slate-500 hover:text-slate-300 text-xs font-medium transition-colors"
                            >
                              Nu
                            </button>
                            <button
                              onClick={() => doAction(card.id, 'cancel')}
                              disabled={isActioning}
                              className="flex-1 py-2.5 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400 hover:bg-red-500/25 text-xs font-semibold transition-colors disabled:opacity-50"
                            >
                              {isActioning ? '...' : 'Confirmă'}
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => { setCancelConfirm(card.id); setActionError(prev => ({ ...prev, [card.id]: '' })) }}
                            disabled={isActioning}
                            className="flex-1 py-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 text-xs font-semibold transition-colors disabled:opacity-50"
                          >
                            Anulează cardul
                          </button>
                        )}
                      </div>
                    )}

                    {/* ── Limits section ── */}
                    {!isCancelled && (
                      <div className="border-t border-[#1e3a5f] pt-4 space-y-3">
                        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Limite card</p>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[11px] text-slate-500 mb-1">Zilnică (RON)</label>
                            <input
                              type="number"
                              min="1"
                              step="1"
                              className={inputClass}
                              value={edit.daily}
                              onChange={e =>
                                setLimitsEdit(prev => ({
                                  ...prev,
                                  [card.id]: { ...prev[card.id], daily: e.target.value },
                                }))
                              }
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-500 mb-1">Lunară (RON)</label>
                            <input
                              type="number"
                              min="1"
                              step="1"
                              className={inputClass}
                              value={edit.monthly}
                              onChange={e =>
                                setLimitsEdit(prev => ({
                                  ...prev,
                                  [card.id]: { ...prev[card.id], monthly: e.target.value },
                                }))
                              }
                            />
                          </div>
                        </div>

                        {limitsError[card.id] && (
                          <p className="text-xs text-red-400">{limitsError[card.id]}</p>
                        )}
                        {limitsSuccess === card.id && (
                          <p className="text-xs text-green-400">Limitele au fost actualizate!</p>
                        )}

                        <button
                          onClick={() => handleUpdateLimits(card.id)}
                          disabled={limitsLoading === card.id}
                          className="w-full py-2.5 rounded-xl border border-blue-500/30 bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 text-xs font-semibold transition-colors disabled:opacity-50"
                        >
                          {limitsLoading === card.id ? 'Se salvează...' : 'Salvează limitele'}
                        </button>

                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <div className="text-center">
                            <p className="text-[10px] text-slate-600 uppercase tracking-wider">Limită zilnică actuală</p>
                            <p className="text-sm font-bold text-slate-300 mt-0.5">{fmt(card.dailyLimit)} RON</p>
                          </div>
                          <div className="text-center">
                            <p className="text-[10px] text-slate-600 uppercase tracking-wider">Limită lunară actuală</p>
                            <p className="text-sm font-bold text-slate-300 mt-0.5">{fmt(card.monthlyLimit)} RON</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {isCancelled && (
                      <p className="text-xs text-slate-600 text-center py-2">
                        Acest card a fost anulat și nu mai poate fi utilizat.
                      </p>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>

      {createOpen && (
        <CreateCardModal
          onClose={() => setCreateOpen(false)}
          onSuccess={async () => {
            setCreateOpen(false)
            await loadCards()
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
