import { useState } from 'react'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import TwoFactorPage from './pages/TwoFactorPage'
import DashboardPage from './pages/DashboardPage'
import DepositsPage from './pages/DepositsPage'
import AccountsPage from './pages/AccountsPage'
import TransactionsPage from './pages/TransactionsPage'
import CardsPage from './pages/CardsPage'
import SettingsPage from './pages/SettingsPage'

type Page = 'login' | 'register' | '2fa' | 'dashboard' | 'deposits' | 'accounts' | 'transactions' | 'cards' | 'settings'

interface AuthUser {
  firstName: string
  email: string
}

function App() {
  const [page, setPage] = useState<Page>('login')
  const [email, setEmail] = useState('')
  const [user, setUser] = useState<AuthUser | null>(null)

  const handleLoginSuccess = (userEmail: string) => {
    setEmail(userEmail)
    setPage('2fa')
  }

  const handle2FASuccess = (_token: string, userData: any) => {
    setUser({ firstName: userData.firstName, email: userData.email ?? email })
    setPage('dashboard')
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    setUser(null)
    setEmail('')
    setPage('login')
  }

  const handleNavigate = (target: string) => {
    if (target === 'deposits')     setPage('deposits')
    else if (target === 'accounts')    setPage('accounts')
    else if (target === 'transactions') setPage('transactions')
    else if (target === 'cards')        setPage('cards')
    else if (target === 'settings')     setPage('settings')
    else setPage('dashboard')
  }

  const commonProps = { user: user ?? undefined, onLogout: handleLogout, onNavigate: handleNavigate }

  if (page === 'register')  return <RegisterPage onGoToLogin={() => setPage('login')} />
  if (page === '2fa')       return <TwoFactorPage email={email} onSuccess={handle2FASuccess} onBack={() => setPage('login')} />
  if (page === 'deposits')      return <DepositsPage      {...commonProps} />
  if (page === 'accounts')      return <AccountsPage      {...commonProps} />
  if (page === 'transactions')  return <TransactionsPage  {...commonProps} />
  if (page === 'cards')         return <CardsPage          {...commonProps} />
  if (page === 'settings')      return <SettingsPage       {...commonProps} />
  if (page === 'dashboard') return <DashboardPage {...commonProps} />
  return <LoginPage onGoToRegister={() => setPage('register')} onLoginSuccess={handleLoginSuccess} />
}

export default App
