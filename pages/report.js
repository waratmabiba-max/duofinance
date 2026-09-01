// pages/report.js
import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import Layout from '../components/Layout'
import {
  PieChart, Pie, Cell, ResponsiveContainer, 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, 
  Tooltip, Legend, LineChart, Line
} from 'recharts'

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#FF6B6B', '#4ECDC4']

export default function Report() {
  const [reportData, setReportData] = useState({
    totalIncome: 0,
    totalExpense: 0,
    balance: 0,
    categoryData: [],
    dailyData: [],
    monthlyTrend: [],
    topExpenses: [],
    averageDaily: 0,
  })
  const [loading, setLoading] = useState(true)
  const [reportMonth, setReportMonth] = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  })

  useEffect(() => {
    fetchReportData()
  }, [reportMonth])

  async function fetchReportData() {
    setLoading(true)
    
    const startDate = `${reportMonth}-01`
    const [y, m] = reportMonth.split("-")
    const lastDay = new Date(parseInt(y), parseInt(m), 0).getDate()
    const endDate = `${reportMonth}-${String(lastDay).padStart(2, "0")}`

    // Fetch all transactions for the month
    const { data: transactions, error } = await supabase
      .from('transactions')
      .select('*')
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: true })

    if (error) {
      console.error('Error:', error)
      setLoading(false)
      return
    }

    let totalIncome = 0
    let totalExpense = 0
    const categoryMap = {}
    const dailyMap = {}

    transactions?.forEach((t) => {
      if (t.type === 'income') {
        totalIncome += t.amount
      } else {
        totalExpense += t.amount
        
        // Category breakdown
        if (categoryMap[t.category]) {
          categoryMap[t.category] += t.amount
        } else {
          categoryMap[t.category] = t.amount
        }
      }

      // Daily breakdown
      const day = t.date
      if (!dailyMap[day]) {
        dailyMap[day] = { date: day, income: 0, expense: 0 }
      }
      if (t.type === 'income') {
        dailyMap[day].income += t.amount
      } else {
        dailyMap[day].expense += t.amount
      }
    })

    // Convert category map to array
    const categoryData = Object.entries(categoryMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)

    // Convert daily map to array
    const dailyData = Object.values(dailyMap).sort((a, b) => 
      a.date.localeCompare(b.date)
    )

    // Get top 5 expenses
    const topExpenses = (transactions || [])
      .filter(t => t.type === 'expense')
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5)

    // Calculate average daily expense
    const daysInMonth = new Date(
      parseInt(reportMonth.split('-')[0]),
      parseInt(reportMonth.split('-')[1]),
      0
    ).getDate()
    const averageDaily = totalExpense / daysInMonth

    setReportData({
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense,
      categoryData,
      dailyData,
      topExpenses,
      averageDaily,
    })
    setLoading(false)
  }

  async function exportCSV() {
    const startDate = `${reportMonth}-01`
    const [y, m] = reportMonth.split("-")
    const lastDay = new Date(parseInt(y), parseInt(m), 0).getDate()
    const endDate = `${reportMonth}-${String(lastDay).padStart(2, "0")}`

    const { data: transactions } = await supabase
      .from('transactions')
      .select('*')
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: true })

    if (!transactions || transactions.length === 0) {
      alert('Tidak ada data untuk diexport')
      return
    }

    // Create CSV content
    let csv = 'Tanggal,Tipe,Kategori,Jumlah,Catatan\n'
    transactions.forEach((t) => {
      csv += `${t.date},${t.type},${t.category},${t.amount},"${t.note || ''}"\n`
    })

    // Download CSV
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `laporan-keuangan-${reportMonth}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  function formatRupiah(angka) {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(angka || 0)
  }

  function formatShortRupiah(angka) {
    if (angka >= 1000000) {
      return `Rp ${(angka / 1000000).toFixed(1)}jt`
    } else if (angka >= 1000) {
      return `Rp ${(angka / 1000).toFixed(0)}rb`
    }
    return `Rp ${angka}`
  }

  // Generate month options
  const generateMonthOptions = () => {
    const options = []
    const now = new Date()
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const label = d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
      options.push({ value, label })
    }
    return options
  }

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-4 rounded-lg shadow-lg border">
          <p className="font-bold text-gray-800">{label}</p>
          {payload.map((entry, index) => (
            <p key={index} style={{ color: entry.color }}>
              {entry.name}: {formatRupiah(entry.value)}
            </p>
          ))}
        </div>
      )
    }
    return null
  }

  return (
    <Layout>
      <div className="py-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-800">
            📈 Laporan Keuangan
          </h1>
          <button
            onClick={exportCSV}
            className="bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 rounded-lg transition"
          >
            📥 Export CSV
          </button>
        </div>

        {/* Month Selector */}
        <div className="mb-6">
          <select
            value={reportMonth}
            onChange={(e) => setReportMonth(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg bg-white"
          >
            {generateMonthOptions().map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin text-4xl mb-2">⏳</div>
            <p className="text-gray-500">Memuat data...</p>
          </div>
        ) : (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-white rounded-xl shadow p-4">
                <p className="text-xs text-gray-500">Pemasukan</p>
                <p className="text-lg font-bold text-emerald-600">
                  {formatRupiah(reportData.totalIncome)}
                </p>
              </div>
              <div className="bg-white rounded-xl shadow p-4">
                <p className="text-xs text-gray-500">Pengeluaran</p>
                <p className="text-lg font-bold text-red-600">
                  {formatRupiah(reportData.totalExpense)}
                </p>
              </div>
              <div className="bg-white rounded-xl shadow p-4">
                <p className="text-xs text-gray-500">Saldo</p>
                <p className={`text-lg font-bold ${
                  reportData.balance >= 0 ? 'text-blue-600' : 'text-orange-600'
                }`}>
                  {formatRupiah(reportData.balance)}
                </p>
              </div>
              <div className="bg-white rounded-xl shadow p-4">
                <p className="text-xs text-gray-500">Rata-rata Harian</p>
                <p className="text-lg font-bold text-purple-600">
                  {formatRupiah(reportData.averageDaily)}
                </p>
              </div>
            </div>

            {/* Category Pie Chart */}
            <div className="bg-white rounded-xl shadow-md p-6 mb-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4">
                Pengeluaran per Kategori
              </h2>
              {reportData.categoryData.length === 0 ? (
                <p className="text-gray-500 text-center py-8">
                  Tidak ada data pengeluaran
                </p>
              ) : (
                <div className="h-96">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={reportData.categoryData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        outerRadius={140}
                        fill="#8884d8"
                        dataKey="value"
                        label={({ name, percent }) => 
                          `${name} (${(percent * 100).toFixed(1)}%)`
                        }
                      >
                        {reportData.categoryData.map((entry, index) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={COLORS[index % COLORS.length]} 
                          />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Daily Bar Chart */}
            <div className="bg-white rounded-xl shadow-md p-6 mb-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4">
                Pengeluaran Harian
              </h2>
              {reportData.dailyData.length === 0 ? (
                <p className="text-gray-500 text-center py-8">
                  Tidak ada data transaksi
                </p>
              ) : (
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={reportData.dailyData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis 
                        dataKey="date" 
                        tickFormatter={(date) => {
                          const d = new Date(date)
                          return d.getDate().toString()
                        }}
                      />
                      <YAxis tickFormatter={(value) => formatShortRupiah(value)} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend />
                      <Bar dataKey="income" fill="#00C49F" name="Pemasukan" />
                      <Bar dataKey="expense" fill="#FF8042" name="Pengeluaran" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Top Expenses */}
            {reportData.topExpenses.length > 0 && (
              <div className="bg-white rounded-xl shadow-md p-6 mb-6">
                <h2 className="text-xl font-bold text-gray-800 mb-4">
                  🔥 Pengeluaran Terbesar
                </h2>
                <div className="space-y-3">
                  {reportData.topExpenses.map((expense, index) => (
                    <div
                      key={expense.id}
                      className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg"
                    >
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg font-bold ${
                        index === 0 ? 'bg-red-100 text-red-600' :
                        index === 1 ? 'bg-orange-100 text-orange-600' :
                        'bg-yellow-100 text-yellow-600'
                      }`}>
                        #{index + 1}
                      </div>
                      <div className="flex-1">
                        <p className="font-semibold text-gray-800">
                          {expense.category}
                        </p>
                        <p className="text-xs text-gray-500">
                          {new Date(expense.date).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'long',
                          })}
                          {expense.note && ` - ${expense.note}`}
                        </p>
                      </div>
                      <span className="font-bold text-red-600">
                        {formatRupiah(expense.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Insights */}
            <div className="bg-gradient-to-br from-purple-500 to-indigo-600 text-white rounded-xl p-6">
              <h2 className="text-xl font-bold mb-4">
                💡 Insight Keuangan
              </h2>
              <div className="space-y-3">
                {reportData.categoryData.length > 0 && (
                  <div className="bg-white/10 rounded-lg p-4">
                    <p className="text-sm">
                      Kategori pengeluaran terbesar adalah{' '}
                      <span className="font-bold">
                        {reportData.categoryData[0].name}
                      </span>{' '}
                      sebesar{' '}
                      <span className="font-bold">
                        {formatRupiah(reportData.categoryData[0].value)}
                      </span>
                      {' '}(
                      {((reportData.categoryData[0].value / reportData.totalExpense) * 100).toFixed(1)}%
                      dari total pengeluaran)
                    </p>
                  </div>
                )}
                
                {reportData.totalIncome > reportData.totalExpense && (
                  <div className="bg-white/10 rounded-lg p-4">
                    <p className="text-sm">
                      🎉 Anda menabung{' '}
                      <span className="font-bold">
                        {formatRupiah(reportData.totalIncome - reportData.totalExpense)}
                      </span>{' '}
                      bulan ini! (
                      {(((reportData.totalIncome - reportData.totalExpense) / reportData.totalIncome) * 100).toFixed(1)}%
                      dari pemasukan)
                    </p>
                  </div>
                )}

                {reportData.totalExpense > reportData.totalIncome && (
                  <div className="bg-white/10 rounded-lg p-4">
                    <p className="text-sm">
                      ⚠️ Pengeluaran melebihi pemasukan sebesar{' '}
                      <span className="font-bold">
                        {formatRupiah(reportData.totalExpense - reportData.totalIncome)}
                      </span>
                      . Pertimbangkan untuk mengurangi pengeluaran.
                    </p>
                  </div>
                )}

                {reportData.averageDaily > 0 && (
                  <div className="bg-white/10 rounded-lg p-4">
                    <p className="text-sm">
                      📊 Rata-rata pengeluaran harian: {' '}
                      <span className="font-bold">
                        {formatRupiah(reportData.averageDaily)}
                      </span>
                    </p>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </Layout>
  )
}
