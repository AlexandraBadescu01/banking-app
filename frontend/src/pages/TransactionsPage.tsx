import { useState, useEffect } from 'react'

// ── Types ────────────────────────────────────────────────────────

interface TransactionsPageProps {
  user?: { firstName: string; email: string }
  onLogout?: () => void
  onNavigate?: (page: string) => void
}

interface Account {
  id: number
  type: 'CURRENT' | 'SAVINGS'
  iban: string
  balance: number
  currency: string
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

type Filter = 'all' | 'incoming' | 'outgoing' | 'transfer'

// ── Constants ────────────────────────────────────────────────────

const API = 'http://localhost:8080'

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all',      label: 'Toate' },
  { id: 'incoming', label: 'Intrări' },
  { id: 'outgoing', label: 'Ieșiri' },
  { id: 'transfer', label: 'Transferuri' },
]

const NAV_ITEMS = [
  { id: 'dashboard',     label: 'Dashboard',  icon: HomeIcon },
  { id: 'accounts',     label: 'Conturi',     icon: WalletIcon },
  { id: 'deposits',     label: 'Depozite',    icon: DepositIcon },
  { id: 'transactions', label: 'Tranzacții',  icon: ArrowsIcon },
  { id: 'cards',        label: 'Carduri',     icon: CardIcon },
  { id: 'settings',     label: 'Setări',      icon: SettingsIcon },
]

// ── Helpers ──────────────────────────────────────────────────────

const fmt = (n: number) =>
  Math.abs(n).toLocaleString('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('ro-RO', { day: 'numeric', month: 'short', year: 'numeric' })

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit' })

const formatIban = (iban: string) =>
  iban.replace(/(.{4})/g, '$1 ').trim()

const authHeader = () => ({
  Authorization: `Bearer ${localStorage.getItem('token')}`,
})

// ── Main page ────────────────────────────────────────────────────

export default function TransactionsPage({ user, onLogout, onNavigate }: TransactionsPageProps) {
  const [collapsed, setCollapsed]     = useState(false)
  const [accounts, setAccounts]       = useState<Account[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading]         = useState(true)
  const [filter, setFilter]           = useState<Filter>('all')

  const firstName = user?.firstName ?? 'Alexandra'
  const initial   = firstName[0]?.toUpperCase() ?? 'A'

  // Use the CURRENT account as reference for incoming/outgoing direction
  const refAccount = accounts.find(a => a.type === 'CURRENT') ?? accounts[0] ?? null

  // ── Data ─────────────────────────────────────────────────────

  const loadData = async () => {
    setLoading(true)
    try {
      const [accRes, txRes] = await Promise.all([
        fetch(`${API}/api/accounts/my`,         { headers: authHeader() }),
        fetch(`${API}/api/transactions/history`, { headers: authHeader() }),
      ])
      if (accRes.ok) setAccounts(await accRes.json())
      if (txRes.ok)  setTransactions(await txRes.json())
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [])

  // ── Transaction classification (relative to CURRENT account) ──

  const classify = (tx: Transaction) => {
    if (!refAccount) return 'internal' as const
    if (tx.toAccount?.id === refAccount.id)   return 'incoming' as const
    if (tx.fromAccount?.id === refAccount.id) return 'outgoing' as const
    return 'internal' as const
  }

  // ── Filtering ────────────────────────────────────────────────

  const filtered = transactions.filter(tx => {
    if (filter === 'all')      return true
    if (filter === 'transfer') return tx.type === 'TRANSFER'
    const cls = classify(tx)
    if (filter === 'incoming') return cls === 'incoming'
    if (filter === 'outgoing') return cls === 'outgoing'
    return true
  })

  // ── Summary (relative to CURRENT account) ───────────────────

  const totalIn = transactions
    .filter(tx => tx.toAccount?.id === refAccount?.id)
    .reduce((s, tx) => s + tx.amount, 0)

  const totalOut = transactions
    .filter(tx => tx.fromAccount?.id === refAccount?.id)
    .reduce((s, tx) => s + tx.amount, 0)

  const netBalance = totalIn - totalOut

  // ── Row helpers ──────────────────────────────────────────────

  const txLabel = (tx: Transaction) => {
    const cls = classify(tx)
    if (tx.description?.trim()) return tx.description.trim()
    if (cls === 'incoming') return 'Transfer primit'
    if (cls === 'outgoing') return 'Transfer trimis'
    return 'Transfer intern'
  }

  const txCounterIban = (tx: Transaction) => {
    const cls = classify(tx)
    if (cls === 'incoming') return tx.fromAccount?.iban ?? '—'
    if (cls === 'outgoing') return tx.toAccount?.iban ?? '—'
    // internal: show both
    return `${tx.fromAccount?.iban ?? '—'} → ${tx.toAccount?.iban ?? '—'}`
  }

  const txCounterLabel = (tx: Transaction) => {
    const cls = classify(tx)
    if (cls === 'incoming') return 'De la'
    if (cls === 'outgoing') return 'Către'
    return 'Ruta'
  }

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
            const active = id === 'transactions'
            return (
              <button
                key={id}
                onClick={() => { if (id !== 'transactions') onNavigate?.(id) }}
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
        <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-100">Tranzacții</h1>
            <p className="text-sm text-slate-500 mt-1">
              {loading ? 'Se încarcă...' : `${transactions.length} tranzacții totale`}
            </p>
          </div>

          {/* Filter pills */}
          <div className="flex items-center gap-2 bg-[#0a1628] border border-[#1e3a5f] rounded-xl p-1">
            {FILTERS.map(f => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                  filter === f.id
                    ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/20'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {f.label}
                {!loading && f.id !== 'all' && (
                  <span className={`ml-1.5 text-xs ${filter === f.id ? 'text-blue-200' : 'text-slate-600'}`}>
                    {transactions.filter(tx => {
                      if (f.id === 'transfer') return tx.type === 'TRANSFER'
                      const cls = classify(tx)
                      return cls === f.id
                    }).length}
                  </span>
                )}
                {!loading && f.id === 'all' && (
                  <span className={`ml-1.5 text-xs ${filter === f.id ? 'text-blue-200' : 'text-slate-600'}`}>
                    {transactions.length}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* ── Summary cards ── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">

          {/* Total intrări */}
          <div className="bg-[#0a1628] border border-[#1e3a5f] rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs text-slate-500 uppercase tracking-wider">Total intrări</p>
              <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#4ade80" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="19" x2="12" y2="5" />
                  <polyline points="5 12 12 5 19 12" />
                </svg>
              </div>
            </div>
            {loading ? (
              <div className="h-7 w-36 bg-[#1e3a5f] rounded animate-pulse" />
            ) : (
              <p className="text-xl font-bold text-green-400">+{fmt(totalIn)} RON</p>
            )}
            <p className="text-xs text-slate-600 mt-1">
              {transactions.filter(tx => tx.toAccount?.id === refAccount?.id).length} tranzacții
            </p>
          </div>

          {/* Total ieșiri */}
          <div className="bg-[#0a1628] border border-[#1e3a5f] rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs text-slate-500 uppercase tracking-wider">Total ieșiri</p>
              <div className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#f87171" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <polyline points="19 12 12 19 5 12" />
                </svg>
              </div>
            </div>
            {loading ? (
              <div className="h-7 w-36 bg-[#1e3a5f] rounded animate-pulse" />
            ) : (
              <p className="text-xl font-bold text-red-400">−{fmt(totalOut)} RON</p>
            )}
            <p className="text-xs text-slate-600 mt-1">
              {transactions.filter(tx => tx.fromAccount?.id === refAccount?.id).length} tranzacții
            </p>
          </div>

          {/* Sold net */}
          <div className="bg-[#0a1628] border border-[#1e3a5f] rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs text-slate-500 uppercase tracking-wider">Sold net</p>
              <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="1" x2="12" y2="23" />
                  <path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
                </svg>
              </div>
            </div>
            {loading ? (
              <div className="h-7 w-36 bg-[#1e3a5f] rounded animate-pulse" />
            ) : (
              <p className={`text-xl font-bold ${netBalance >= 0 ? 'text-blue-400' : 'text-red-400'}`}>
                {netBalance >= 0 ? '+' : '−'}{fmt(Math.abs(netBalance))} RON
              </p>
            )}
            <p className="text-xs text-slate-600 mt-1">
              {refAccount ? `Față de ${refAccount.type === 'CURRENT' ? 'cont curent' : 'cont economii'}` : 'Sold total'}
            </p>
          </div>
        </div>

        {/* ── Transaction list ── */}
        <div className="bg-[#0a1628] border border-[#1e3a5f] rounded-2xl overflow-hidden">

          {/* List header */}
          <div className="hidden md:grid grid-cols-[2fr_2fr_1fr_auto] gap-4 px-6 py-3 border-b border-[#1e3a5f] bg-[#060d1f]/40">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Detalii</span>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Ruta</span>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Sumă</span>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Status</span>
          </div>

          {/* Rows */}
          {loading ? (
            <div className="divide-y divide-[#1e3a5f]">
              {[1, 2, 3, 4, 5].map(i => (
                <div key={i} className="flex items-center gap-4 px-6 py-4 animate-pulse">
                  <div className="w-10 h-10 rounded-xl bg-[#1e3a5f] shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 w-40 bg-[#1e3a5f] rounded" />
                    <div className="h-3 w-64 bg-[#1e3a5f] rounded" />
                  </div>
                  <div className="space-y-2 text-right">
                    <div className="h-3.5 w-28 bg-[#1e3a5f] rounded" />
                    <div className="h-3 w-16 bg-[#1e3a5f] rounded ml-auto" />
                  </div>
                </div>
              ))}
            </div>

          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-slate-500">
              <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#1e3a5f" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-3">
                <polyline points="17 4 21 4 21 8" />
                <line x1="21" y1="4" x2="14" y2="11" />
                <polyline points="7 20 3 20 3 16" />
                <line x1="3" y1="20" x2="10" y2="13" />
              </svg>
              <p className="text-sm font-medium">Nu există tranzacții</p>
              <p className="text-xs mt-1">
                {filter === 'all'
                  ? 'Nu ați efectuat nicio tranzacție.'
                  : 'Nicio tranzacție pentru filtrul selectat.'}
              </p>
            </div>

          ) : (
            <div className="divide-y divide-[#1e3a5f]">
              {filtered.map(tx => {
                const cls        = classify(tx)
                const label      = txLabel(tx)
                const counterIban = txCounterIban(tx)
                const counterLbl = txCounterLabel(tx)
                const isIn       = cls === 'incoming'
                const isOut      = cls === 'outgoing'

                const amountColor = isIn ? 'text-green-400' : isOut ? 'text-red-400' : 'text-blue-400'
                const amountSign  = isIn ? '+' : isOut ? '−' : ''
                const iconBg      = isIn ? 'bg-green-500/10' : isOut ? 'bg-red-500/10' : 'bg-blue-500/10'
                const iconStroke  = isIn ? '#4ade80' : isOut ? '#f87171' : '#60a5fa'

                return (
                  <div
                    key={tx.id}
                    className="flex flex-wrap md:grid md:grid-cols-[2fr_2fr_1fr_auto] gap-4 items-center px-6 py-4 hover:bg-white/[0.02] transition-colors"
                  >
                    {/* Details col */}
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
                        {isIn ? (
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={iconStroke} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="17" y1="7" x2="7" y2="17"/><polyline points="17 17 7 17 7 7"/>
                          </svg>
                        ) : isOut ? (
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={iconStroke} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/>
                          </svg>
                        ) : (
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={iconStroke} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="17 4 21 4 21 8"/>
                            <line x1="21" y1="4" x2="14" y2="11"/>
                            <polyline points="7 20 3 20 3 16"/>
                            <line x1="3" y1="20" x2="10" y2="13"/>
                          </svg>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[14px] font-semibold text-slate-100 truncate">{label}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {formatDate(tx.createdAt)} · {formatTime(tx.createdAt)}
                        </p>
                      </div>
                    </div>

                    {/* Route col */}
                    <div className="min-w-0 pl-13 md:pl-0">
                      <p className="text-[11px] text-slate-600 uppercase tracking-wider mb-0.5">{counterLbl}</p>
                      <p className="text-[12px] text-slate-400 font-mono truncate">
                        {cls === 'internal'
                          ? `${formatIban(tx.fromAccount?.iban ?? '')} → ${formatIban(tx.toAccount?.iban ?? '')}`
                          : formatIban(counterIban)
                        }
                      </p>
                    </div>

                    {/* Amount col */}
                    <div className="text-right">
                      <p className={`text-[15px] font-bold ${amountColor}`}>
                        {amountSign}{fmt(tx.amount)} RON
                      </p>
                      <p className="text-[11px] text-slate-600 mt-0.5 uppercase tracking-wider">
                        {tx.type}
                      </p>
                    </div>

                    {/* Status col */}
                    <div className="flex items-center justify-end">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                        tx.status === 'COMPLETED'
                          ? 'bg-green-500/10 text-green-400'
                          : 'bg-slate-500/10 text-slate-400'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${
                          tx.status === 'COMPLETED' ? 'bg-green-400' : 'bg-slate-400'
                        }`} />
                        {tx.status === 'COMPLETED' ? 'Finalizat' : tx.status}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Footer */}
          {!loading && filtered.length > 0 && (
            <div className="px-6 py-3 border-t border-[#1e3a5f] bg-[#060d1f]/30 flex justify-between items-center">
              <p className="text-xs text-slate-600">
                {filtered.length} din {transactions.length} tranzacții
              </p>
              <p className="text-xs text-slate-600">
                Afișate toate rezultatele
              </p>
            </div>
          )}
        </div>
      </main>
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
