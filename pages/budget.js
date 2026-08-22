// pages/budget.js
import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import Layout from '../components/Layout'

const expenseCategories = [
  { name: 'Makan & Minum', icon: '🍽️' },
  { name: 'Rumah Tangga', icon: '🏠' },
  { name: 'Transportasi', icon: '🚗' },
  { name: 'Kesehatan', icon: '💊' },
  { name: 'Hiburan', icon: '🎮' },
  { name: 'Pendidikan', icon: '📚' },
  { name: 'Belanja', icon: '🛍️' },
  { name: 'Tagihan', icon: '📄' },
  { name: 'Lainnya', icon: '📦' },
]

export default function Budget() {
  const { user } = useAuth()
  const [budgets, setBudgets] = useState([])
  const [expenses, setExpenses] = useState({})
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingBudget, setEditingBudget] = useState(null)
  const [formData, setFormData] = useState({
    category: '',
    amount: '',
  })
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  })
  const [totalBudget, setTotalBudget] = useState(0)
  const [totalExpense, setTotalExpense] = useState(0)

  useEffect(() => {
    fetchBudgets()
    fetchExpenses()
  }, [currentMonth])

  async function fetchBudgets() {
    const { data, error } = await supabase
      .from('budgets')
      .select('*')
      .eq('month', currentMonth)

    if (error) {
      console.error('Error fetching budgets:', error)
    } else {
      setBudgets(data || [])
      const total = (data || []).reduce((sum, b) => sum + b.amount, 0)
      setTotalBudget(total)
    }
  }

  async function fetchExpenses() {
    const startDate = `${currentMonth}-01`
    const endDate = `${currentMonth}-31`

    const { data, error } = await supabase
      .from('transactions')
      .select('category, amount')
      .eq('type', 'expense')
      .gte('date', startDate)
      .lte('date', endDate)

    if (error) {
      console.error('Error fetching expenses:', error)
    } else {
      // Group expenses by category
      const expenseMap = {}
      let totalExp = 0
      
      ;(data || []).forEach((t) => {
        if (expenseMap[t.category]) {
          expenseMap[t.category] += t.amount
        } else {
          expenseMap[t.category] = t.amount
        }
        totalExp += t.amount
      })

      setExpenses(expenseMap)
      setTotalExpense(totalExp)
    }
    setLoading(false)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    
    if (!formData.category || !formData.amount || parseFloat(formData.amount) <= 0) {
      alert('Lengkapi form dengan benar!')
      return
    }

    // Cek apakah sudah ada budget untuk kategori ini
    const existingBudget = budgets.find(b => b.category === formData.category)

    if (existingBudget && !editingBudget) {
      alert(`Budget untuk ${formData.category} sudah ada! Edit budget yang sudah ada.`)
      return
    }

    if (editingBudget) {
      // Update existing budget
      const { error } = await supabase
        .from('budgets')
        .update({ amount: parseFloat(formData.amount) })
        .eq('id', editingBudget.id)

      if (error) {
        alert('Gagal update: ' + error.message)
      } else {
        setShowForm(false)
        setEditingBudget(null)
        fetchBudgets()
      }
    } else {
      // Insert new budget
      const { error } = await supabase
        .from('budgets')
        .insert([
          {
            user_id: user.id,
            category: formData.category,
            amount: parseFloat(formData.amount),
            month: currentMonth,
          },
        ])

      if (error) {
        alert('Gagal menyimpan: ' + error.message)
      } else {
        setShowForm(false)
        fetchBudgets()
      }
    }

    // Reset form
    setFormData({ category: '', amount: '' })
  }

  async function deleteBudget(id) {
    if (!confirm('Hapus budget ini?')) return

    const { error } = await supabase
      .from('budgets')
      .delete()
      .eq('id', id)

    if (error) {
      alert('Gagal menghapus: ' + error.message)
    } else {
      fetchBudgets()
    }
  }

  function editBudget(budget) {
    setEditingBudget(budget)
    setFormData({
      category: budget.category,
      amount: budget.amount.toString(),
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

  function getBudgetProgress(budgetAmount, expenseAmount) {
    if (!budgetAmount) return 0
    return Math.min((expenseAmount / budgetAmount) * 100, 100)
  }

  function getProgressColor(percentage) {
    if (percentage >= 100) return 'bg-red-500'
    if (percentage >= 80) return 'bg-orange-500'
    if (percentage >= 60) return 'bg-yellow-500'
    return 'bg-emerald-500'
  }

  function getStatusText(percentage) {
    if (percentage >= 100) return '🚨 Melebihi Budget!'
    if (percentage >= 80) return '⚠️ Hampir Habis'
    if (percentage >= 60) return '👀 Perlu Perhatian'
    return '✅ Aman'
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

  const overallProgress = totalBudget > 0 ? (totalExpense / totalBudget) * 100 : 0

  return (
    <Layout>
      <div className="py-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-800">
            📊 Budget Bulanan
          </h1>
          <button
            onClick={() => {
              setEditingBudget(null)
              setFormData({ category: '', amount: '' })
              setShowForm(!showForm)
            }}
            className="bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 rounded-lg transition"
          >
            {showForm ? '✕ Tutup' : '+ Tambah Budget'}
          </button>
        </div>

        {/* Month Selector */}
        <div className="mb-6">
          <select
            value={currentMonth}
            onChange={(e) => setCurrentMonth(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg bg-white"
          >
            {generateMonthOptions().map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Overall Summary */}
        <div className="bg-gradient-to-br from-blue-500 to-blue-700 text-white rounded-xl p-6 mb-6 shadow-lg">
          <div className="flex justify-between items-center mb-4">
            <div>
              <p className="text-sm opacity-90">Total Budget</p>
              <p className="text-2xl font-bold">{formatRupiah(totalBudget)}</p>
            </div>
            <div className="text-right">
              <p className="text-sm opacity-90">Total Pengeluaran</p>
              <p className="text-2xl font-bold">{formatRupiah(totalExpense)}</p>
            </div>
          </div>
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span>Progress Keseluruhan</span>
              <span>{overallProgress.toFixed(1)}%</span>
            </div>
            <div className="w-full bg-white/30 rounded-full h-3">
              <div
                className={`h-3 rounded-full transition-all ${
                  overallProgress >= 100 ? 'bg-red-400' : 'bg-white'
                }`}
                style={{ width: `${Math.min(overallProgress, 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Form Tambah/Edit Budget */}
        {showForm && (
          <div className="bg-white rounded-xl shadow-md p-6 mb-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4">
              {editingBudget ? '✏️ Edit Budget' : '➕ Tambah Budget Baru'}
            </h2>
            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label className="block text-gray-700 font-bold mb-2">
                  Kategori
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-3 py-2 border-2 border-gray-300 bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500
                   focus:border-emerald-500"
                  required
                  disabled={editingBudget}
                >
                  <option value="">Pilih Kategori</option>
                  {expenseCategories.map((cat) => (
                    <option key={cat.name} value={cat.name}>
                      {cat.icon} {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mb-6">
                <label className="block text-gray-700 font-bold mb-2">
                  Jumlah Budget (Rp)
                </label>
                <input
                  type="number"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
         className="w-full px-3 py-3 border-2 border-gray-300 bg-white rounded-lg text-xl focus:outline-none focus:ring-2 focus:ring-emerald-500
         focus:border-emerald-500"
                  placeholder="Contoh: 1000000"
                  required
                  min="0"
                  step="10000"
                />
                {formData.amount && (
                  <p className="text-gray-600 mt-2">
                    {formatRupiah(formData.amount)}
                  </p>
                )}
              </div>

              <div className="flex gap-3">
                <button
                  type="submit"
                  className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3 rounded-lg transition"
                >
                  {editingBudget ? '💾 Update Budget' : '💾 Simpan Budget'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false)
                    setEditingBudget(null)
                    setFormData({ category: '', amount: '' })
                  }}
                  className="px-6 bg-gray-300 hover:bg-gray-400 text-gray-700 font-bold py-3 rounded-lg transition"
                >
                  Batal
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Budget List */}
        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin text-4xl mb-2">⏳</div>
            <p className="text-gray-500">Loading...</p>
          </div>
        ) : budgets.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl shadow">
            <div className="text-5xl mb-4">📊</div>
            <p className="text-gray-500 mb-2">Belum ada budget untuk bulan ini</p>
            <button
              onClick={() => setShowForm(true)}
              className="bg-emerald-500 text-white px-6 py-2 rounded-lg hover:bg-emerald-600 transition"
            >
              + Buat Budget Pertama
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {budgets.map((budget) => {
              const expenseAmount = expenses[budget.category] || 0
              const percentage = getBudgetProgress(budget.amount, expenseAmount)
              const progressColor = getProgressColor(percentage)
              const statusText = getStatusText(percentage)
              const remaining = budget.amount - expenseAmount

              const categoryIcon = expenseCategories.find(
                (c) => c.name === budget.category
              )?.icon || '📦'

              return (
                <div
                  key={budget.id}
                  className="bg-white rounded-xl shadow-md p-5 hover:shadow-lg transition"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{categoryIcon}</span>
                      <div>
                        <h3 className="font-bold text-gray-800">
                          {budget.category}
                        </h3>
                        <p className="text-xs text-gray-500">
                          Budget: {formatRupiah(budget.amount)}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => editBudget(budget)}
                        className="text-blue-500 hover:text-blue-700 transition"
                        title="Edit"
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => deleteBudget(budget.id)}
                        className="text-red-500 hover:text-red-700 transition"
                        title="Hapus"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>

                  <div className="mb-2">
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600">
                        Terpakai: {formatRupiah(expenseAmount)}
                      </span>
                      <span className="text-gray-600">
                        Sisa: {formatRupiah(remaining)}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-4">
                      <div
                        className={`${progressColor} h-4 rounded-full transition-all duration-500`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-sm font-semibold text-gray-600">
                      {percentage.toFixed(1)}%
                    </span>
                    <span
                      className={`text-sm font-bold ${
                        percentage >= 100
                          ? 'text-red-600'
                          : percentage >= 80
                          ? 'text-orange-600'
                          : 'text-emerald-600'
                      }`}
                    >
                      {statusText}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </Layout>
  )
}
