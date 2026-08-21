// pages/index.js
import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import Layout from '../components/Layout'
import Link from 'next/link'

export default function Dashboard() {
  const [monthData, setMonthData] = useState({
    totalIncome: 0,
    totalExpense: 0,
    balance: 0,
    recentTransactions: [],
  })
  const [loading, setLoading] = useState(true)
  const currentMonth = new Date().toISOString().slice(0, 7)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  async function fetchDashboardData() {
    setLoading(true)

    const startDate = `${currentMonth}-01`
    const endDate = `${currentMonth}-31`

    // Ambil transaksi bulan ini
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
      setLoading(false)
      return
    }

    // Hitung total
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
    setLoading(false)
  }

  const formatRupiah = (angka) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(angka)
  }

  return (
    <Layout>
      <div className="py-6">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>
          <p className="text-gray-600">
            {new Date().toLocaleDateString('id-ID', { 
              month: 'long', 
              year: 'numeric' 
            })}
          </p>
        </div>

        {/* Summary Cards */}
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

        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <Link
            href="/add"
            className="bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl p-4 text-center transition shadow"
          >
            <span className="text-2xl block mb-1">➕</span>
            <span className="font-bold">Tambah Transaksi</span>
          </Link>
          <Link
            href="/transactions"
            className="bg-blue-500 hover:bg-blue-600 text-white rounded-xl p-4 text-center transition shadow"
          >
            <span className="text-2xl block mb-1">📋</span>
            <span className="font-bold">Lihat Riwayat</span>
          </Link>
        </div>

        {/* Recent Transactions */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-gray-800">
              Transaksi Terbaru
            </h2>
            <Link
              href="/transactions"
              className="text-emerald-600 hover:text-emerald-700 text-sm"
            >
              Lihat Semua →
            </Link>
          </div>

          {loading ? (
            <div className="text-center py-4">
              <p className="text-gray-500">Loading...</p>
            </div>
          ) : monthData.recentTransactions.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500 mb-2">Belum ada transaksi bulan ini</p>
              <Link
                href="/add"
                className="text-emerald-600 hover:text-emerald-700"
              >
                + Catat transaksi pertama
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {monthData.recentTransactions.map((t) => (
                <div
                  key={t.id}
                  className="flex justify-between items-center py-3 border-b last:border-0"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">
                      {t.type === 'income' ? '💰' : '💸'}
                    </span>
                    <div>
                      <p className="font-semibold text-gray-800">{t.category}</p>
                      <p className="text-xs text-gray-500">
                        {new Date(t.date).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                        })}
                        {t.note && ` - ${t.note}`}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`font-bold ${
                      t.type === 'income' ? 'text-emerald-600' : 'text-red-600'
                    }`}
                  >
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
