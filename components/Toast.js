// components/Toast.js
import { useEffect } from 'react'

export default function Toast({ message, type = 'success', onClose, duration = 3000 }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose()
    }, duration)

    return () => clearTimeout(timer)
  }, [onClose, duration])

  const typeStyles = {
    success: 'bg-emerald-500',
    error: 'bg-red-500',
    warning: 'bg-orange-500',
    info: 'bg-blue-500',
  }

  const typeIcons = {
    success: '✅',
    error: '❌',
    warning: '⚠️',
    info: 'ℹ️',
  }

  return (
    <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50 fade-in">
      <div className={`${typeStyles[type]} text-white px-6 py-4 rounded-xl shadow-2xl flex items-center gap-3`}>
        <span className="text-2xl">{typeIcons[type]}</span>
        <p className="font-semibold">{message}</p>
      </div>
    </div>
  )
}
