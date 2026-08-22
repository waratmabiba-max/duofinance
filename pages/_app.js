// pages/_app.js - Tanpa ThemeProvider
import '@/styles/globals.css'
import { AuthProvider } from '../context/AuthContext'
import { useRouter } from 'next/router'
import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import Head from 'next/head'

function MyApp({ Component, pageProps }) {
  return (
    <AuthProvider>
      <AuthGuard>
        <Component {...pageProps} />
      </AuthGuard>
    </AuthProvider>
  )
}

function AuthGuard({ children }) {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [pageTitle, setPageTitle] = useState('DuoFinance')

  useEffect(() => {
    const titles = {
      '/': 'Dashboard',
      '/login': 'Login',
      '/transactions': 'Riwayat Transaksi',
      '/add': 'Tambah Transaksi',
      '/budget': 'Budget Bulanan',
      '/report': 'Laporan Keuangan',
    }
    const title = titles[router.pathname] || 'DuoFinance'
    setPageTitle(`${title} - DuoFinance`)
  }, [router.pathname])

  useEffect(() => {
    if (!loading) {
      if (!user && router.pathname !== '/login') {
        router.push('/login')
      }
      if (user && router.pathname === '/login') {
        router.push('/')
      }
    }
  }, [user, loading, router])

  if (loading) {
    return (
      <>
        <Head>
          <title>Loading - DuoFinance</title>
        </Head>
        <div className="flex items-center justify-center min-h-screen bg-gray-100">
          <div className="text-center">
            <div className="text-5xl mb-4 animate-bounce">💰</div>
            <div className="w-16 h-16 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-gray-600 mt-4">Loading...</p>
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <Head>
        <title>{pageTitle}</title>
      </Head>
      {children}
    </>
  )
}

export default MyApp
