// pages/savings.js
import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import Layout from '../components/Layout'
import Toast from '../components/Toast'
import ConfirmDialog from '../components/ConfirmDialog'

const goalIcons = [
  { icon: '✈️', name: 'Liburan' },
  { icon: '🏠', name: 'Rumah' },
  { icon: '🚗', name: 'Kendaraan' },
  { icon: '💍', name: 'Pernikahan' },
  { icon: '🎓', name: 'Pendidikan' },
  { icon: '🏥', name: 'Kesehatan' },
  { icon: '💰', name: 'Dana Darurat' },
  { icon: '📱', name: 'Elektronik' },
  { icon: '🎁', name: 'Hadiah' },
  { icon: '🎯', name: 'Lainnya' },
]

export default function Savings() {
  const { user } = useAuth()
  const [goals, setGoals] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingGoal, setEditingGoal] = useState(null)
  const [toast, setToast] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [customAmounts, setCustomAmounts] = useState({})
  const [formData, setFormData] = useState({
    name: '',
    target_amount: '',
    current_amount: '',
    deadline: '',
    icon: '🎯',
  })

  useEffect(() => {
    fetchGoals()
  }, [])

  async function fetchGoals() {
    setLoading(true)
    const { data, error } = await supabase
      .from('savings_goals')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error:', error)
    } else {
      setGoals(data || [])
    }
    setLoading(false)
  }

  async function handleSubmit(e) {
    e.preventDefault()

    if (!formData.name || !formData.target_amount || parseFloat(formData.target_amount) <= 0) {
      setToast({
        message: 'Lengkapi form dengan benar!',
        type: 'warning'
      })
      return
    }

    const goalData = {
      user_id: user.id,
      name: formData.name,
      target_amount: parseFloat(formData.target_amount),
      current_amount: parseFloat(formData.current_amount) || 0,
      deadline: formData.deadline || null,
      icon: formData.icon,
    }

    if (editingGoal) {
      const { error } = await supabase
        .from('savings_goals')
        .update(goalData)
        .eq('id', editingGoal.id)

      if (error) {
        setToast({ message: 'Gagal update: ' + error.message, type: 'error' })
      } else {
        setToast({ message: 'Target tabungan berhasil diupdate!', type: 'success' })
        setShowForm(false)
        setEditingGoal(null)
        fetchGoals()
      }
    } else {
      const { error } = await supabase
        .from('savings_goals')
        .insert([goalData])

      if (error) {
        setToast({ message: 'Gagal menyimpan: ' + error.message, type: 'error' })
      } else {
        setToast({ message: 'Target tabungan berhasil dibuat!', type: 'success' })
        setShowForm(false)
        fetchGoals()
      }
    }

    setFormData({
      name: '',
      target_amount: '',
      current_amount: '',
      deadline: '',
      icon: '🎯',
    })
  }

  async function handleAddMoney(goal, amount) {
    const newAmount = goal.current_amount + amount

    if (newAmount > goal.target_amount) {
      setToast({
        message: 'Melebihi target! Target: ' + formatRupiah(goal.target_amount),
        type: 'warning'
      })
      return
    }

    const { error } = await supabase
      .from('savings_goals')
      .update({ current_amount: newAmount })
      .eq('id', goal.id)

    if (error) {
      setToast({ message: 'Gagal update: ' + error.message, type: 'error' })
    } else {
      setToast({
        message: `Berhasil tambah ${formatRupiah(amount)} ke ${goal.name}!`,
        type: 'success'
      })
      fetchGoals()
    }
  }

  function handleCustomAmountChange(goalId, value) {
    setCustomAmounts({
      ...customAmounts,
      [goalId]: value
    })
  }

  function handleAddCustomMoney(goal) {
    const amount = parseFloat(customAmounts[goal.id])
    
    if (!amount || amount <= 0) {
      setToast({
        message: 'Masukkan jumlah yang valid!',
        type: 'warning'
      })
      return
    }

    handleAddMoney(goal, amount)
    
    setCustomAmounts({
      ...customAmounts,
      [goal.id]: ''
    })
  }

  async function handleDelete() {
    if (!deleteTarget) return

    const { error } = await supabase
      .from('savings_goals')
      .delete()
      .eq('id', deleteTarget.id)

    if (error) {
      setToast({ message: 'Gagal menghapus: ' + error.message, type: 'error' })
    } else {
      setToast({ message: 'Target tabungan dihapus!', type: 'success' })
      fetchGoals()
    }
    setDeleteTarget(null)
  }

  function editGoal(goal) {
    setEditingGoal(goal)
    setFormData({
      name: goal.name,
      target_amount: goal.target_amount.toString(),
      current_amount: goal.current_amount.toString(),
      deadline: goal.deadline || '',
      icon: goal.icon,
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

  function getProgress(goal) {
    if (!goal.target_amount) return 0
    return Math.min((goal.current_amount / goal.target_amount) * 100, 100)
  }

  function getStatus(goal) {
    if (goal.current_amount >= goal.target_amount) {
      return { text: '🎉 Tercapai!', color: 'text-emerald-600' }
    }
    if (goal.deadline) {
      const now = new Date()
      const deadline = new Date(goal.deadline)
      if (deadline < now) {
        return { text: '⏰ Melewati deadline', color: 'text-red-600' }
      }
    }
    return { text: '💪 Sedang menabung', color: 'text-blue-600' }
  }

  return (
    <Layout>
      <div className="py-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-800">
            🎯 Target Tabungan
          </h1>
          <button
            onClick={() => {
              setEditingGoal(null)
              setFormData({
                name: '',
                target_amount: '',
                current_amount: '',
                deadline: '',
                icon: '🎯',
              })
              setShowForm(!showForm)
            }}
            className="bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 rounded-lg transition"
          >
            {showForm ? '✕ Tutup' : '+ Tambah Target'}
          </button>
        </div>

        {toast && (
          <Toast
            message={toast.message}
            type={toast.type}
            onClose={() => setToast(null)}
          />
        )}

        {/* Form */}
        {showForm && (
          <div className="bg-white rounded-xl shadow-md p-6 mb-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4">
              {editingGoal ? '✏️ Edit Target' : '➕ Tambah Target Baru'}
            </h2>
            <form onSubmit={handleSubmit}>
              {/* Pilih Icon */}
              <div className="mb-4">
                <label className="block text-gray-700 font-bold mb-2">
                  Icon
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {goalIcons.map((item) => (
                    <button
                      key={item.icon}
                      type="button"
                      onClick={() => setFormData({ ...formData, icon: item.icon })}
                      className={`p-2 rounded-lg text-center border-2 ${
                        formData.icon === item.icon
                          ? 'bg-emerald-500 border-emerald-600'
                          : 'bg-white border-gray-300 hover:bg-gray-100'
                      }`}
                      title={item.name}
                    >
                      <span className="text-2xl">{item.icon}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Nama Target */}
              <div className="mb-4">
                <label className="block text-gray-700 font-bold mb-2">
                  Nama Target
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border-2 border-gray-300 bg-white rounded-lg"
                  placeholder="Contoh: Liburan ke Bali"
                  required
                  style={{ backgroundColor: '#ffffff', color: '#000000' }}
                />
              </div>

              {/* Target Amount */}
              <div className="mb-4">
                <label className="block text-gray-700 font-bold mb-2">
                  Target Jumlah
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 font-semibold">
                    Rp
                  </span>
                  <input
                    type="number"
                    value={formData.target_amount}
                    onChange={(e) => setFormData({ ...formData, target_amount: e.target.value })}
                    className="w-full pl-10 pr-3 py-3 border-2 border-gray-300 bg-white rounded-lg text-xl"
                    placeholder="5.000.000"
                    required
                    min="0"
                    step="100000"
                    style={{ backgroundColor: '#ffffff', color: '#000000' }}
                  />
                </div>
                {formData.target_amount && (
                  <p className="text-sm text-emerald-600 font-semibold mt-2">
                    💰 {formatRupiah(formData.target_amount)}
                  </p>
                )}
              </div>

              {/* Current Amount */}
              <div className="mb-4">
                <label className="block text-gray-700 font-bold mb-2">
                  Sudah Terkumpul
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 font-semibold">
                    Rp
                  </span>
                  <input
                    type="number"
                    value={formData.current_amount}
                    onChange={(e) => setFormData({ ...formData, current_amount: e.target.value })}
                    className="w-full pl-10 pr-3 py-3 border-2 border-gray-300 bg-white rounded-lg text-xl"
                    placeholder="0"
                    min="0"
                    step="100000"
                    style={{ backgroundColor: '#ffffff', color: '#000000' }}
                  />
                </div>
                {formData.current_amount && (
                  <p className="text-sm text-blue-600 font-semibold mt-2">
                    💵 {formatRupiah(formData.current_amount)}
                  </p>
                )}
              </div>

              {/* Deadline */}
              <div className="mb-6">
                <label className="block text-gray-700 font-bold mb-2">
                  Deadline (Opsional)
                </label>
                <input
                  type="date"
                  value={formData.deadline}
                  onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                  className="w-full px-3 py-2 border-2 border-gray-300 bg-white rounded-lg"
                  style={{ backgroundColor: '#ffffff', color: '#000000' }}
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="submit"
                  className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3 rounded-lg transition"
                >
                  {editingGoal ? '💾 Update Target' : '💾 Simpan Target'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false)
                    setEditingGoal(null)
                  }}
                  className="px-6 bg-gray-300 hover:bg-gray-400 text-gray-700 font-bold py-3 rounded-lg transition"
                >
                  Batal
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Goals List */}
        {loading ? (
          <div className="text-center py-8 text-gray-500">Loading...</div>
        ) : goals.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl shadow">
            <div className="text-5xl mb-4">🎯</div>
            <p className="text-gray-500 mb-2">Belum ada target tabungan</p>
            <button
              onClick={() => setShowForm(true)}
              className="bg-emerald-500 text-white px-6 py-2 rounded-lg hover:bg-emerald-600 transition"
            >
              + Buat Target Pertama
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {goals.map((goal) => {
              const progress = getProgress(goal)
              const status = getStatus(goal)
              const remaining = goal.target_amount - goal.current_amount

              return (
                <div key={goal.id} className="bg-white rounded-xl shadow-md p-5">
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{goal.icon}</span>
                      <div>
                        <h3 className="font-bold text-gray-800">{goal.name}</h3>
                        {goal.deadline && (
                          <p className="text-xs text-gray-500">
                            Deadline: {new Date(goal.deadline).toLocaleDateString('id-ID', {
                              day: 'numeric',
                              month: 'long',
                              year: 'numeric'
                            })}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => editGoal(goal)}
                        className="text-blue-500 hover:text-blue-700"
                        title="Edit"
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => {
                          setDeleteTarget(goal)
                          setShowDeleteDialog(true)
                        }}
                        className="text-red-500 hover:text-red-700"
                        title="Hapus"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>

                  {/* Progress */}
                  <div className="mb-3">
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600">
                        Terkumpul: {formatRupiah(goal.current_amount)}
                      </span>
                      <span className="text-gray-600">
                        Target: {formatRupiah(goal.target_amount)}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-4">
                      <div
                        className={`h-4 rounded-full transition-all ${
                          progress >= 100 ? 'bg-emerald-500' : 'bg-blue-500'
                        }`}
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className={`text-sm font-bold ${status.color}`}>
                      {status.text}
                    </span>
                    <span className="text-sm text-gray-600">
                      {progress.toFixed(1)}%
                    </span>
                  </div>

                  {/* Quick Add Money + Custom Input */}
                  {remaining > 0 && (
                    <div className="mt-4 pt-3 border-t border-gray-100">
                      <p className="text-xs text-gray-500 mb-2">Tambah tabungan:</p>
                      
                      {/* Quick Amount Buttons */}
                      <div className="flex flex-wrap gap-2 mb-3">
                        {[100000, 250000, 500000, 1000000].map((amount) => (
                          <button
                            key={amount}
                            onClick={() => handleAddMoney(goal, amount)}
                            className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 border border-gray-300 rounded-lg text-sm font-semibold text-gray-700 transition"
                          >
                            + {amount >= 1000000 ? `${amount/1000000}jt` : `${amount/1000}rb`}
                          </button>
                        ))}
                      </div>

                      {/* Custom Amount Input */}
                      <div className="flex gap-2 items-center w-full">
                        <input
                          type="number"
                          value={customAmounts[goal.id] || ''}
                          onChange={(e) => handleCustomAmountChange(goal.id, e.target.value)}
                          placeholder="Jumlah lain..."
                          className="flex-1 min-w-0 px-3 py-2 border-2 border-gray-300 bg-white rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                          min="1000"
                          step="1000"
                          style={{ backgroundColor: '#ffffff', color: '#000000' }}
                        />
                        <button
                          onClick={() => handleAddCustomMoney(goal)}
                          className="flex-shrink-0 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-sm font-bold transition whitespace-nowrap"
                        >
                          Tambah
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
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
          title="Hapus Target"
          message={`Apakah Anda yakin ingin menghapus target "${deleteTarget?.name}"?`}
          confirmText="Hapus"
          cancelText="Batal"
        />
      </div>
    </Layout>
  )
}
