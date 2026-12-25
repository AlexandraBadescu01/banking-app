import { useState } from 'react'

function LoginPage({ onGoToRegister, onLoginSuccess }: { 
  onGoToRegister: () => void,
  onLoginSuccess: (email: string) => void 
}) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

const handleLogin = async () => {
    console.log('Se apasă login...')
    try {
      const response = await fetch('http://localhost:8080/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })
      
      console.log('Response status:', response.status)
      console.log('Response ok:', response.ok)
      
      const data = await response.json()
      console.log('Data:', data)
      
      if (data.email) {
        onLoginSuccess(data.email)
      } else {
        alert('Eroare: ' + JSON.stringify(data))
      }
    } catch (error) {
      console.log('Eroare:', error)
      alert('Eroare de conexiune!')
    }
  }
  
  return (
    <div className="min-h-screen bg-[#060d1f] flex">

      {/* Stanga - Form */}
      <div className="w-1/2 flex flex-col justify-center items-center px-16">
        <div className="w-full max-w-md">
          
          {/* Logo mic sus */}
          <div className="flex items-center gap-2 mb-10">
            <span className="text-blue-400 text-2xl font-bold">₿</span>
            <span className="text-white text-lg font-semibold">Nexus Bank</span>
          </div>

          <h1 className="text-white text-3xl font-bold mb-1">Bun venit!</h1>
          <p className="text-gray-400 mb-8 text-sm">Autentifică-te în contul tău</p>

          <div className="flex flex-col gap-4">
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="bg-[#0d1530] border border-[#1e2d5a] rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 transition-colors"
            />
            <input
              type="password"
              placeholder="Parolă"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="bg-[#0d1530] border border-[#1e2d5a] rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 transition-colors"
            />

            <button
              onClick={handleLogin}
              className="bg-blue-600 hover:bg-blue-500 text-white py-3 rounded-xl font-semibold transition-all mt-2"
            >
              Autentificare
            </button>

            <p className="text-gray-400 text-center text-sm mt-2">
              Nu ai cont?{' '}
            <span 
                onClick={onGoToRegister}
                className="text-blue-400 cursor-pointer hover:underline">
                Înregistrează-te
            </span>
            </p>
          </div>
        </div>
      </div>

      {/* Dreapta - Logo mare */}
      <div className="w-1/2 flex items-center justify-center relative overflow-hidden"
           style={{background: 'radial-gradient(ellipse at center, #1a3a8f 0%, #0a1a4f 40%, #060d1f 100%)'}}>
        
        {/* Cercuri decorative */}
        <div className="absolute w-96 h-96 rounded-full border border-blue-900 opacity-30"></div>
        <div className="absolute w-72 h-72 rounded-full border border-blue-800 opacity-20"></div>

        <div className="text-center z-10">
          {/* Logo 3D stilizat */}
          <div className="relative inline-block mb-6">
            <div className="text-9xl font-black"
                 style={{
                   background: 'linear-gradient(135deg, #93c5fd, #3b82f6, #1d4ed8)',
                   WebkitBackgroundClip: 'text',
                   WebkitTextFillColor: 'transparent',
                   filter: 'drop-shadow(0 0 30px rgba(59, 130, 246, 0.5))'
                 }}>
              ₿
            </div>
          </div>

          <p className="text-blue-300 text-2xl font-bold tracking-widest mb-2">
            NEXUS BANK
          </p>
          <p className="text-gray-500 text-sm tracking-wider">
            Sigur. Simplu. Modern.
          </p>
        </div>
      </div>

    </div>
  )
}

export default LoginPage