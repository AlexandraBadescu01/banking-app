import { useState, useEffect, useRef } from 'react'

// ── Types ────────────────────────────────────────────────────────

interface AccountsPageProps {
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

const fmt = (n: number) =>
  Math.abs(n).toLocaleString('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('ro-RO', { day: 'numeric', month: 'short', year: 'numeric' })

const formatIban = (iban: string) =>
  iban.replace(/(.{4})/g, '$1 ').trim()

const authHeader = () => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${localStorage.getItem('token')}`,
})

// ── Transfer modal ───────────────────────────────────────────────

interface TransferModalProps {
  accounts: Account[]
  onClose: () => void
  onSuccess: () => void
}

function TransferModal({ accounts, onClose, onSuccess }: TransferModalProps) {
  const [fromId, setFromId] = useState<string>(String(accounts[0]?.id ?? ''))
  const [toId,   setToId]   = useState<string>(String(accounts[1]?.id ?? accounts[0]?.id ?? ''))
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fromAccount = accounts.find(a => String(a.id) === fromId)
  const amountNum = Number(amount)
  const canSubmit = fromId && toId && fromId !== toId && amountNum > 0 && !loading

  const handleSubmit = async () => {
    if (!canSubmit) return
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`${API}/api/transactions/transfer`, {
        method: 'POST',
        headers: authHeader(),
        body: JSON.stringify({
          fromAccountId: Number(fromId),
          toAccountId: Number(toId),
          amount: amountNum,
          description,
        }),
      })
      if (!res.ok) {
        setError(await res.text() || 'Eroare la procesarea transferului.')
        return
      }
      onSuccess()
    } catch {
      setError('Eroare de conexiune. Verificați că backend-ul rulează.')
    } finally {
      setLoading(false)
    }
  }

  const selectClass =
    'w-full bg-[#060d1f] border border-[#1e3a5f] rounded-xl px-4 py-3 text-slate-100 text-sm ' +
    'focus:outline-none focus:border-blue-500 transition-colors appearance-none cursor-pointer'
  const inputClass =
    'w-full bg-[#060d1f] border border-[#1e3a5f] rounded-xl px-4 py-3 text-slate-100 ' +
    'placeholder-slate-600 text-sm focus:outline-none focus:border-blue-500 transition-colors'
  const labelClass = 'block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5'

  const accountLabel = (a: Account) =>
    `${a.type === 'CURRENT' ? 'Cont Curent' : 'Cont Economii'} — ${formatIban(a.iban)}`

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="bg-[#0d1530] border border-[#1e3a5f] rounded-2xl w-full max-w-md p-6 shadow-2xl">

        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-base font-bold text-slate-100">Transfer între conturi</h2>
            <p className="text-xs text-slate-500 mt-0.5">Transfer instant între conturile tale</p>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-lg bg-[#1e3a5f] text-slate-400 hover:text-slate-200 transition-colors flex items-center justify-center text-sm"
          >
            ✕
          </button>
        </div>

        <div className="space-y-4">
          {/* From */}
          <div>
            <label className={labelClass}>Din contul</label>
            <div className="relative">
              <select
                className={selectClass}
                value={fromId}
                onChange={e => setFromId(e.target.value)}
              >
                {accounts.map(a => (
                  <option key={a.id} value={a.id} className="bg-[#0d1530]">
                    {accountLabel(a)}
                  </option>
                ))}
              </select>
              <svg className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </div>
            {fromAccount && (
              <p className="text-xs text-slate-500 mt-1.5 pl-1">
                Sold disponibil: <span className="text-slate-300 font-medium">{fmt(fromAccount.balance)} RON</span>
              </p>
            )}
          </div>

          {/* Swap arrow */}
          <div className="flex justify-center">
            <div className="w-8 h-8 rounded-full bg-[#1e3a5f] flex items-center justify-center">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19" />
                <polyline points="19 12 12 19 5 12" />
              </svg>
            </div>
          </div>

          {/* To */}
          <div>
            <label className={labelClass}>Către contul</label>
            <div className="relative">
              <select
                className={selectClass}
                value={toId}
                onChange={e => setToId(e.target.value)}
              >
                {accounts.map(a => (
                  <option key={a.id} value={a.id} className="bg-[#0d1530]">
                    {accountLabel(a)}
                  </option>
                ))}
              </select>
              <svg className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </div>
            {fromId === toId && toId !== '' && (
              <p className="text-xs text-red-400 mt-1.5 pl-1">Conturile sursă și destinație nu pot fi identice.</p>
            )}
          </div>

          {/* Amount */}
          <div>
            <label className={labelClass}>Sumă (RON)</label>
            <input
              className={inputClass}
              type="number"
              min="0.01"
              step="0.01"
              placeholder="0.00"
              value={amount}
              onChange={e => setAmount(e.target.value)}
            />
          </div>

          {/* Description */}
          <div>
            <label className={labelClass}>
              Descriere <span className="normal-case text-slate-600 font-normal">(opțional)</span>
            </label>
            <input
              className={inputClass}
              placeholder="ex: Economii pentru vacanță"
              value={description}
              onChange={e => setDescription(e.target.value)}
            />
          </div>

          {error && (
            <div className="px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
              {error}
            </div>
          )}

          <div className="flex gap-3 pt-1">
            <button
              onClick={onClose}
              disabled={loading}
              className="flex-1 py-3 rounded-xl border border-[#1e3a5f] text-slate-400 hover:text-slate-200 text-sm font-medium transition-colors disabled:opacity-50"
            >
              Anulează
            </button>
            <button
              onClick={handleSubmit}
              disabled={!canSubmit}
              className="flex-1 py-3 rounded-xl bg-blue-500 hover:bg-blue-400 disabled:bg-blue-500/30 disabled:cursor-not-allowed text-white font-semibold text-sm transition-colors"
            >
              {loading ? 'Se procesează...' : 'Confirmă transferul'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Main page ────────────────────────────────────────────────────

export default function AccountsPage({ user, onLogout, onNavigate }: AccountsPageProps) {
  const [collapsed, setCollapsed] = useState(false)
  const [accounts, setAccounts] = useState<Account[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [transferOpen, setTransferOpen] = useState(false)

  const txRef = useRef<HTMLElement>(null)

  const firstName = user?.firstName ?? 'Alexandra'
  const initial = firstName[0]?.toUpperCase() ?? 'A'

  const currentAccount = accounts.find(a => a.type === 'CURRENT') ?? null
  const savingsAccount = accounts.find(a => a.type === 'SAVINGS') ?? null
  const myAccountIds = new Set(accounts.map(a => a.id))

  // ── Data ────────────────────────────────────────────────────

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

  // ── Helpers ─────────────────────────────────────────────────

  const isOutgoing = (tx: Transaction) =>
    tx.fromAccount !== null && myAccountIds.has(tx.fromAccount.id)

  const txLabel = (tx: Transaction) =>
    tx.description?.trim() || (isOutgoing(tx) ? 'Transfer trimis' : 'Transfer primit')

  const txCounterIban = (tx: Transaction) => {
    if (isOutgoing(tx)) return tx.toAccount?.iban ?? '—'
    return tx.fromAccount?.iban ?? '—'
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
            const active = id === 'accounts'
            return (
              <button
                key={id}
                onClick={() => { if (id !== 'accounts') onNavigate?.(id) }}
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
            <h1 className="text-2xl font-bold text-slate-100">Conturile mele</h1>
            <p className="text-sm text-slate-500 mt-1">Gestionează conturile și tranzacțiile tale</p>
          </div>
          <button
            onClick={() => setTransferOpen(true)}
            disabled={accounts.length < 2}
            className="flex items-center gap-2 px-5 py-2.5 bg-blue-500 hover:bg-blue-400 disabled:bg-blue-500/30 disabled:cursor-not-allowed text-white font-semibold text-sm rounded-xl transition-colors shadow-lg shadow-blue-500/20"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
            Transfer între conturi
          </button>
        </div>

        {/* ── Account cards ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">

          {/* CURRENT account */}
          <div
            className="relative rounded-2xl p-7 overflow-hidden min-h-[220px] shadow-[0_20px_60px_rgba(59,130,246,0.2)]"
            style={{ background: 'linear-gradient(135deg, #1d4ed8 0%, #3b82f6 55%, #06b6d4 100%)' }}
          >
            <div className="absolute -top-10 -right-10 w-44 h-44 rounded-full bg-white/[0.06]" />
            <div className="absolute -bottom-8 right-14 w-28 h-28 rounded-full bg-white/[0.04]" />

            <div className="relative z-10 flex flex-col h-full justify-between gap-5">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs text-white/70 uppercase tracking-widest mb-1">Cont Curent</p>
                  {loading ? (
                    <div className="h-9 w-44 bg-white/10 rounded-lg animate-pulse" />
                  ) : (
                    <h2 className="text-3xl font-bold text-white">
                      {fmt(currentAccount?.balance ?? 0)}{' '}
                      <span className="text-lg font-medium">{currentAccount?.currency ?? 'RON'}</span>
                    </h2>
                  )}
                </div>
                <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
                    <line x1="1" y1="10" x2="23" y2="10" />
                  </svg>
                </div>
              </div>

              <div>
                <p className="text-[10px] uppercase tracking-widest text-white/50 mb-1">IBAN</p>
                {loading ? (
                  <div className="h-5 w-56 bg-white/10 rounded animate-pulse" />
                ) : (
                  <p className="text-sm text-white/85 tracking-widest font-mono">
                    {currentAccount ? formatIban(currentAccount.iban) : '—'}
                  </p>
                )}
              </div>

              <div className="flex justify-between items-center">
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-white/50">Titular</p>
                  <p className="text-sm font-semibold text-white mt-0.5">{firstName.toUpperCase()}</p>
                </div>
                <button
                  onClick={() => txRef.current?.scrollIntoView({ behavior: 'smooth' })}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-colors"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="17 4 21 4 21 8" />
                    <line x1="21" y1="4" x2="14" y2="11" />
                    <polyline points="7 20 3 20 3 16" />
                    <line x1="3" y1="20" x2="10" y2="13" />
                  </svg>
                  Vezi tranzacții
                </button>
              </div>
            </div>
          </div>

          {/* SAVINGS account */}
          <div className="bg-[#0a1628] border border-emerald-500/25 rounded-2xl p-7 min-h-[220px] flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-xs text-slate-500 uppercase tracking-widest mb-1">Cont Economii</p>
                {loading ? (
                  <div className="h-9 w-44 bg-[#1e3a5f] rounded-lg animate-pulse" />
                ) : (
                  <h2 className="text-3xl font-bold text-slate-100">
                    {fmt(savingsAccount?.balance ?? 0)}{' '}
                    <span className="text-lg font-medium text-slate-400">{savingsAccount?.currency ?? 'RON'}</span>
                  </h2>
                )}
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4ade80" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="1" x2="12" y2="23" />
                  <path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
                </svg>
              </div>
            </div>

            <div>
              <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-1">IBAN</p>
              {loading ? (
                <div className="h-5 w-56 bg-[#1e3a5f] rounded animate-pulse" />
              ) : (
                <p className="text-sm text-slate-400 tracking-widest font-mono">
                  {savingsAccount ? formatIban(savingsAccount.iban) : '—'}
                </p>
              )}
            </div>

            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <p className="text-sm text-slate-400">
                  Dobândă anuală:{' '}
                  <span className="text-emerald-400 font-semibold">2,00%</span>
                </p>
              </div>
              <button
                onClick={() => onNavigate?.('deposits')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 hover:bg-emerald-500/20 text-emerald-400 text-xs font-medium transition-colors"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                Deschide depozit
              </button>
            </div>
          </div>
        </div>

        {/* ── Transactions ── */}
        <section ref={txRef} className="bg-[#0a1628] border border-[#1e3a5f] rounded-2xl p-6">
          <div className="flex justify-between items-center mb-5">
            <h2 className="text-base font-semibold text-slate-100">Tranzacții recente</h2>
            {!loading && transactions.length > 0 && (
              <span className="text-xs text-slate-500">{transactions.length} tranzacții</span>
            )}
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="flex items-center gap-4 py-3 border-b border-[#1e3a5f] last:border-0 animate-pulse">
                  <div className="w-10 h-10 rounded-xl bg-[#1e3a5f] shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 w-36 bg-[#1e3a5f] rounded" />
                    <div className="h-3 w-52 bg-[#1e3a5f] rounded" />
                  </div>
                  <div className="space-y-2 text-right">
                    <div className="h-3.5 w-24 bg-[#1e3a5f] rounded" />
                    <div className="h-3 w-16 bg-[#1e3a5f] rounded ml-auto" />
                  </div>
                </div>
              ))}
            </div>
          ) : transactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-500">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#1e3a5f" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-3">
                <polyline points="17 4 21 4 21 8" />
                <line x1="21" y1="4" x2="14" y2="11" />
                <polyline points="7 20 3 20 3 16" />
                <line x1="3" y1="20" x2="10" y2="13" />
              </svg>
              <p className="text-sm font-medium">Nu există tranzacții recente</p>
            </div>
          ) : (
            <div className="divide-y divide-[#1e3a5f]">
              {transactions.map(tx => {
                const outgoing = isOutgoing(tx)
                const label    = txLabel(tx)
                const amount   = outgoing ? -tx.amount : tx.amount
                const iban     = txCounterIban(tx)

                return (
                  <div key={tx.id} className="flex items-center gap-4 py-3.5 first:pt-0 last:pb-0">
                    {/* Direction icon */}
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      outgoing ? 'bg-red-500/10' : 'bg-green-500/10'
                    }`}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                        stroke={outgoing ? '#f87171' : '#4ade80'}
                        strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        {outgoing
                          ? <><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></>
                          : <><line x1="17" y1="7" x2="7" y2="17"/><polyline points="17 17 7 17 7 7"/></>
                        }
                      </svg>
                    </div>

                    {/* Label + IBAN */}
                    <div className="flex-1 min-w-0">
                      <p className="text-[14px] font-semibold text-slate-100 truncate">{label}</p>
                      <p className="text-[12px] text-slate-500 font-mono truncate">
                        {outgoing ? 'Către' : 'De la'}: {formatIban(iban)}
                      </p>
                    </div>

                    {/* Amount + date + status */}
                    <div className="text-right shrink-0">
                      <p className={`text-[15px] font-bold ${amount > 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {amount > 0 ? '+' : '−'}{fmt(Math.abs(amount))} RON
                      </p>
                      <div className="flex items-center justify-end gap-1.5 mt-0.5">
                        <span className="text-[11px] text-slate-500">{formatDate(tx.createdAt)}</span>
                        <span className={`inline-block w-1.5 h-1.5 rounded-full ${
                          tx.status === 'COMPLETED' ? 'bg-green-400' : 'bg-slate-500'
                        }`} />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </main>

      {/* Transfer modal */}
      {transferOpen && accounts.length >= 2 && (
        <TransferModal
          accounts={accounts}
          onClose={() => setTransferOpen(false)}
          onSuccess={async () => {
            setTransferOpen(false)
            await loadData()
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
