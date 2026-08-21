// pages/add.js
import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useRouter } from 'next/router'
import Layout from '../components/Layout'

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
    { name: 'Lainnya', icon: '📦' },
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
    const today = new Date()
    return today.toISOString().split('T')[0]
  })
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  const filteredCategories = categories[type]

  // Format angka ke Rupiah
  const formatRupiah = (angka) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(angka || 0)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    
    if (!category) {
      alert('Pilih kategori dulu!')
      return
    }

    if (!amount || parseFloat(amount) <= 0) {
      alert('Jumlah harus lebih dari 0!')
      return
    }

    setLoading(true)

    const { data, error } = await supabase
      .from('transactions')
      .insert([
        {
          user_id: user.id,
          type,
          amount: parseFloat(amount),
          category,
          note: note || null,
          date,
        },
      ])
      .select()

    if (error) {
      alert('Gagal menyimpan: ' + error.message)
      console.error('Error:', error)
      setLoading(false)
    } else {
      console.log('Transaksi berhasil disimpan:', data)
      
      // Tampilkan success message
      setSuccess(true)
      setLoading(false)
      
      // Reset form setelah 2 detik
      setTimeout(() => {
        setAmount('')
        setCategory('')
        setNote('')
        setDate(new Date().toISOString().split('T')[0])
        setSuccess(false)
      }, 2000)
    }
  }

  return (
    <Layout>
      <div className="py-6 max-w-lg mx-auto">
        <h1 className="text-2xl font-bold text-gray-800 mb-6">
          ➕ Tambah Transaksi
        </h1>

        {/* Success Message - Fixed Position */}
        {success && (
          <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50">
            <div className="bg-emerald-500 text-white px-6 py-4 rounded-xl shadow-2xl flex items-center gap-3 animate-bounce">
              <span className="text-3xl">✅</span>
              <div>
                <p className="font-bold text-lg">Transaksi Berhasil!</p>
                <p className="text-sm text-emerald-100">
                  {type === 'expense' ? 'Pengeluaran' : 'Pemasukan'} sebesar {formatRupiah(amount)} telah disimpan
                </p>
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-md p-6">
          {/* Tipe Transaksi */}
          <div className="mb-6">
            <label className="block text-gray-700 font-bold mb-2">
              Tipe Transaksi
            </label>
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => {
                  setType('expense')
                  setCategory('')
                }}
                className={`py-3 rounded-lg font-bold transition ${
                  type === 'expense'
                    ? 'bg-red-500 text-white shadow-lg'
                    : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                }`}
              >
                💸 Pengeluaran
              </button>
              <button
                type="button"
                onClick={() => {
                  setType('income')
                  setCategory('')
                }}
                className={`py-3 rounded-lg font-bold transition ${
                  type === 'income'
                    ? 'bg-emerald-500 text-white shadow-lg'
                    : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                }`}
              >
                💰 Pemasukan
              </button>
            </div>
          </div>

          {/* Jumlah */}
          <div className="mb-6">
            <label className="block text-gray-700 font-bold mb-2">
              Jumlah Uang
            </label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3 py-3 border border-gray-300 rounded-lg text-2xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="50000"
              required
              min="0"
              step="1000"
            />
            {amount && (
              <p className="text-gray-600 mt-2 text-lg">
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
                  className={`p-3 rounded-lg text-center transition ${
                    category === cat.name
                      ? 'bg-emerald-500 text-white shadow-lg'
                      : 'bg-gray-100 hover:bg-gray-200'
                  }`}
                >
                  <span className="text-2xl block mb-1">{cat.icon}</span>
                  <span className="text-xs">{cat.name}</span>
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
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              required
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
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              rows="3"
              placeholder="Contoh: Makan siang di warung padang"
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className={`w-full text-white font-bold py-3 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed ${
              type === 'expense'
                ? 'bg-red-500 hover:bg-red-600'
                : 'bg-emerald-500 hover:bg-emerald-600'
            }`}
          >
            {loading ? 'Menyimpan...' : '💾 Simpan Transaksi'}
          </button>

          {/* Quick Fill Buttons */}
          <div className="mt-4 grid grid-cols-4 gap-2">
            {[10000, 20000, 50000, 100000].map((quickAmount) => (
              <button
                key={quickAmount}
                type="button"
                onClick={() => setAmount(quickAmount.toString())}
                className="py-2 px-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-semibold text-gray-700 transition"
              >
                {quickAmount >= 1000 ? `${quickAmount/1000}rb` : quickAmount}
              </button>
            ))}
          </div>
        </form>
      </div>
    </Layout>
  )
}
