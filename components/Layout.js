// components/Layout.js
import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import Link from 'next/link'
import { useRouter } from 'next/router'

export default function Layout({ children }) {
  const { user, userName, signOut } = useAuth()
  const router = useRouter()
  const [darkMode, setDarkMode] = useState(false)

  useEffect(() => {
    const saved = localStorage.getItem('darkMode')
    if (saved === 'true') {
      setDarkMode(true)
    }
  }, [])

  const toggleDarkMode = () => {
    const newMode = !darkMode
    setDarkMode(newMode)
    localStorage.setItem('darkMode', newMode ? 'true' : 'false')
  }

  const menuItems = [
    { path: '/', icon: '🏠', label: 'Home' },
    { path: '/transactions', icon: '💰', label: 'Riwayat' },
    { path: '/add', icon: '➕', label: 'Tambah' },
    { path: '/savings', icon: '🎯', label: 'Target' },
    { path: '/recurring', icon: '🔄', label: 'Auto' },
    { path: '/budget', icon: '📊', label: 'Budget' },
    { path: '/comparison', icon: '📈', label: 'Compare' },
    { path: '/report', icon: '📄', label: 'Laporan' },
  ]

  return (
    <div className={`min-h-screen transition-colors duration-300 ${
      darkMode ? 'bg-gray-900' : 'bg-gray-100'
    }`}>
      {/* Header */}
      <header className={`shadow-md fixed top-0 w-full z-10 transition-colors duration-300 ${
        darkMode ? 'bg-gray-800' : 'bg-white'
      }`}>
        <div className="max-w-6xl mx-auto px-4 py-3 flex justify-between items-center">
          <Link href="/" className={`text-xl font-bold ${
            darkMode ? 'text-emerald-400' : 'text-emerald-600'
          }`}>
            💰 DuoFinance
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={toggleDarkMode}
              className={`p-2 rounded-lg transition ${
                darkMode 
                  ? 'bg-gray-700 hover:bg-gray-600' 
                  : 'bg-gray-100 hover:bg-gray-200'
              }`}
              title={darkMode ? 'Mode Terang' : 'Mode Gelap'}
            >
              <span className="text-xl">{darkMode ? '☀️' : '🌙'}</span>
            </button>
            
            <span className={`text-sm hidden sm:block ${
              darkMode ? 'text-gray-300' : 'text-gray-600'
            }`}>
              👤 {userName || user?.email}
            </span>
            <button
              onClick={signOut}
              className="text-sm bg-red-500 hover:bg-red-600 text-white px-3 py-1.5 rounded-lg transition"
            >
              Keluar
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="pt-20 pb-24 px-4 max-w-6xl mx-auto">
        {children}
      </main>

      {/* Bottom Navigation (Mobile) - Scrollable */}
      <nav className={`fixed bottom-0 w-full shadow-lg border-t md:hidden transition-colors duration-300 ${
        darkMode 
          ? 'bg-gray-800 border-gray-700' 
          : 'bg-white border-gray-200'
      }`}>
        <div className="flex overflow-x-auto no-scrollbar">
          {menuItems.map((item) => (
            <Link
              key={item.path}
              href={item.path}
              className={`flex flex-col items-center justify-center py-1.5 px-3 flex-shrink-0 text-[10px] leading-tight ${
                router.pathname === item.path
                  ? darkMode ? 'text-emerald-400' : 'text-emerald-600'
                  : darkMode ? 'text-gray-400' : 'text-gray-500'
              }`}
            >
              <span className="text-lg mb-0.5">{item.icon}</span>
              <span className="whitespace-nowrap">{item.label}</span>
            </Link>
          ))}
        </div>
      </nav>

      {/* Desktop Navigation */}
      <nav className={`hidden md:block fixed bottom-0 w-full shadow-lg border-t transition-colors duration-300 ${
        darkMode 
          ? 'bg-gray-800 border-gray-700' 
          : 'bg-white border-gray-200'
      }`}>
        <div className="max-w-6xl mx-auto flex justify-center gap-4 overflow-x-auto">
          {menuItems.map((item) => (
            <Link
              key={item.path}
              href={item.path}
              className={`flex items-center gap-2 py-4 px-3 whitespace-nowrap ${
                router.pathname === item.path
                  ? darkMode 
                    ? 'text-emerald-400 border-t-2 border-emerald-400' 
                    : 'text-emerald-600 border-t-2 border-emerald-600'
                  : darkMode 
                    ? 'text-gray-400 hover:text-gray-300' 
                    : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <span className="text-xl">{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </div>
      </nav>
    </div>
  )
}
