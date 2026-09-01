// pages/index.js
import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import Layout from '../components/Layout'
import Link from 'next/link'
import LoadingSpinner from '../components/LoadingSpinner'
import { useAuth } from '../context/AuthContext'

export default function Dashboard() {
  const { user, userName } = useAuth()
  const [monthData, setMonthData] = useState({
    totalIncome: 0,
    totalExpense: 0,
    totalTransfer: 0,
    balance: 0,
    previousBalance: 0,
    runningBalance: 0,
    recentTransactions: [],
  })
  const [budgetInfo, setBudgetInfo] = useState({
    totalBudget: 0,
    totalExpense: 0,
    percentage: 0,
  })
  const [loading, setLoading] = useState(true)
  const currentMonth = (() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  })()

  useEffect(() => {
    fetchDashboardData()
    fetchBudgetInfo()
  }, [])

  async function fetchDashboardData() {
    const [y, m] = currentMonth.split('-')
    const lastDay = new Date(parseInt(y), parseInt(m), 0).getDate()
    const startDate = `${currentMonth}-01`
    const endDate = `${currentMonth}-${String(lastDay).padStart(2, '0')}`

    try {
      // Fetch SEMUA transaksi bulan ini
      const { data: allTransactions, error: allError } = await supabase
        .from('transactions')
        .select('*')
        .gte('date', startDate)
        .lte('date', endDate)

      if (allError) {
        console.error('Supabase error:', allError.message)
        return
      }

      let totalIncome = 0
      let totalExpense = 0
      let totalTransfer = 0

      allTransactions?.forEach((t) => {
        if (t.type === 'income') {
          totalIncome += t.amount
        } else if (t.type === 'expense') {
          totalExpense += t.amount
        } else if (t.type === 'transfer') {
          totalTransfer += t.amount
        }
      })

      // Fetch SEMUA transaksi SEBELUM bulan ini (untuk saldo berjalan)
      const { data: previousTransactions, error: prevError } = await supabase
        .from('transactions')
        .select('*')
        .lt('date', startDate)

      if (prevError) {
        console.error('Supabase prev error:', prevError.message)
      }

      let previousBalance = 0
      previousTransactions?.forEach((t) => {
        if (t.type === 'income') {
          previousBalance += t.amount
        } else if (t.type === 'expense') {
          previousBalance -= t.amount
        }
        // Transfer TIDAK mempengaruhi saldo
      })

      const balance = totalIncome - totalExpense
      const runningBalance = previousBalance + balance

      // Fetch 10 transaksi terbaru
      const { data: recentTransactions } = await supabase
        .from('transactions')
        .select('*')
        .gte('date', startDate)
        .lte('date', endDate)
        .order('date', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(10)

      setMonthData({
        totalIncome,
        totalExpense,
        totalTransfer,
        balance,
        previousBalance,
        runningBalance,
        recentTransactions: recentTransactions || [],
      })
    } catch (err) {
      console.error('Network error:', err.message)
    }
  }

  async function fetchBudgetInfo() {
    const [y, m] = currentMonth.split('-')
    const lastDay = new Date(parseInt(y), parseInt(m), 0).getDate()
    const startDate = `${currentMonth}-01`
    const endDate = `${currentMonth}-${String(lastDay).padStart(2, '0')}`

    try {
      const { data: budgets } = await supabase
        .from('budgets')
        .select('amount')
        .eq('month', currentMonth)

      const totalBudget = (budgets || []).reduce((sum, b) => sum + b.amount, 0)

      const { data: expenses } = await supabase
        .from('transactions')
        .select('amount')
        .eq('type', 'expense')
        .gte('date', startDate)
        .lte('date', endDate)

      const totalExpense = (expenses || []).reduce((sum, e) => sum + e.amount, 0)

      setBudgetInfo({
        totalBudget,
        totalExpense,
        percentage: totalBudget > 0 ? (totalExpense / totalBudget) * 100 : 0,
      })
    } catch (err) {
      console.error('Network error:', err.message)
    } finally {
      setLoading(false)
    }
  }

  const formatRupiah = (angka) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(angka || 0)
  }

  return (
    <Layout>
      <div className="py-6">
        <div className="mb-6 fade-in">
          <h1 className="text-2xl font-bold text-gray-800">
            Halo, {userName}! 👋
          </h1>
          <p className="text-gray-600">
            {new Date().toLocaleDateString('id-ID', { 
              weekday: 'long',
              day: 'numeric',
              month: 'long', 
              year: 'numeric' 
            })}
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 fade-in">
          <div className="bg-gradient-to-br from-emerald-400 to-emerald-600 text-white rounded-xl p-6 shadow-lg">
            <p className="text-sm opacity-90">💰 Pemasukan Bulan Ini</p>
            <p className="text-xl sm:text-2xl md:text-3xl font-bold mt-2 whitespace-nowrap">
              {formatRupiah(monthData.totalIncome)}
            </p>
          </div>
          <div className="bg-gradient-to-br from-red-400 to-red-600 text-white rounded-xl p-6 shadow-lg">
            <p className="text-sm opacity-90">💸 Pengeluaran Bulan Ini</p>
            <p className="text-xl sm:text-2xl md:text-3xl font-bold mt-2 whitespace-nowrap">
              {formatRupiah(monthData.totalExpense)}
            </p>
          </div>
          <div className={`bg-gradient-to-br rounded-xl p-6 shadow-lg text-white ${
            monthData.runningBalance >= 0 
              ? 'from-blue-400 to-blue-600' 
              : 'from-orange-400 to-orange-600'
          }`}>
            <p className="text-sm opacity-90">💵 Total Saldo</p>
            <p className="text-xl sm:text-2xl md:text-3xl font-bold mt-2 whitespace-nowrap">
              {formatRupiah(monthData.runningBalance)}
            </p>
          </div>
        </div>

        {/* Detail Saldo */}
        <div className="bg-white rounded-xl shadow-md p-4 mb-6">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="text-xs text-gray-500">Saldo Bulan Lalu</p>
              <p className="font-bold text-gray-700 text-sm sm:text-base">
                {formatRupiah(monthData.previousBalance)}
              </p>
            </div>
            <div className="border-x border-gray-200">
              <p className="text-xs text-gray-500">Selisih Bulan Ini</p>
              <p className={`font-bold text-sm sm:text-base ${monthData.balance >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                {monthData.balance >= 0 ? '+' : ''}{formatRupiah(monthData.balance)}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Total Saldo</p>
              <p className={`font-bold text-sm sm:text-base ${monthData.runningBalance >= 0 ? 'text-blue-600' : 'text-orange-600'}`}>
                {formatRupiah(monthData.runningBalance)}
              </p>
            </div>
          </div>
          {monthData.totalTransfer > 0 && (
            <div className="mt-3 pt-3 border-t border-gray-100 text-center">
              <p className="text-xs text-gray-500">
                🔄 Total Transfer: <span className="font-semibold">{formatRupiah(monthData.totalTransfer)}</span>
                <span className="text-gray-400"> (tidak mempengaruhi saldo)</span>
              </p>
            </div>
          )}
        </div>

        {/* Budget Overview */}
        {budgetInfo.totalBudget > 0 && (
          <div className="bg-white rounded-xl shadow-md p-6 mb-6 slide-up">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-lg font-bold text-gray-800">📊 Budget Overview</h2>
              <Link href="/budget" className="text-emerald-600 hover:text-emerald-700 text-sm">Detail →</Link>
            </div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-gray-600">Terpakai: {formatRupiah(budgetInfo.totalExpense)}</span>
              <span className="text-gray-600">Budget: {formatRupiah(budgetInfo.totalBudget)}</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-4">
              <div className={`h-4 rounded-full transition-all ${
                budgetInfo.percentage >= 100 ? 'bg-red-500' : budgetInfo.percentage >= 80 ? 'bg-orange-500' : 'bg-emerald-500'
              }`} style={{ width: `${Math.min(budgetInfo.percentage, 100)}%` }} />
            </div>
            <p className="text-sm text-gray-600 mt-2">{budgetInfo.percentage.toFixed(1)}% dari budget terpakai</p>
          </div>
        )}

        {/* Quick Actions */}
        <div className="grid grid-cols-4 gap-2 sm:gap-4 mb-6 fade-in">
          <Link href="/add" className="bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl p-3 sm:p-4 text-center transition shadow">
            <span className="text-xl sm:text-2xl block mb-1">➕</span>
            <span className="font-bold text-xs sm:text-sm">Tambah</span>
          </Link>
          <Link href="/transactions" className="bg-blue-500 hover:bg-blue-600 text-white rounded-xl p-3 sm:p-4 text-center transition shadow">
            <span className="text-xl sm:text-2xl block mb-1">📋</span>
            <span className="font-bold text-xs sm:text-sm">Riwayat</span>
          </Link>
          <Link href="/savings" className="bg-orange-500 hover:bg-orange-600 text-white rounded-xl p-3 sm:p-4 text-center transition shadow">
            <span className="text-xl sm:text-2xl block mb-1">🎯</span>
            <span className="font-bold text-xs sm:text-sm">Target</span>
          </Link>
          <Link href="/recurring" className="bg-teal-500 hover:bg-teal-600 text-white rounded-xl p-3 sm:p-4 text-center transition shadow">
            <span className="text-xl sm:text-2xl block mb-1">🔄</span>
            <span className="font-bold text-xs sm:text-sm">Auto</span>
          </Link>
        </div>

        {/* Recent Transactions */}
        <div className="bg-white rounded-xl shadow-md p-6 fade-in">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-gray-800">Transaksi Terbaru</h2>
            <Link href="/transactions" className="text-emerald-600 hover:text-emerald-700 text-sm">Lihat Semua →</Link>
          </div>

          {loading ? (
            <LoadingSpinner text="Memuat data..." />
          ) : monthData.recentTransactions.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500 mb-2">Belum ada transaksi bulan ini</p>
              <Link href="/add" className="text-emerald-600 hover:text-emerald-700">+ Catat transaksi pertama</Link>
            </div>
          ) : (
            <div className="space-y-2">
              {monthData.recentTransactions.map((t) => (
                <div key={t.id} className="flex justify-between items-center py-3 border-b last:border-0">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">
                      {t.type === 'income' ? '💰' : t.type === 'expense' ? '💸' : '🔄'}
                    </span>
                    <div>
                      <p className="font-semibold text-gray-800">{t.category}</p>
                      <p className="text-xs text-gray-500">
                        {new Date(t.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                        {t.note && ` - ${t.note}`}
                      </p>
                    </div>
                  </div>
                  <span className={`font-bold whitespace-nowrap ${
                    t.type === 'income' ? 'text-emerald-600' : t.type === 'expense' ? 'text-red-600' : 'text-blue-600'
                  }`}>
                    {t.type === 'income' ? '+' : t.type === 'expense' ? '-' : '↔'} {formatRupiah(t.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <Link href="/add" className="fixed bottom-20 right-4 md:hidden bg-emerald-500 hover:bg-emerald-600 text-white rounded-full w-16 h-16 flex items-center justify-center text-3xl shadow-xl transition">
          +
        </Link>
      </div>
    </Layout>
  )
}
