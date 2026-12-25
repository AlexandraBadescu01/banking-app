import { useState, useEffect } from 'react'

// ── Types ────────────────────────────────────────────────────────

interface SettingsPageProps {
  user?: { firstName: string; email: string }
  onLogout?: () => void
  onNavigate?: (page: string) => void
}

interface Profile {
  firstName: string
  lastName: string
  email: string
  phone: string
}

// ── Constants ────────────────────────────────────────────────────

const API = 'http://localhost:8080'

const ROUND_UP_MULTIPLES = [1, 5, 10]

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

// ── Toggle component ─────────────────────────────────────────────

function Toggle({
  checked,
  onChange,
  disabled = false,
}: {
  checked: boolean
  onChange?: (v: boolean) => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      onClick={() => !disabled && onChange?.(!checked)}
      className={`relative inline-flex w-11 h-6 rounded-full transition-colors duration-200 focus:outline-none shrink-0 ${
        checked ? 'bg-blue-500' : 'bg-[#1e3a5f]'
      } ${disabled ? 'cursor-default opacity-75' : 'cursor-pointer'}`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200 ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  )
}

// ── Main page ─────────────────────────────────────────────────────

export default function SettingsPage({ user, onLogout, onNavigate }: SettingsPageProps) {
  const [collapsed, setCollapsed] = useState(false)

  // ── Profile section state ─────────────────────────────────────
  const [profile, setProfile] = useState<Profile>({
    firstName: '',
    lastName:  '',
    email:     '',
    phone:     '',
  })
  const [profileLoading, setProfileLoading]   = useState(true)
  const [profileSaving,  setProfileSaving]    = useState(false)
  const [profileSuccess, setProfileSuccess]   = useState(false)
  const [profileError,   setProfileError]     = useState<string | null>(null)

  // ── Password section state ────────────────────────────────────
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword,     setNewPassword]     = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [pwdSaving,  setPwdSaving]   = useState(false)
  const [pwdSuccess, setPwdSuccess]  = useState(false)
  const [pwdError,   setPwdError]    = useState<string | null>(null)

  // ── Preferences state ─────────────────────────────────────────
  const [emailNotif, setEmailNotif] = useState(true)

  // ── Smart savings state ───────────────────────────────────────
  const [roundUpEnabled,  setRoundUpEnabled]  = useState(false)
  const [roundUpMultiple, setRoundUpMultiple] = useState(1)
  const [roundUpReady,    setRoundUpReady]    = useState(false)
  const [roundUpSaving,   setRoundUpSaving]   = useState(false)
  const [roundUpError,    setRoundUpError]    = useState<string | null>(null)

  const firstName = profile.firstName || user?.firstName || 'A'
  const lastName  = profile.lastName  || ''
  const initial   = (firstName[0] ?? 'A').toUpperCase() + (lastName[0] ?? '').toUpperCase()
  const sidebarInitial = (user?.firstName?.[0] ?? 'A').toUpperCase()

  // ── Load profile ─────────────────────────────────────────────

  useEffect(() => {
    const load = async () => {
      setProfileLoading(true)
      try {
        const res = await fetch(`${API}/api/users/profile`, { headers: authHeader() })
        if (res.ok) {
          const data = await res.json()
          setProfile({
            firstName: data.firstName ?? '',
            lastName:  data.lastName  ?? '',
            email:     data.email     ?? user?.email ?? '',
            phone:     data.phone     ?? '',
          })
        }
      } finally {
        setProfileLoading(false)
      }
    }
    load()
  }, [])

  // ── Smart savings (rotunjire) ────────────────────────────────

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${API}/api/savings/round-up`, { headers: authHeader() })
        if (!res.ok) {
          setRoundUpError('Setarea de rotunjire nu a putut fi încărcată.')
          return
        }
        const data = await res.json()
        setRoundUpEnabled(data.enabled)
        if (data.multiple) setRoundUpMultiple(data.multiple)
        setRoundUpReady(true)
      } catch {
        setRoundUpError('Eroare de conexiune cu serverul.')
      }
    }
    load()
  }, [])

  const saveRoundUp = async (enabled: boolean, multiple: number) => {
    setRoundUpSaving(true)
    setRoundUpError(null)
    try {
      const res = await fetch(`${API}/api/savings/round-up`, {
        method: 'PUT',
        headers: authHeader(),
        body: JSON.stringify({ enabled, multiple }),
      })
      if (!res.ok) {
        setRoundUpError(await res.text() || 'Eroare la salvarea setării.')
        return
      }
      setRoundUpEnabled(enabled)
      setRoundUpMultiple(multiple)
    } catch {
      setRoundUpError('Eroare de conexiune cu serverul.')
    } finally {
      setRoundUpSaving(false)
    }
  }

  // ── Save profile ─────────────────────────────────────────────

  const handleSaveProfile = async () => {
    setProfileSaving(true)
    setProfileError(null)
    setProfileSuccess(false)
    try {
      const res = await fetch(`${API}/api/users/profile`, {
        method: 'PUT',
        headers: authHeader(),
        body: JSON.stringify({
          firstName: profile.firstName,
          lastName:  profile.lastName,
          phone:     profile.phone,
        }),
      })
      if (!res.ok) {
        setProfileError(await res.text() || 'Eroare la salvarea profilului.')
        return
      }
      setProfileSuccess(true)
      setTimeout(() => setProfileSuccess(false), 3500)
    } catch {
      setProfileError('Eroare de conexiune cu serverul.')
    } finally {
      setProfileSaving(false)
    }
  }

  // ── Change password ──────────────────────────────────────────

  const handleChangePassword = async () => {
    setPwdError(null)
    setPwdSuccess(false)

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPwdError('Completează toate câmpurile.')
      return
    }
    if (newPassword !== confirmPassword) {
      setPwdError('Parola nouă nu coincide cu confirmarea.')
      return
    }
    if (newPassword.length < 6) {
      setPwdError('Parola nouă trebuie să aibă cel puțin 6 caractere.')
      return
    }

    setPwdSaving(true)
    try {
      const res = await fetch(`${API}/api/users/change-password`, {
        method: 'PUT',
        headers: authHeader(),
        body: JSON.stringify({ currentPassword, newPassword }),
      })
      if (!res.ok) {
        setPwdError(await res.text() || 'Eroare la schimbarea parolei.')
        return
      }
      setPwdSuccess(true)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setTimeout(() => setPwdSuccess(false), 3500)
    } catch {
      setPwdError('Eroare de conexiune cu serverul.')
    } finally {
      setPwdSaving(false)
    }
  }

  // ── Shared styles ────────────────────────────────────────────

  const inputClass =
    'w-full bg-[#060d1f] border border-[#1e3a5f] rounded-xl px-4 py-3 text-slate-100 ' +
    'placeholder-slate-600 text-sm focus:outline-none focus:border-blue-500 transition-colors'
  const disabledInputClass =
    'w-full bg-[#060d1f]/60 border border-[#1e3a5f]/50 rounded-xl px-4 py-3 text-slate-500 ' +
    'text-sm cursor-not-allowed'
  const labelClass =
    'block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5'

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
            const active = id === 'settings'
            return (
              <button
                key={id}
                onClick={() => { if (id !== 'settings') onNavigate?.(id) }}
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
              {sidebarInitial}
            </div>
            {!collapsed && (
              <div className="overflow-hidden">
                <p className="text-[13px] font-semibold text-slate-100 truncate">
                  {user?.firstName ?? 'Utilizator'}
                </p>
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
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-100">Setări</h1>
          <p className="text-sm text-slate-500 mt-1">Gestionează profilul și preferințele contului tău</p>
        </div>

        <div className="max-w-2xl space-y-6">

          {/* ── 1. Informații personale ── */}
          <div className="bg-[#0a1628] border border-[#1e3a5f] rounded-2xl p-6">
            <h2 className="text-base font-semibold text-slate-100 mb-5">Informații personale</h2>

            {profileLoading ? (
              <div className="space-y-4 animate-pulse">
                <div className="flex items-center gap-5">
                  <div className="w-16 h-16 rounded-full bg-[#1e3a5f] shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-40 bg-[#1e3a5f] rounded" />
                    <div className="h-3 w-56 bg-[#1e3a5f] rounded" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {[1, 2, 3, 4].map(i => (
                    <div key={i} className="space-y-1.5">
                      <div className="h-3 w-16 bg-[#1e3a5f] rounded" />
                      <div className="h-11 w-full bg-[#1e3a5f] rounded-xl" />
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {/* Avatar + info */}
                <div className="flex items-center gap-5 mb-6">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white font-bold text-xl shrink-0 shadow-lg shadow-blue-500/30">
                    {initial || 'NU'}
                  </div>
                  <div>
                    <p className="text-base font-semibold text-slate-100">
                      {profile.firstName} {profile.lastName}
                    </p>
                    <p className="text-sm text-slate-500">{profile.email}</p>
                  </div>
                </div>

                {/* Form */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
                  <div>
                    <label className={labelClass}>Prenume</label>
                    <input
                      className={inputClass}
                      placeholder="Prenume"
                      value={profile.firstName}
                      onChange={e => setProfile(p => ({ ...p, firstName: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Nume</label>
                    <input
                      className={inputClass}
                      placeholder="Nume"
                      value={profile.lastName}
                      onChange={e => setProfile(p => ({ ...p, lastName: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Telefon</label>
                    <input
                      className={inputClass}
                      placeholder="ex: 0740 123 456"
                      value={profile.phone}
                      onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Email</label>
                    <input
                      className={disabledInputClass}
                      value={profile.email}
                      disabled
                    />
                  </div>
                </div>

                {profileError && (
                  <div className="mb-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
                    {profileError}
                  </div>
                )}
                {profileSuccess && (
                  <div className="mb-4 px-4 py-3 rounded-xl bg-green-500/10 border border-green-500/30 text-green-400 text-sm flex items-center gap-2">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    Profilul a fost actualizat cu succes!
                  </div>
                )}

                <button
                  onClick={handleSaveProfile}
                  disabled={profileSaving}
                  className="px-5 py-2.5 bg-blue-500 hover:bg-blue-400 disabled:bg-blue-500/50 text-white font-semibold text-sm rounded-xl transition-colors shadow-lg shadow-blue-500/20 disabled:cursor-not-allowed"
                >
                  {profileSaving ? 'Se salvează...' : 'Salvează modificările'}
                </button>
              </>
            )}
          </div>

          {/* ── 2. Securitate ── */}
          <div className="bg-[#0a1628] border border-[#1e3a5f] rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-5">
              <h2 className="text-base font-semibold text-slate-100">Securitate</h2>
              <div className="w-6 h-6 rounded-lg bg-amber-500/15 flex items-center justify-center">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
              </div>
            </div>

            <div className="space-y-4 mb-5">
              <div>
                <label className={labelClass}>Parolă curentă</label>
                <input
                  type="password"
                  className={inputClass}
                  placeholder="••••••••"
                  value={currentPassword}
                  onChange={e => setCurrentPassword(e.target.value)}
                />
              </div>
              <div>
                <label className={labelClass}>Parolă nouă</label>
                <input
                  type="password"
                  className={inputClass}
                  placeholder="Minim 6 caractere"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                />
              </div>
              <div>
                <label className={labelClass}>Confirmă parola nouă</label>
                <input
                  type="password"
                  className={`${inputClass} ${
                    confirmPassword && confirmPassword !== newPassword
                      ? 'border-red-500/60 focus:border-red-500'
                      : ''
                  }`}
                  placeholder="Repetă parola nouă"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                />
                {confirmPassword && confirmPassword !== newPassword && (
                  <p className="text-xs text-red-400 mt-1.5 pl-1">Parolele nu coincid.</p>
                )}
              </div>
            </div>

            {pwdError && (
              <div className="mb-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
                {pwdError}
              </div>
            )}
            {pwdSuccess && (
              <div className="mb-4 px-4 py-3 rounded-xl bg-green-500/10 border border-green-500/30 text-green-400 text-sm flex items-center gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                Parola a fost schimbată cu succes!
              </div>
            )}

            <button
              onClick={handleChangePassword}
              disabled={pwdSaving}
              className="px-5 py-2.5 bg-blue-500 hover:bg-blue-400 disabled:bg-blue-500/50 text-white font-semibold text-sm rounded-xl transition-colors shadow-lg shadow-blue-500/20 disabled:cursor-not-allowed"
            >
              {pwdSaving ? 'Se procesează...' : 'Schimbă parola'}
            </button>
          </div>

          {/* ── 3. Smart savings ── */}
          <div className="bg-[#0a1628] border border-[#1e3a5f] rounded-2xl p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-100">Smart savings</h2>
                <p className="text-xs text-slate-500 mt-1">
                  La fiecare transfer către altcineva, diferența până la următorul multiplu
                  ales merge în contul tău de economii.
                </p>
              </div>
              <Toggle
                checked={roundUpEnabled}
                onChange={v => saveRoundUp(v, roundUpMultiple)}
                disabled={!roundUpReady || roundUpSaving}
              />
            </div>

            {roundUpEnabled && (
              <div className="mt-5">
                <p className={labelClass}>Rotunjește la multiplu de</p>
                <div className="flex gap-3">
                  {ROUND_UP_MULTIPLES.map(m => (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={roundUpMultiple === m}
                      disabled={roundUpSaving}
                      onClick={() => { if (m !== roundUpMultiple) saveRoundUp(true, m) }}
                      className={`flex-1 py-2.5 rounded-xl border text-sm font-semibold transition-colors disabled:cursor-not-allowed ${
                        roundUpMultiple === m
                          ? 'bg-blue-500/15 border-blue-500 text-blue-400'
                          : 'border-[#1e3a5f] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {m} {m === 1 ? 'leu' : 'lei'}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {roundUpError && (
              <div className="mt-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
                {roundUpError}
              </div>
            )}
          </div>

          {/* ── 4. Preferințe ── */}
          <div className="bg-[#0a1628] border border-[#1e3a5f] rounded-2xl p-6">
            <h2 className="text-base font-semibold text-slate-100 mb-5">Preferințe</h2>

            <div className="space-y-4">

              {/* Email notifications */}
              <div className="flex items-center justify-between py-3 border-b border-[#1e3a5f]">
                <div>
                  <p className="text-sm font-medium text-slate-200">Notificări email</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Primește alerte pentru tranzacții și activitate cont
                  </p>
                </div>
                <Toggle checked={emailNotif} onChange={setEmailNotif} />
              </div>

              {/* 2FA — readonly active */}
              <div className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm font-medium text-slate-200">Autentificare în doi pași</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Cod de verificare trimis pe email la fiecare autentificare
                  </p>
                </div>
                <Toggle checked={true} disabled />
              </div>

              {/* 2FA active info */}
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-green-500/8 border border-green-500/20">
                <div className="w-7 h-7 rounded-full bg-green-500/15 flex items-center justify-center shrink-0">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#4ade80" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </div>
                <div>
                  <p className="text-xs font-semibold text-green-400">2FA este activ pe contul tău</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Contul tău este protejat prin verificare în doi pași.
                  </p>
                </div>
              </div>

            </div>
          </div>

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
