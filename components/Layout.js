// components/Layout.js
import { useAuth } from '../context/AuthContext'
import Link from 'next/link'
import { useRouter } from 'next/router'

export default function Layout({ children }) {
  const { user, signOut } = useAuth()
  const router = useRouter()

  const menuItems = [
    { path: '/', icon: '🏠', label: 'Dashboard' },
    { path: '/transactions', icon: '💰', label: 'Transaksi' },
    { path: '/add', icon: '➕', label: 'Tambah' },
    { path: '/budget', icon: '📊', label: 'Budget' },
    { path: '/report', icon: '📈', label: 'Laporan' },
  ]

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-white shadow-md fixed top-0 w-full z-10">
        <div className="max-w-6xl mx-auto px-4 py-3 flex justify-between items-center">
          <Link href="/" className="text-xl font-bold text-emerald-600">
            💰 DuoFinance
          </Link>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600">
              {user?.email}
            </span>
            <button
              onClick={signOut}
              className="text-sm bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded-lg"
            >
              Keluar
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="pt-16 pb-20 px-4 max-w-6xl mx-auto">
        {children}
      </main>

      {/* Bottom Navigation (Mobile) */}
      <nav className="fixed bottom-0 w-full bg-white shadow-lg border-t">
        <div className="flex justify-around">
          {menuItems.map((item) => (
            <Link
              key={item.path}
              href={item.path}
              className={`flex flex-col items-center py-2 px-4 text-xs ${
                router.pathname === item.path
                  ? 'text-emerald-600'
                  : 'text-gray-500'
              }`}
            >
              <span className="text-2xl">{item.icon}</span>
              <span className="mt-1">{item.label}</span>
            </Link>
          ))}
        </div>
      </nav>
    </div>
  )
}
