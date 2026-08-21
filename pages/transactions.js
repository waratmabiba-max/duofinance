// pages/transactions.js
import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import Layout from '../components/Layout'
import Link from 'next/link'
import LoadingSpinner from '../components/LoadingSpinner'
import EmptyState from '../components/EmptyState'
import ConfirmDialog from '../components/ConfirmDialog'

export default function Transactions() {
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  })
  const [summary, setSummary] = useState({
    totalIncome: 0,
    totalExpense: 0,
    count: 0,
  })
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)

  useEffect(() => {
    fetchTransactions()
  }, [filter, currentMonth])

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

    if (currentMonth) {
      const startDate = `${currentMonth}-01`
      const endDate = `${currentMonth}-31`
      query = query.gte('date', startDate).lte('date', endDate)
    }

    const { data, error } = await query

    if (error) {
      console.error('Error:', error)
      alert('Gagal memuat data: ' + error.message)
    } else {
      setTransactions(data || [])
      calculateSummary(data || [])
    }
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
    }).format(angka)
  }

  // Format untuk mobile (lebih pendek)
  const formatRupiahMobile = (angka) => {
    if (angka >= 1000000) {
      return `${(angka / 1000000).toFixed(1)}jt`
    } else if (angka >= 1000) {
      return `${(angka / 1000).toFixed(0)}rb`
    }
    return angka.toString()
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

  return (
    <Layout>
      <div className="py-6">
        <h1 className="text-2xl font-bold text-gray-800 mb-6 fade-in">
          💰 Riwayat Transaksi
        </h1>

        {/* Summary Cards */}
        <div className="grid grid-cols-3 gap-2 sm:gap-4 mb-6 fade-in">
          <div className="bg-white rounded-xl shadow p-3 sm:p-4">
            <p className="text-xs text-gray-500">Transaksi</p>
            <p className="text-lg sm:text-xl font-bold text-gray-800">{summary.count}</p>
          </div>
          <div className="bg-white rounded-xl shadow p-3 sm:p-4">
            <p className="text-xs text-gray-500">Pemasukan</p>
            <p className="text-lg sm:text-xl font-bold text-emerald-600">
              {formatRupiahMobile(summary.totalIncome)}
            </p>
          </div>
          <div className="bg-white rounded-xl shadow p-3 sm:p-4">
            <p className="text-xs text-gray-500">Pengeluaran</p>
            <p className="text-lg sm:text-xl font-bold text-red-600">
              {formatRupiahMobile(summary.totalExpense)}
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow p-4 mb-6 slide-up">
          <div className="flex flex-wrap gap-2 sm:gap-3">
            <select
              value={currentMonth}
              onChange={(e) => setCurrentMonth(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg flex-1 min-w-[120px] text-sm"
            >
              {generateMonthOptions().map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <div className="flex gap-1 sm:gap-2">
              <button
                onClick={() => setFilter('all')}
                className={`px-3 sm:px-4 py-2 rounded-lg transition text-sm ${
                  filter === 'all' 
                    ? 'bg-gray-800 text-white' 
                    : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                }`}
              >
                Semua
              </button>
              <button
                onClick={() => setFilter('income')}
                className={`px-3 sm:px-4 py-2 rounded-lg transition text-sm ${
                  filter === 'income' 
                    ? 'bg-emerald-500 text-white' 
                    : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                }`}
              >
                💰 Masuk
              </button>
              <button
                onClick={() => setFilter('expense')}
                className={`px-3 sm:px-4 py-2 rounded-lg transition text-sm ${
                  filter === 'expense' 
                    ? 'bg-red-500 text-white' 
                    : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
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
              className="px-3 py-2 border border-gray-300 rounded-lg flex-1 min-w-[120px] text-sm"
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
            description="Catat transaksi pertama Anda sekarang"
            actionText="+ Tambah Transaksi"
            actionLink="/add"
          />
        ) : (
          <div className="space-y-4 sm:space-y-6">
            {Object.entries(groupedTransactions).map(([date, transactions]) => (
              <div key={date} className="fade-in">
                <h2 className="text-sm font-bold text-gray-500 mb-2 px-2">
                  {formatDate(date)}
                </h2>
                <div className="bg-white rounded-xl shadow overflow-hidden">
                  {transactions.map((t, index) => (
                    <div
                      key={t.id}
                      className={`p-3 sm:p-4 hover:bg-gray-50 transition ${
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
                          <p className="font-semibold text-gray-800 text-sm sm:text-base truncate">
                            {t.category}
                          </p>
                          {t.note && (
                            <p className="text-xs text-gray-500 truncate">
                              {t.note}
                            </p>
                          )}
                        </div>
                        
                        <div className="flex flex-col items-end gap-1 sm:gap-2 flex-shrink-0">
                          <span
                            className={`font-bold text-sm sm:text-base whitespace-nowrap ${
                              t.type === 'income' 
                                ? 'text-emerald-600' 
                                : 'text-red-600'
                            }`}
                          >
                            {t.type === 'income' ? '+' : '-'} {formatRupiahMobile(t.amount)}
                          </span>
                          <button
                            onClick={() => confirmDelete(t)}
                            className="text-gray-400 hover:text-red-500 transition p-1"
                            title="Hapus"
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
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
