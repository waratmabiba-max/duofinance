// pages/recurring.js
import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import Layout from '../components/Layout'
import Toast from '../components/Toast'
import ConfirmDialog from '../components/ConfirmDialog'

const expenseCategories = [
  'Makan & Minum', 'Rumah Tangga', 'Transportasi', 'Kesehatan',
  'Hiburan', 'Pendidikan', 'Belanja', 'Tagihan', 'Lainnya'
]

const incomeCategories = [
  'Gaji', 'Bonus', 'Investasi', 'Freelance', 'Hadiah', 'Lainnya'
]

export default function Recurring() {
  const { user } = useAuth()
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingTransaction, setEditingTransaction] = useState(null)
  const [toast, setToast] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [formData, setFormData] = useState({
    type: 'expense',
    amount: '',
    category: '',
    note: '',
    frequency: 'monthly',
    start_date: new Date().toISOString().split('T')[0],
  })

  useEffect(() => {
    fetchRecurring()
  }, [])

  async function fetchRecurring() {
    setLoading(true)
    const { data, error } = await supabase
      .from('recurring_transactions')
      .select('*')
      .order('is_active', { ascending: false })
      .order('start_date', { ascending: true })

    if (error) {
      console.error('Error:', error)
    } else {
      setTransactions(data || [])
    }
    setLoading(false)
  }

  async function handleSubmit(e) {
    e.preventDefault()

    if (!formData.amount || parseFloat(formData.amount) <= 0 || !formData.category) {
      setToast({
        message: 'Lengkapi form dengan benar!',
        type: 'warning'
      })
      return
    }

    const transactionData = {
      user_id: user.id,
      type: formData.type,
      amount: parseFloat(formData.amount),
      category: formData.category,
      note: formData.note || null,
      frequency: formData.frequency,
      start_date: formData.start_date,
      is_active: true,
    }

    if (editingTransaction) {
      const { error } = await supabase
        .from('recurring_transactions')
        .update(transactionData)
        .eq('id', editingTransaction.id)

      if (error) {
        setToast({ message: 'Gagal update: ' + error.message, type: 'error' })
      } else {
        setToast({ message: 'Transaksi berulang diupdate!', type: 'success' })
        setShowForm(false)
        setEditingTransaction(null)
        fetchRecurring()
      }
    } else {
      const { error } = await supabase
        .from('recurring_transactions')
        .insert([transactionData])

      if (error) {
        setToast({ message: 'Gagal menyimpan: ' + error.message, type: 'error' })
      } else {
        setToast({ message: 'Transaksi berulang dibuat!', type: 'success' })
        setShowForm(false)
        fetchRecurring()
      }
    }

    setFormData({
      type: 'expense',
      amount: '',
      category: '',
      note: '',
      frequency: 'monthly',
      start_date: new Date().toISOString().split('T')[0],
    })
  }

  async function toggleActive(transaction) {
    const { error } = await supabase
      .from('recurring_transactions')
      .update({ is_active: !transaction.is_active })
      .eq('id', transaction.id)

    if (error) {
      setToast({ message: 'Gagal update: ' + error.message, type: 'error' })
    } else {
      setToast({
        message: transaction.is_active ? 'Transaksi dinonaktifkan' : 'Transaksi diaktifkan',
        type: 'success'
      })
      fetchRecurring()
    }
  }

  async function executeNow(transaction) {
    const today = new Date().toISOString().split('T')[0]

    const { error } = await supabase
      .from('transactions')
      .insert([
        {
          user_id: user.id,
          type: transaction.type,
          amount: transaction.amount,
          category: transaction.category,
          note: transaction.note ? `${transaction.note} (Auto)` : 'Transaksi berulang',
          date: today,
        },
      ])

    if (error) {
      setToast({ message: 'Gagal eksekusi: ' + error.message, type: 'error' })
    } else {
      // Update last_executed
      await supabase
        .from('recurring_transactions')
        .update({ last_executed: today })
        .eq('id', transaction.id)

      setToast({
        message: `Transaksi ${transaction.category} dieksekusi!`,
        type: 'success'
      })
      fetchRecurring()
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return

    const { error } = await supabase
      .from('recurring_transactions')
      .delete()
      .eq('id', deleteTarget.id)

    if (error) {
      setToast({ message: 'Gagal menghapus: ' + error.message, type: 'error' })
    } else {
      setToast({ message: 'Transaksi berulang dihapus!', type: 'success' })
      fetchRecurring()
    }
    setDeleteTarget(null)
  }

  function editTransaction(transaction) {
    setEditingTransaction(transaction)
    setFormData({
      type: transaction.type,
      amount: transaction.amount.toString(),
      category: transaction.category,
      note: transaction.note || '',
      frequency: transaction.frequency,
      start_date: transaction.start_date,
    })
    setShowForm(true)
  }

  function formatRupiah(angka) {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(angka || 0)
  }

  function formatDate(dateString) {
    if (!dateString) return '-'
    const date = new Date(dateString)
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    })
  }

  function getFrequencyLabel(frequency) {
    const labels = {
      daily: '📅 Harian',
      weekly: '📅 Mingguan',
      monthly: '📅 Bulanan',
    }
    return labels[frequency] || frequency
  }

  const filteredCategories = formData.type === 'expense' ? expenseCategories : incomeCategories

  return (
    <Layout>
      <div className="py-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-800">
            🔄 Transaksi Berulang
          </h1>
          <button
            onClick={() => {
              setEditingTransaction(null)
              setFormData({
                type: 'expense',
                amount: '',
                category: '',
                note: '',
                frequency: 'monthly',
                start_date: new Date().toISOString().split('T')[0],
              })
              setShowForm(!showForm)
            }}
            className="bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 rounded-lg transition"
          >
            {showForm ? '✕ Tutup' : '+ Tambah'}
          </button>
        </div>

        {toast && (
          <Toast
            message={toast.message}
            type={toast.type}
            onClose={() => setToast(null)}
          />
        )}

        {/* Info */}
        <div className="bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded-lg mb-6 text-sm">
          💡 <span className="font-bold">Tips:</span> Transaksi berulang akan dicatat otomatis setiap periode. Cocok untuk gaji, tagihan listrik, internet, dll.
        </div>

        {/* Form */}
        {showForm && (
          <div className="bg-white rounded-xl shadow-md p-6 mb-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4">
              {editingTransaction ? '✏️ Edit Transaksi' : '➕ Tambah Transaksi Berulang'}
            </h2>
            <form onSubmit={handleSubmit}>
              {/* Tipe */}
              <div className="mb-4">
                <label className="block text-gray-700 font-bold mb-2">Tipe</label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      setFormData({ ...formData, type: 'expense', category: '' })
                    }}
                    className={`py-3 rounded-lg font-bold border-2 transition ${
                      formData.type === 'expense'
                        ? 'bg-red-500 border-red-600 text-white'
                        : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    💸 Pengeluaran
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFormData({ ...formData, type: 'income', category: '' })
                    }}
                    className={`py-3 rounded-lg font-bold border-2 transition ${
                      formData.type === 'income'
                        ? 'bg-emerald-500 border-emerald-600 text-white'
                        : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    💰 Pemasukan
                  </button>
                </div>
              </div>

              {/* Jumlah */}
              <div className="mb-4">
                <label className="block text-gray-700 font-bold mb-2">Jumlah (Rp)</label>
                <input
                  type="number"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  className="w-full px-3 py-3 border-2 border-gray-300 bg-white rounded-lg text-xl"
                  placeholder="500000"
                  required
                  min="0"
                  step="1000"
                  style={{ backgroundColor: '#ffffff', color: '#000000' }}
                />
                {formData.amount && (
                  <p className="text-gray-600 mt-2">{formatRupiah(formData.amount)}</p>
                )}
              </div>

              {/* Kategori */}
              <div className="mb-4">
                <label className="block text-gray-700 font-bold mb-2">Kategori</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-3 py-2 border-2 border-gray-300 bg-white rounded-lg"
                  required
                  style={{ backgroundColor: '#ffffff', color: '#000000' }}
                >
                  <option value="">Pilih Kategori</option>
                  {filteredCategories.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              {/* Frekuensi */}
              <div className="mb-4">
                <label className="block text-gray-700 font-bold mb-2">Frekuensi</label>
                <select
                  value={formData.frequency}
                  onChange={(e) => setFormData({ ...formData, frequency: e.target.value })}
                  className="w-full px-3 py-2 border-2 border-gray-300 bg-white rounded-lg"
                  style={{ backgroundColor: '#ffffff', color: '#000000' }}
                >
                  <option value="daily">📅 Harian</option>
                  <option value="weekly">📅 Mingguan</option>
                  <option value="monthly">📅 Bulanan</option>
                </select>
              </div>

              {/* Tanggal Mulai */}
              <div className="mb-4">
                <label className="block text-gray-700 font-bold mb-2">Tanggal Mulai</label>
                <input
                  type="date"
                  value={formData.start_date}
                  onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                  className="w-full px-3 py-2 border-2 border-gray-300 bg-white rounded-lg"
                  required
                  style={{ backgroundColor: '#ffffff', color: '#000000' }}
                />
              </div>

              {/* Catatan */}
              <div className="mb-6">
                <label className="block text-gray-700 font-bold mb-2">Catatan (Opsional)</label>
                <input
                  type="text"
                  value={formData.note}
                  onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                  className="w-full px-3 py-2 border-2 border-gray-300 bg-white rounded-lg"
                  placeholder="Contoh: Tagihan listrik bulanan"
                  style={{ backgroundColor: '#ffffff', color: '#000000' }}
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="submit"
                  className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3 rounded-lg transition"
                >
                  {editingTransaction ? '💾 Update' : '💾 Simpan'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false)
                    setEditingTransaction(null)
                  }}
                  className="px-6 bg-gray-300 hover:bg-gray-400 text-gray-700 font-bold py-3 rounded-lg transition"
                >
                  Batal
                </button>
              </div>
            </form>
          </div>
        )}

        {/* List Transaksi Berulang */}
        {loading ? (
          <div className="text-center py-8 text-gray-500">Loading...</div>
        ) : transactions.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl shadow">
            <div className="text-5xl mb-4">🔄</div>
            <p className="text-gray-500 mb-2">Belum ada transaksi berulang</p>
            <button
              onClick={() => setShowForm(true)}
              className="bg-emerald-500 text-white px-6 py-2 rounded-lg hover:bg-emerald-600 transition"
            >
              + Tambah Transaksi Berulang
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {transactions.map((transaction) => (
              <div
                key={transaction.id}
                className={`bg-white rounded-xl shadow-md p-4 ${
                  !transaction.is_active ? 'opacity-60' : ''
                }`}
              >
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-xl ${
                      transaction.type === 'income' ? 'bg-emerald-100' : 'bg-red-100'
                    }`}>
                      {transaction.type === 'income' ? '💰' : '💸'}
                    </div>
                    <div>
                      <p className="font-bold text-gray-800">{transaction.category}</p>
                      <p className="text-xs text-gray-500">
                        {getFrequencyLabel(transaction.frequency)} • Mulai: {formatDate(transaction.start_date)}
                      </p>
                      {transaction.note && (
                        <p className="text-xs text-gray-400">{transaction.note}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => editTransaction(transaction)}
                      className="text-blue-500 hover:text-blue-700 p-1"
                      title="Edit"
                    >
                      ✏️
                    </button>
                    <button
                      onClick={() => {
                        setDeleteTarget(transaction)
                        setShowDeleteDialog(true)
                      }}
                      className="text-red-500 hover:text-red-700 p-1"
                      title="Hapus"
                    >
                      🗑️
                    </button>
                  </div>
                </div>

                <div className="flex justify-between items-center">
                  <span className={`font-bold text-lg ${
                    transaction.type === 'income' ? 'text-emerald-600' : 'text-red-600'
                  }`}>
                    {transaction.type === 'income' ? '+' : '-'} {formatRupiah(transaction.amount)}
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => executeNow(transaction)}
                      className="px-3 py-1 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-xs font-semibold transition"
                    >
                      ⚡ Eksekusi
                    </button>
                    <button
                      onClick={() => toggleActive(transaction)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                        transaction.is_active
                          ? 'bg-gray-200 hover:bg-gray-300 text-gray-700'
                          : 'bg-emerald-500 hover:bg-emerald-600 text-white'
                      }`}
                    >
                      {transaction.is_active ? '⏸️ Nonaktifkan' : '▶️ Aktifkan'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Delete Confirm */}
        <ConfirmDialog
          isOpen={showDeleteDialog}
          onClose={() => {
            setShowDeleteDialog(false)
            setDeleteTarget(null)
          }}
          onConfirm={handleDelete}
          title="Hapus Transaksi Berulang"
          message={`Apakah Anda yakin ingin menghapus transaksi "${deleteTarget?.category}"?`}
          confirmText="Hapus"
          cancelText="Batal"
        />
      </div>
    </Layout>
  )
}
