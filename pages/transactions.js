// pages/transactions.js
import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import Layout from '../components/Layout'
import Link from 'next/link'
import LoadingSpinner from '../components/LoadingSpinner'
import EmptyState from '../components/EmptyState'
import ConfirmDialog from '../components/ConfirmDialog'

// Mapping user ID
const USER_INFO = {
  '04d7e74c-bb9a-4bac-8934-38ebb4e83c48': { 
    name: 'Suami', 
    color: 'bg-blue-100 text-blue-700', 
    icon: '👨',
    border: 'border-blue-200',
    textColor: 'text-blue-600'
  },
  '8fbbdb7a-9a79-49bc-87b0-32690a56a4d6': { 
    name: 'Istri', 
    color: 'bg-pink-100 text-pink-700', 
    icon: '👩',
    border: 'border-pink-200',
    textColor: 'text-pink-600'
  },
}

export default function Transactions() {
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [personFilter, setPersonFilter] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date()
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    return `${year}-${month}`
  })
  const [summary, setSummary] = useState({
    totalIncome: 0,
    totalExpense: 0,
    count: 0,
  })
  const [personSummary, setPersonSummary] = useState({
    suami: { income: 0, expense: 0, count: 0 },
    istri: { income: 0, expense: 0, count: 0 },
  })
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)

  useEffect(() => {
    fetchTransactions()
  }, [filter, personFilter, currentMonth])

  async function fetchTransactions() {
    setLoading(true)
    
    let query = supabase
      .from('transactions')
      .select('*')
      .order('date', { ascending: false })
      .order('created_at', { ascending: false })

    if (filter !== 'all') {
      query = query.eq('type', filter)
    }

    if (personFilter === 'suami') {
      query = query.eq('user_id', '04d7e74c-bb9a-4bac-8934-38ebb4e83c48')
    } else if (personFilter === 'istri') {
      query = query.eq('user_id', '8fbbdb7a-9a79-49bc-87b0-32690a56a4d6')
    }

    if (currentMonth) {
      const startDate = `${currentMonth}-01`
      const [y, m] = currentMonth.split("-")
    const lastDay = new Date(parseInt(y), parseInt(m), 0).getDate()
    const endDate = `${currentMonth}-${String(lastDay).padStart(2, "0")}`
      console.log('Fetching:', startDate, 'sampai', endDate)
      query = query.gte('date', startDate).lte('date', endDate)
    }

    const { data, error } = await query

    if (error) {
      console.error('Error:', error)
      setLoading(false)
      return
    }

    const allData = data || []
    console.log('Data ditemukan:', allData.length, 'transaksi')
    setTransactions(allData)
    calculateSummary(allData)
    calculatePersonSummary(allData)
    setLoading(false)
  }

  function calculateSummary(data) {
    let totalIncome = 0
    let totalExpense = 0
    
    data.forEach((t) => {
      if (t.type === 'income') {
        totalIncome += t.amount
      } else {
        totalExpense += t.amount
      }
    })

    setSummary({
      totalIncome,
      totalExpense,
      count: data.length,
    })
  }

  function calculatePersonSummary(data) {
    const suamiData = data.filter(t => t.user_id === '04d7e74c-bb9a-4bac-8934-38ebb4e83c48')
    const istriData = data.filter(t => t.user_id === '8fbbdb7a-9a79-49bc-87b0-32690a56a4d6')

    setPersonSummary({
      suami: {
        income: suamiData.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0),
        expense: suamiData.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0),
        count: suamiData.length,
      },
      istri: {
        income: istriData.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0),
        expense: istriData.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0),
        count: istriData.length,
      },
    })
  }

  async function handleDelete() {
    if (!deleteTarget) return

    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', deleteTarget.id)

    if (error) {
      alert('Gagal menghapus: ' + error.message)
    } else {
      fetchTransactions()
    }
    setDeleteTarget(null)
  }

  function confirmDelete(transaction) {
    setDeleteTarget(transaction)
    setShowDeleteDialog(true)
  }

  function getUserInfo(userId) {
    return USER_INFO[userId] || { 
      name: 'Unknown', 
      color: 'bg-gray-100 text-gray-600', 
      icon: '❓',
      border: 'border-gray-200',
      textColor: 'text-gray-600'
    }
  }

  const filteredTransactions = transactions.filter((t) => {
    if (!searchTerm) return true
    const search = searchTerm.toLowerCase()
    return (
      t.category.toLowerCase().includes(search) ||
      (t.note && t.note.toLowerCase().includes(search)) ||
      t.amount.toString().includes(search)
    )
  })

  const groupedTransactions = filteredTransactions.reduce((groups, transaction) => {
    const date = transaction.date
    if (!groups[date]) {
      groups[date] = []
    }
    groups[date].push(transaction)
    return groups
  }, {})

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    const options = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }
    return date.toLocaleDateString('id-ID', options)
  }

  const formatRupiah = (angka) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(angka || 0)
  }

  const generateMonthOptions = () => {
    const options = []
    const now = new Date()
    for (let i = -6; i <= 2; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const label = d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
      options.push({ value, label })
    }
    options.sort((a, b) => b.value.localeCompare(a.value))
    return options
  }

  return (
    <Layout>
      <div className="py-6">
        <h1 className="text-2xl font-bold text-gray-800 mb-6">
          💰 Riwayat Transaksi
        </h1>

        {/* Month Selector - Tampilkan Bulan Terpilih */}
        <div className="mb-4 flex items-center gap-3 flex-wrap">
          <select
            value={currentMonth}
            onChange={(e) => setCurrentMonth(e.target.value)}
            className="px-4 py-2 border-2 border-gray-300 bg-white rounded-lg font-semibold"
            style={{ backgroundColor: '#ffffff', color: '#000000' }}
          >
            {generateMonthOptions().map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <span className="text-sm text-gray-500">
            Menampilkan: {(() => {
              const [y, m] = currentMonth.split('-')
              const d = new Date(parseInt(y), parseInt(m) - 1, 1)
              return d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
            })()}
          </span>
        </div>

        {/* Summary Suami & Istri */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 mb-4">
          <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-2xl">👨</span>
              <h3 className="font-bold text-blue-700">Suami</h3>
              <span className="text-xs text-blue-500">({personSummary.suami.count} transaksi)</span>
            </div>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Masuk:</span>
                <span className="font-semibold text-emerald-600">{formatRupiah(personSummary.suami.income)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Keluar:</span>
                <span className="font-semibold text-red-600">{formatRupiah(personSummary.suami.expense)}</span>
              </div>
            </div>
          </div>

          <div className="bg-pink-50 border-2 border-pink-200 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-2xl">👩</span>
              <h3 className="font-bold text-pink-700">Istri</h3>
              <span className="text-xs text-pink-500">({personSummary.istri.count} transaksi)</span>
            </div>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Masuk:</span>
                <span className="font-semibold text-emerald-600">{formatRupiah(personSummary.istri.income)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Keluar:</span>
                <span className="font-semibold text-red-600">{formatRupiah(personSummary.istri.expense)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow p-4 mb-6">
          <div className="flex gap-2 mb-3 flex-wrap">
            <button
              onClick={() => setPersonFilter('all')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold ${
                personFilter === 'all' 
                  ? 'bg-gray-800 text-white' 
                  : 'bg-gray-200 text-gray-600'
              }`}
            >
              Semua
            </button>
            <button
              onClick={() => setPersonFilter('suami')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold ${
                personFilter === 'suami' 
                  ? 'bg-blue-500 text-white' 
                  : 'bg-blue-100 text-blue-600'
              }`}
            >
              👨 Suami
            </button>
            <button
              onClick={() => setPersonFilter('istri')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold ${
                personFilter === 'istri' 
                  ? 'bg-pink-500 text-white' 
                  : 'bg-pink-100 text-pink-600'
              }`}
            >
              👩 Istri
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <div className="flex gap-1 sm:gap-2">
              <button
                onClick={() => setFilter('all')}
                className={`px-3 sm:px-4 py-2 rounded-lg text-sm ${
                  filter === 'all' 
                    ? 'bg-gray-800 text-white' 
                    : 'bg-gray-200 text-gray-600'
                }`}
              >
                Semua
              </button>
              <button
                onClick={() => setFilter('income')}
                className={`px-3 sm:px-4 py-2 rounded-lg text-sm ${
                  filter === 'income' 
                    ? 'bg-emerald-500 text-white' 
                    : 'bg-gray-200 text-gray-600'
                }`}
              >
                💰 Masuk
              </button>
              <button
                onClick={() => setFilter('expense')}
                className={`px-3 sm:px-4 py-2 rounded-lg text-sm ${
                  filter === 'expense' 
                    ? 'bg-red-500 text-white' 
                    : 'bg-gray-200 text-gray-600'
                }`}
              >
                💸 Keluar
              </button>
            </div>

            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="🔍 Cari..."
              className="px-3 py-2 border-2 border-gray-300 rounded-lg flex-1 min-w-[120px] text-sm"
              style={{ backgroundColor: '#ffffff', color: '#000000' }}
            />
          </div>
        </div>

        {/* Transaction List */}
        {loading ? (
          <LoadingSpinner text="Memuat transaksi..." />
        ) : filteredTransactions.length === 0 ? (
          <EmptyState 
            icon="💰"
            title="Belum ada transaksi"
            description={`Tidak ada transaksi untuk bulan ${currentMonth}`}
            actionText="+ Tambah Transaksi"
            actionLink="/add"
          />
        ) : (
          <div className="space-y-4 sm:space-y-6">
            {Object.entries(groupedTransactions).map(([date, transactions]) => (
              <div key={date}>
                <h2 className="text-sm font-bold text-gray-500 mb-2 px-2">
                  {formatDate(date)}
                </h2>
                <div className="bg-white rounded-xl shadow overflow-hidden">
                  {transactions.map((t, index) => {
                    const userInfo = getUserInfo(t.user_id)
                    return (
                      <div
                        key={t.id}
                        className={`p-3 sm:p-4 hover:bg-gray-50 ${
                          index !== transactions.length - 1 ? 'border-b' : ''
                        }`}
                      >
                        <div className="flex items-start gap-2 sm:gap-3">
                          <div
                            className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-lg sm:text-xl flex-shrink-0 ${
                              t.type === 'income' ? 'bg-emerald-100' : 'bg-red-100'
                            }`}
                          >
                            {t.type === 'income' ? '💰' : '💸'}
                          </div>
                          
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-gray-800 text-sm sm:text-base">
                              {t.category}
                            </p>
                            {t.note && (
                              <p className="text-xs text-gray-500 truncate">
                                {t.note}
                              </p>
                            )}
                            <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${userInfo.color} ${userInfo.border}`}>
                              {userInfo.icon} {userInfo.name}
                            </span>
                          </div>
                          
                          <div className="flex flex-col items-end gap-1 sm:gap-2 flex-shrink-0">
                            <span
                              className={`font-bold text-sm sm:text-base whitespace-nowrap ${
                                t.type === 'income' 
                                  ? 'text-emerald-600' 
                                  : 'text-red-600'
                              }`}
                            >
                              {t.type === 'income' ? '+' : '-'} {formatRupiah(t.amount)}
                            </span>
                            <button
                              onClick={() => confirmDelete(t)}
                              className="text-gray-400 hover:text-red-500 p-1"
                              title="Hapus"
                            >
                              🗑️
                            </button>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Delete Confirmation Dialog */}
        <ConfirmDialog
          isOpen={showDeleteDialog}
          onClose={() => {
            setShowDeleteDialog(false)
            setDeleteTarget(null)
          }}
          onConfirm={handleDelete}
          title="Hapus Transaksi"
          message={`Apakah Anda yakin ingin menghapus transaksi ${deleteTarget?.category} sebesar ${deleteTarget ? formatRupiah(deleteTarget.amount) : ''}?`}
          confirmText="Hapus"
          cancelText="Batal"
        />
      </div>
    </Layout>
  )
}
