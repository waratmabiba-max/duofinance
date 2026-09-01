// pages/comparison.js
import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import Layout from '../components/Layout'
import LoadingSpinner from '../components/LoadingSpinner'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, 
  Tooltip, Legend, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell
} from 'recharts'

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#FF6B6B', '#4ECDC4']

export default function Comparison() {
  const [comparisonData, setComparisonData] = useState({
    currentMonth: '',
    previousMonth: '',
    currentTotal: 0,
    previousTotal: 0,
    difference: 0,
    percentageChange: 0,
    categoryComparison: [],
    monthlyTrend: [],
  })
  const [loading, setLoading] = useState(true)
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  })

  useEffect(() => {
    fetchComparisonData()
  }, [selectedMonth])

  async function fetchComparisonData() {
    setLoading(true)

    // Hitung bulan sebelumnya
    const [year, month] = selectedMonth.split('-')
    const prevDate = new Date(parseInt(year), parseInt(month) - 2, 1)
    const previousMonth = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`

    // Fetch transaksi bulan ini
    const { data: currentTransactions } = await supabase
      .from('transactions')
      .select('*')
      .gte('date', `${selectedMonth}-01`)
      .lte('date', `${selectedMonth}-${(() => { const [y, m] = selectedMonth.split('-'); return String(new Date(parseInt(y), parseInt(m), 0).getDate()).padStart(2, '0'); })()}`)

    // Fetch transaksi bulan lalu
    const { data: previousTransactions } = await supabase
      .from('transactions')
      .select('*')
      .gte('date', `${previousMonth}-01`)
      .lte('date', `${previousMonth}-${(() => { const [y, m] = previousMonth.split('-'); return String(new Date(parseInt(y), parseInt(m), 0).getDate()).padStart(2, '0'); })()}`)

    // Fetch 6 bulan terakhir untuk tren
    const sixMonthsAgo = new Date(parseInt(year), parseInt(month) - 7, 1)
    const sixMonthsAgoStr = `${sixMonthsAgo.getFullYear()}-${String(sixMonthsAgo.getMonth() + 1).padStart(2, '0')}`

    const { data: allTransactions } = await supabase
      .from('transactions')
      .select('*')
      .gte('date', `${sixMonthsAgoStr}-01`)
      .lte('date', `${selectedMonth}-${(() => { const [y, m] = selectedMonth.split('-'); return String(new Date(parseInt(y), parseInt(m), 0).getDate()).padStart(2, '0'); })()}`)
      .order('date', { ascending: true })

    // Hitung total pengeluaran
    const currentExpense = (currentTransactions || [])
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0)

    const previousExpense = (previousTransactions || [])
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0)

    const currentIncome = (currentTransactions || [])
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0)

    const previousIncome = (previousTransactions || [])
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0)

    // Hitung perbedaan
    const difference = currentExpense - previousExpense
    const percentageChange = previousExpense > 0 
      ? ((difference / previousExpense) * 100) 
      : 0

    // Kategori perbandingan
    const getCategoryMap = (transactions) => {
      const map = {}
      transactions.filter(t => t.type === 'expense').forEach(t => {
        map[t.category] = (map[t.category] || 0) + t.amount
      })
      return map
    }

    const currentCategories = getCategoryMap(currentTransactions || [])
    const previousCategories = getCategoryMap(previousTransactions || [])

    const allCategories = [...new Set([
      ...Object.keys(currentCategories),
      ...Object.keys(previousCategories)
    ])]

    const categoryComparison = allCategories.map(category => ({
      category,
      current: currentCategories[category] || 0,
      previous: previousCategories[category] || 0,
      difference: (currentCategories[category] || 0) - (previousCategories[category] || 0),
    })).sort((a, b) => b.current - a.current)

    // Tren bulanan
    const monthlyMap = {}
    const allMonths = getLastMonths(6, selectedMonth)
    
    allMonths.forEach(month => {
      monthlyMap[month] = { month, income: 0, expense: 0 }
    })

    ;(allTransactions || []).forEach(t => {
      const monthKey = t.date.slice(0, 7)
      if (monthlyMap[monthKey]) {
        if (t.type === 'income') {
          monthlyMap[monthKey].income += t.amount
        } else {
          monthlyMap[monthKey].expense += t.amount
        }
      }
    })

    const monthlyTrend = Object.values(monthlyMap)
      .sort((a, b) => a.month.localeCompare(b.month))
      .map(item => ({
        ...item,
        monthLabel: formatMonthLabel(item.month),
      }))

    setComparisonData({
      currentMonth: selectedMonth,
      previousMonth,
      currentTotal: currentExpense,
      previousTotal: previousExpense,
      currentIncome,
      previousIncome,
      difference,
      percentageChange,
      categoryComparison,
      monthlyTrend,
    })
    setLoading(false)
  }

  function getLastMonths(count, endMonth) {
    const [year, month] = endMonth.split('-')
    const months = []
    const date = new Date(parseInt(year), parseInt(month) - 1, 1)

    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(date.getFullYear(), date.getMonth() - i, 1)
      months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
    }

    return months
  }

  function formatMonthLabel(monthStr) {
    const [year, month] = monthStr.split('-')
    const date = new Date(parseInt(year), parseInt(month) - 1, 1)
    return date.toLocaleDateString('id-ID', { month: 'short', year: '2-digit' })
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
      return `${(angka / 1000000).toFixed(1)}jt`
    } else if (angka >= 1000) {
      return `${(angka / 1000).toFixed(0)}rb`
    }
    return `${angka}`
  }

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
        <h1 className="text-2xl font-bold text-gray-800 mb-6">
          📊 Perbandingan Bulanan
        </h1>

        {/* Month Selector */}
        <div className="mb-6">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-4 py-2 border-2 border-gray-300 bg-white rounded-lg"
            style={{ backgroundColor: '#ffffff', color: '#000000' }}
          >
            {generateMonthOptions().map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <LoadingSpinner text="Memuat perbandingan..." />
        ) : (
          <>
            {/* Summary Comparison */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div className="bg-white rounded-xl shadow-md p-6">
                <h2 className="text-lg font-bold text-gray-800 mb-4">
                  💸 Total Pengeluaran
                </h2>
                <div className="space-y-3">
                  <div>
                    <p className="text-xs text-gray-500">Bulan Ini</p>
                    <p className="text-2xl font-bold text-red-600">
                      {formatRupiah(comparisonData.currentTotal)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Bulan Lalu</p>
                    <p className="text-xl font-semibold text-gray-600">
                      {formatRupiah(comparisonData.previousTotal)}
                    </p>
                  </div>
                  <div className="pt-3 border-t">
                    <p className="text-xs text-gray-500">Perbedaan</p>
                    <p className={`text-xl font-bold ${
                      comparisonData.difference > 0 
                        ? 'text-red-600' 
                        : comparisonData.difference < 0 
                          ? 'text-emerald-600' 
                          : 'text-gray-600'
                    }`}>
                      {comparisonData.difference > 0 ? '📈' : comparisonData.difference < 0 ? '📉' : '➡️'}{' '}
                      {formatRupiah(Math.abs(comparisonData.difference))}
                      {comparisonData.difference > 0 ? ' (Naik)' : comparisonData.difference < 0 ? ' (Turun)' : ' (Sama)'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-md p-6">
                <h2 className="text-lg font-bold text-gray-800 mb-4">
                  💰 Total Pemasukan
                </h2>
                <div className="space-y-3">
                  <div>
                    <p className="text-xs text-gray-500">Bulan Ini</p>
                    <p className="text-2xl font-bold text-emerald-600">
                      {formatRupiah(comparisonData.currentIncome)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Bulan Lalu</p>
                    <p className="text-xl font-semibold text-gray-600">
                      {formatRupiah(comparisonData.previousIncome)}
                    </p>
                  </div>
                  <div className="pt-3 border-t">
                    <p className="text-xs text-gray-500">Selisih</p>
                    <p className="text-xl font-bold">
                      {formatRupiah(comparisonData.currentIncome - comparisonData.previousIncome)}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Percentage Change */}
            <div className={`rounded-xl p-6 mb-6 text-white ${
              comparisonData.percentageChange > 0 
                ? 'bg-red-500' 
                : comparisonData.percentageChange < 0 
                  ? 'bg-emerald-500' 
                  : 'bg-gray-500'
            }`}>
              <h2 className="text-lg font-bold mb-2">📊 Analisis</h2>
              <p className="text-3xl font-bold">
                {comparisonData.percentageChange > 0 ? '+' : ''}
                {comparisonData.percentageChange.toFixed(1)}%
              </p>
              <p className="mt-2">
                {comparisonData.percentageChange > 0 
                  ? '⚠️ Pengeluaran naik dibanding bulan lalu. Perlu perhatian!'
                  : comparisonData.percentageChange < 0 
                    ? '🎉 Pengeluaran turun dibanding bulan lalu. Pertahankan!'
                    : '➡️ Pengeluaran sama dengan bulan lalu.'}
              </p>
            </div>

            {/* Category Comparison */}
            {comparisonData.categoryComparison.length > 0 && (
              <div className="bg-white rounded-xl shadow-md p-6 mb-6">
                <h2 className="text-xl font-bold text-gray-800 mb-4">
                  📊 Perbandingan per Kategori
                </h2>
                <div className="h-96">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={comparisonData.categoryComparison}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="category" />
                      <YAxis tickFormatter={(value) => formatShortRupiah(value)} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend />
                      <Bar dataKey="previous" fill="#94a3b8" name="Bulan Lalu" />
                      <Bar dataKey="current" fill="#0088FE" name="Bulan Ini" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Detail Kategori */}
            {comparisonData.categoryComparison.length > 0 && (
              <div className="bg-white rounded-xl shadow-md p-6 mb-6">
                <h2 className="text-xl font-bold text-gray-800 mb-4">
                  🔍 Detail Perubahan per Kategori
                </h2>
                <div className="space-y-3">
                  {comparisonData.categoryComparison.map((cat) => (
                    <div key={cat.category} className="flex items-center justify-between py-2 border-b last:border-0">
                      <div>
                        <p className="font-semibold text-gray-800">{cat.category}</p>
                        <p className="text-xs text-gray-500">
                          Bulan lalu: {formatRupiah(cat.previous)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-gray-800">
                          {formatRupiah(cat.current)}
                        </p>
                        <p className={`text-xs font-semibold ${
                          cat.difference > 0 
                            ? 'text-red-600' 
                            : cat.difference < 0 
                              ? 'text-emerald-600' 
                              : 'text-gray-500'
                        }`}>
                          {cat.difference > 0 ? '▲' : cat.difference < 0 ? '▼' : '●'}{' '}
                          {formatRupiah(Math.abs(cat.difference))}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Monthly Trend */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4">
                📈 Tren 6 Bulan Terakhir
              </h2>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={comparisonData.monthlyTrend}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="monthLabel" />
                    <YAxis tickFormatter={(value) => formatShortRupiah(value)} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend />
                    <Line 
                      type="monotone" 
                      dataKey="income" 
                      stroke="#00C49F" 
                      name="Pemasukan"
                      strokeWidth={2}
                      dot={{ r: 4 }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="expense" 
                      stroke="#FF8042" 
                      name="Pengeluaran"
                      strokeWidth={2}
                      dot={{ r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </>
        )}
      </div>
    </Layout>
  )
}
