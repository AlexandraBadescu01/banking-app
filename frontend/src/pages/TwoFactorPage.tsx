import { useState } from 'react'

function TwoFactorPage({ email, onSuccess, onBack }: { email: string, onSuccess: (token: string, user: any) => void, onBack: () => void }) {
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)

  const handleResend = async () => {
    setResending(true)
    try {
      const response = await fetch('http://localhost:8080/api/users/resend-2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      })
      if (response.ok) {
        setCode('')
        alert('Ți-am trimis un cod nou pe email!')
      } else {
        alert(await response.text())
      }
    } catch (error) {
      alert('Eroare de conexiune!')
    } finally {
      setResending(false)
    }
  }

  const handleVerify = async () => {
    setLoading(true)
    try {
      const response = await fetch('http://localhost:8080/api/users/verify-2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code })
      })
      if (response.ok) {
        const data = await response.json()
        localStorage.setItem('token', data.token)
        onSuccess(data.token, data.user)
      } else {
        alert(await response.text())
      }
    } catch (error) {
      alert('Eroare de conexiune!')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#060d1f] flex">

      {/* Stanga - Form */}
      <div className="w-1/2 flex flex-col justify-center items-center px-16">
        <div className="w-full max-w-md">

          <div className="flex items-center gap-2 mb-10">
            <span className="text-blue-400 text-2xl font-bold">₿</span>
            <span className="text-white text-lg font-semibold">Nexus Bank</span>
          </div>

          <h1 className="text-white text-3xl font-bold mb-1">Verificare</h1>
          <p className="text-gray-400 mb-2 text-sm">Am trimis un cod de 6 cifre la:</p>
          <p className="text-blue-400 mb-8 text-sm font-semibold">{email}</p>

          <div className="flex flex-col gap-4">
            <input
              type="text"
              placeholder="Introdu codul de 6 cifre"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              maxLength={6}
              className="bg-[#0d1530] border border-[#1e2d5a] rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 transition-colors text-center text-2xl tracking-widest"
            />

            <button
              onClick={handleVerify}
              disabled={loading || code.length !== 6}
              className="bg-blue-600 hover:bg-blue-500 disabled:bg-blue-900 disabled:cursor-not-allowed text-white py-3 rounded-xl font-semibold transition-all mt-2"
            >
              {loading ? 'Se verifică...' : 'Verifică codul'}
            </button>

            <p className="text-gray-400 text-center text-sm mt-2">
              Nu ai primit codul?{' '}
              <button
                type="button"
                onClick={handleResend}
                disabled={resending}
                className="text-blue-400 hover:underline disabled:opacity-50">
                {resending ? 'Se trimite...' : 'Retrimite'}
              </button>
            </p>
            <p className="text-center text-sm">
              <span onClick={onBack} className="text-blue-400 cursor-pointer hover:underline">
                Înapoi la autentificare
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Dreapta - Logo */}
      <div className="w-1/2 flex items-center justify-center relative overflow-hidden"
           style={{background: 'radial-gradient(ellipse at center, #1a3a8f 0%, #0a1a4f 40%, #060d1f 100%)'}}>

        <div className="absolute w-96 h-96 rounded-full border border-blue-900 opacity-30"></div>
        <div className="absolute w-72 h-72 rounded-full border border-blue-800 opacity-20"></div>

        <div className="text-center z-10">
          <div className="text-[10rem] font-black mb-6 leading-none"
               style={{
                 background: 'linear-gradient(135deg, #93c5fd, #3b82f6, #1d4ed8)',
                 WebkitBackgroundClip: 'text',
                 WebkitTextFillColor: 'transparent',
                 filter: 'drop-shadow(0 0 40px rgba(59, 130, 246, 0.6))'
               }}>
            ₿
          </div>
          <p className="text-blue-300 text-2xl font-bold tracking-widest mb-2">
            NEXUS BANK
          </p>
          <p className="text-gray-500 text-sm tracking-wider">
            Verificare în doi pași
          </p>
        </div>
      </div>

    </div>
  )
}

export default TwoFactorPage