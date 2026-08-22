// pages/login.js - Kembali ke versi normal
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useRouter } from 'next/router'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { signIn } = useAuth()
  const router = useRouter()

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    
    try {
      await signIn(email, password)
      router.push('/')
    } catch (err) {
      setError('Email atau password salah')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-400 to-teal-600 px-4">
      <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-md">
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">💰</div>
          <h1 className="text-3xl font-bold text-gray-800">DuoFinance</h1>
          <p className="text-gray-600 mt-2">Keuangan Keluarga, Lebih Mudah</p>
        </div>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 border-2 border-gray-300 bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="email@example.com"
              required
            />
          </div>

          <div className="mb-6">
            <label className="block text-gray-700 text-sm font-bold mb-2">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 border-2 border-gray-300 bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="••••••••"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3 px-4 rounded-lg transition duration-300 disabled:opacity-50"
          >
            {loading ? 'Masuk...' : 'Masuk'}
          </button>
        </form>

        <div className="mt-6 text-center text-xs text-gray-500">
          <p>💡 Login sebagai:</p>
          <div className="mt-2 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setEmail('waratmabiba@gmail.com')
                setPassword('Password123!')
              }}
              className="text-emerald-600 hover:text-emerald-700 font-semibold"
            >
              👤 Suami
            </button>
            <span className="text-gray-300">|</span>
            <button
              type="button"
              onClick={() => {
                setEmail('nisadinifebriana92@gmail.com')
                setPassword('Password123!')
              }}
              className="text-emerald-600 hover:text-emerald-700 font-semibold"
            >
              👤 Istri
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
