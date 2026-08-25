// pages/index.js
import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import Layout from '../components/Layout'
import Link from 'next/link'
import { useAuth } from '../context/AuthContext'

export default function Dashboard() {
  const { user, userName } = useAuth()
  const [darkMode, setDarkMode] = useState(false)
  const [monthData, setMonthData] = useState({
    totalIncome: 0,
    totalExpense: 0,
    balance: 0,
    recentTransactions: [],
  })
  const [budgetInfo, setBudgetInfo] = useState({
    totalBudget: 0,
    totalExpense: 0,
    percentage: 0,
  })
  const [loading, setLoading] = useState(true)
  const currentMonth = new Date().toISOString().slice(0, 7)

  useEffect(() => {
    const saved = localStorage.getItem('darkMode')
    if (saved === 'true') {
      setDarkMode(true)
    }
    fetchDashboardData()
    fetchBudgetInfo()
  }, [])

  async function fetchDashboardData() {
    const startDate = `${currentMonth}-01`
    const endDate = `${currentMonth}-31`

    const { data: transactions, error } = await supabase
      .from('transactions')
      .select('*')
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(10)

    if (error) {
      console.error('Error:', error)
      return
    }

    let totalIncome = 0
    let totalExpense = 0

    transactions?.forEach((t) => {
      if (t.type === 'income') {
        totalIncome += t.amount
      } else {
        totalExpense += t.amount
      }
    })

    setMonthData({
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense,
      recentTransactions: transactions || [],
    })
  }

  async function fetchBudgetInfo() {
    const startDate = `${currentMonth}-01`
    const endDate = `${currentMonth}-31`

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
    setLoading(false)
  }

  const formatRupiah = (angka) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(angka || 0)
  }

  return (
    <Layout>
      <div className="py-6">
        <div className="mb-6">
          <h1 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-800'}`}>
            Halo, {userName}! 👋
          </h1>
          <p className={darkMode ? 'text-gray-400' : 'text-gray-600'}>
            {new Date().toLocaleDateString('id-ID', { 
              weekday: 'long',
              day: 'numeric',
              month: 'long', 
              year: 'numeric' 
            })}
          </p>
        </div>

        {/* Summary Cards - Tetap berwarna */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-gradient-to-br from-emerald-400 to-emerald-600 text-white rounded-xl p-6 shadow-lg">
            <p className="text-sm opacity-90">💰 Total Pemasukan</p>
            <p className="text-2xl md:text-3xl font-bold mt-2">
              {formatRupiah(monthData.totalIncome)}
            </p>
          </div>
          <div className="bg-gradient-to-br from-red-400 to-red-600 text-white rounded-xl p-6 shadow-lg">
            <p className="text-sm opacity-90">💸 Total Pengeluaran</p>
            <p className="text-2xl md:text-3xl font-bold mt-2">
              {formatRupiah(monthData.totalExpense)}
            </p>
          </div>
          <div className={`bg-gradient-to-br rounded-xl p-6 shadow-lg text-white ${
            monthData.balance >= 0 
              ? 'from-blue-400 to-blue-600' 
              : 'from-orange-400 to-orange-600'
          }`}>
            <p className="text-sm opacity-90">💵 Sisa Saldo</p>
            <p className="text-2xl md:text-3xl font-bold mt-2">
              {formatRupiah(monthData.balance)}
            </p>
          </div>
        </div>

        {/* Budget Overview */}
        {budgetInfo.totalBudget > 0 && (
          <div className={`rounded-xl shadow-md p-6 mb-6 ${
            darkMode ? 'bg-gray-800' : 'bg-white'
          }`}>
            <div className="flex justify-between items-center mb-3">
              <h2 className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-gray-800'}`}>
                📊 Budget Overview
              </h2>
              <Link
                href="/budget"
                className={darkMode ? 'text-emerald-400' : 'text-emerald-600'}
              >
                Detail →
              </Link>
            </div>
            <div className="flex justify-between text-sm mb-2">
              <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>
                Terpakai: {formatRupiah(budgetInfo.totalExpense)}
              </span>
              <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>
                Budget: {formatRupiah(budgetInfo.totalBudget)}
              </span>
            </div>
            <div className={`w-full rounded-full h-4 ${darkMode ? 'bg-gray-700' : 'bg-gray-200'}`}>
              <div
                className={`h-4 rounded-full transition-all ${
                  budgetInfo.percentage >= 100
                    ? 'bg-red-500'
                    : budgetInfo.percentage >= 80
                    ? 'bg-orange-500'
                    : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min(budgetInfo.percentage, 100)}%` }}
              />
            </div>
            <p className={`text-sm mt-2 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              {budgetInfo.percentage.toFixed(1)}% dari budget terpakai
            </p>
          </div>
        )}

        {/* Quick Actions */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <Link
            href="/add"
            className="bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl p-4 text-center transition shadow"
          >
            <span className="text-2xl block mb-1">➕</span>
            <span className="font-bold text-sm">Tambah</span>
          </Link>
          <Link
            href="/transactions"
            className="bg-blue-500 hover:bg-blue-600 text-white rounded-xl p-4 text-center transition shadow"
          >
            <span className="text-2xl block mb-1">📋</span>
            <span className="font-bold text-sm">Riwayat</span>
          </Link>
          <Link
    href="/savings"
    className="bg-orange-500 hover:bg-orange-600 text-white rounded-xl p-4 text-center transition shadow"
  >
    <span className="text-2xl block mb-1">🎯</span>
    <span className="font-bold text-sm">Tabungan</span>
  </Link>
  <Link href="/comparison" className="bg-pink-500 hover:bg-pink-600 text-white rounded-xl p-3 sm:p-4 text-center transition shadow">
    <span className="text-xl sm:text-2xl block mb-1">📈</span>
    <span className="font-bold text-xs sm:text-sm">Compare</span>
  </Link>
  <Link href="/recurring" className="bg-teal-500 hover:bg-teal-600 text-white rounded-xl p-3 sm:p-4 text-center transition shadow">
    <span className="text-xl sm:text-2xl block mb-1">🔄</span>
    <span className="font-bold text-xs sm:text-sm">Auto</span>
  </Link>
          <Link
            href="/budget"
            className="bg-purple-500 hover:bg-purple-600 text-white rounded-xl p-4 text-center transition shadow"
          >
            <span className="text-2xl block mb-1">📊</span>
            <span className="font-bold text-sm">Budget</span>
          </Link>
        </div>

        {/* Recent Transactions */}
        <div className={`rounded-xl shadow-md p-6 ${
          darkMode ? 'bg-gray-800' : 'bg-white'
        }`}>
          <div className="flex justify-between items-center mb-4">
            <h2 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-800'}`}>
              Transaksi Terbaru
            </h2>
            <Link
              href="/transactions"
              className={darkMode ? 'text-emerald-400' : 'text-emerald-600'}
            >
              Lihat Semua →
            </Link>
          </div>

          {loading ? (
            <p className={`text-center py-4 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
              Loading...
            </p>
          ) : monthData.recentTransactions.length === 0 ? (
            <div className="text-center py-8">
              <p className={`mb-2 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                Belum ada transaksi bulan ini
              </p>
              <Link
                href="/add"
                className={darkMode ? 'text-emerald-400' : 'text-emerald-600'}
              >
                + Catat transaksi pertama
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {monthData.recentTransactions.map((t) => (
                <div
                  key={t.id}
                  className={`flex justify-between items-center py-3 border-b last:border-0 ${
                    darkMode ? 'border-gray-700' : 'border-gray-100'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">
                      {t.type === 'income' ? '💰' : '💸'}
                    </span>
                    <div>
                      <p className={`font-semibold ${darkMode ? 'text-white' : 'text-gray-800'}`}>
                        {t.category}
                      </p>
                      <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                        {new Date(t.date).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                        })}
                        {t.note && ` - ${t.note}`}
                      </p>
                    </div>
                  </div>
                  <span className={`font-bold ${
                    t.type === 'income' 
                      ? darkMode ? 'text-emerald-400' : 'text-emerald-600'
                      : darkMode ? 'text-red-400' : 'text-red-600'
                  }`}>
                    {t.type === 'income' ? '+' : '-'} {formatRupiah(t.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Mobile FAB */}
        <Link
          href="/add"
          className="fixed bottom-20 right-4 md:hidden bg-emerald-500 hover:bg-emerald-600 text-white rounded-full w-16 h-16 flex items-center justify-center text-3xl shadow-xl transition"
        >
          +
        </Link>
      </div>
    </Layout>
  )
}
