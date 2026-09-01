// pages/add.js
import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useRouter } from 'next/router'
import Layout from '../components/Layout'
import Toast from '../components/Toast'

const categories = {
  expense: [
    { name: 'Makan & Minum', icon: '🍽️' },
    { name: 'Rumah Tangga', icon: '🏠' },
    { name: 'Transportasi', icon: '🚗' },
    { name: 'Kesehatan', icon: '💊' },
    { name: 'Hiburan', icon: '🎮' },
    { name: 'Pendidikan', icon: '📚' },
    { name: 'Belanja', icon: '🛍️' },
    { name: 'Tagihan', icon: '📄' },
    { name: 'Lainnya', icon: '📦' },
  ],
  income: [
    { name: 'Gaji', icon: '💰' },
    { name: 'Bonus', icon: '🎁' },
    { name: 'Investasi', icon: '📈' },
    { name: 'Freelance', icon: '💻' },
    { name: 'Hadiah', icon: '🎀' },
    { name: 'Saldo Awal', icon: '🏦' },
    { name: 'Lainnya', icon: '📦' },
  ],
  transfer: [
    { name: 'Transfer Antar Rekening', icon: '🔄' },
    { name: 'Tarik Tunai', icon: '🏧' },
    { name: 'Setor Tunai', icon: '💰' },
  ]
}

export default function AddTransaction() {
  const { user } = useAuth()
  const router = useRouter()
  const [type, setType] = useState('expense')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('')
  const [note, setNote] = useState('')
  const [date, setDate] = useState(() => {
    const now = new Date()
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const day = String(now.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  })
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState(null)

  const filteredCategories = categories[type]

  const formatRupiah = (angka) => {
    const num = parseInt(angka) || 0
    return 'Rp ' + num.toLocaleString('id-ID')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    
    if (!category) {
      setToast({ message: 'Pilih kategori dulu!', type: 'warning' })
      return
    }

    const amountNum = parseInt(amount) || 0
    if (amountNum <= 0) {
      setToast({ message: 'Jumlah harus lebih dari 0!', type: 'warning' })
      return
    }

    setLoading(true)

    const { data, error } = await supabase
      .from('transactions')
      .insert([
        {
          user_id: user.id,
          type,
          amount: amountNum,
          category,
          note: note || null,
          date,
        },
      ])
      .select()

    if (error) {
      console.error('Error:', error)
      setToast({ message: 'Gagal menyimpan: ' + error.message, type: 'error' })
      setLoading(false)
    } else {
      const typeLabel = type === 'expense' ? 'Pengeluaran' : type === 'income' ? 'Pemasukan' : 'Transfer'
      setToast({
        message: `${typeLabel} sebesar ${formatRupiah(amountNum)} berhasil!`,
        type: 'success'
      })
      
      setAmount('')
      setCategory('')
      setNote('')
      const now = new Date()
      const year = now.getFullYear()
      const month = String(now.getMonth() + 1).padStart(2, '0')
      const day = String(now.getDate()).padStart(2, '0')
      setDate(`${year}-${month}-${day}`)
      setLoading(false)
    }
  }

  return (
    <Layout>
      <div className="py-6 max-w-lg mx-auto">
        <h1 className="text-2xl font-bold text-gray-800 mb-6">
          ➕ Tambah Transaksi
        </h1>

        {toast && (
          <Toast
            message={toast.message}
            type={toast.type}
            onClose={() => setToast(null)}
          />
        )}

        <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-md p-6" noValidate>
          {/* Tipe Transaksi */}
          <div className="mb-6">
            <label className="block text-gray-700 font-bold mb-2">
              Tipe Transaksi
            </label>
            <div className="grid grid-cols-3 gap-2 sm:gap-4">
              <button
                type="button"
                onClick={() => {
                  setType('expense')
                  setCategory('')
                }}
                className={`py-3 rounded-lg font-bold text-sm sm:text-base border-2 ${
                  type === 'expense'
                    ? 'bg-red-500 border-red-600 text-white'
                    : 'bg-white border-gray-300 text-gray-800'
                }`}
              >
                💸 Keluar
              </button>
              <button
                type="button"
                onClick={() => {
                  setType('income')
                  setCategory('')
                }}
                className={`py-3 rounded-lg font-bold text-sm sm:text-base border-2 ${
                  type === 'income'
                    ? 'bg-emerald-500 border-emerald-600 text-white'
                    : 'bg-white border-gray-300 text-gray-800'
                }`}
              >
                💰 Masuk
              </button>
              <button
                type="button"
                onClick={() => {
                  setType('transfer')
                  setCategory('')
                }}
                className={`py-3 rounded-lg font-bold text-sm sm:text-base border-2 ${
                  type === 'transfer'
                    ? 'bg-blue-500 border-blue-600 text-white'
                    : 'bg-white border-gray-300 text-gray-800'
                }`}
              >
                🔄 Transfer
              </button>
            </div>
          </div>

          {/* Jumlah Uang */}
          <div className="mb-6">
            <label className="block text-gray-700 font-bold mb-2">
              Jumlah Uang (Rp)
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={amount}
              onChange={(e) => {
                const value = e.target.value.replace(/[^0-9]/g, '')
                setAmount(value)
              }}
              className="w-full px-3 py-3 border-2 border-gray-400 bg-white text-gray-900 rounded-lg text-2xl"
              placeholder="10000"
              required
              autoComplete="off"
              style={{ backgroundColor: '#ffffff', color: '#000000', fontSize: '16px' }}
            />
            {amount && (
              <p className="text-emerald-600 font-semibold mt-2 text-lg">
                {formatRupiah(amount)}
              </p>
            )}
          </div>

          {/* Kategori */}
          <div className="mb-6">
            <label className="block text-gray-700 font-bold mb-2">
              Kategori
            </label>
            <div className="grid grid-cols-3 gap-2">
              {filteredCategories.map((cat) => (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => setCategory(cat.name)}
                  className={`p-3 rounded-lg text-center border-2 ${
                    category === cat.name
                      ? 'bg-emerald-500 border-emerald-600 text-white'
                      : 'bg-white border-gray-300 text-gray-800'
                  }`}
                >
                  <span className="text-2xl block mb-1">{cat.icon}</span>
                  <span className="text-xs font-semibold">{cat.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Tanggal */}
          <div className="mb-6">
            <label className="block text-gray-700 font-bold mb-2">
              Tanggal
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 border-2 border-gray-400 bg-white text-gray-900 rounded-lg"
              required
              style={{ backgroundColor: '#ffffff', color: '#000000' }}
            />
          </div>

          {/* Catatan */}
          <div className="mb-6">
            <label className="block text-gray-700 font-bold mb-2">
              Catatan (Opsional)
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3 py-2 border-2 border-gray-400 bg-white text-gray-900 rounded-lg"
              rows="3"
              placeholder="Contoh: Transfer BCA ke Mandiri"
              style={{ backgroundColor: '#ffffff', color: '#000000' }}
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className={`w-full text-white font-bold py-3 rounded-lg ${
              type === 'expense'
                ? 'bg-red-500 hover:bg-red-600'
                : type === 'income'
                ? 'bg-emerald-500 hover:bg-emerald-600'
                : 'bg-blue-500 hover:bg-blue-600'
            }`}
          >
            {loading ? 'Menyimpan...' : '💾 Simpan Transaksi'}
          </button>

          {/* Quick Fill */}
          {type !== 'transfer' && (
            <div className="mt-4 grid grid-cols-4 gap-2">
              {[10000, 20000, 50000, 100000].map((quickAmount) => (
                <button
                  key={quickAmount}
                  type="button"
                  onClick={() => setAmount(quickAmount.toString())}
                  className="py-2 px-2 bg-gray-100 hover:bg-gray-200 border border-gray-300 rounded-lg text-sm font-semibold text-gray-700"
                >
                  {quickAmount >= 1000 ? `${quickAmount/1000}rb` : quickAmount}
                </button>
              ))}
            </div>
          )}
        </form>
      </div>
    </Layout>
  )
}
