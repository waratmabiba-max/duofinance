// components/EmptyState.js
import Link from 'next/link'

export default function EmptyState({ 
  icon = '📭', 
  title = 'Belum ada data', 
  description = 'Mulai tambahkan data pertama Anda',
  actionText = 'Tambah Data',
  actionLink = '/add'
}) {
  return (
    <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-xl shadow transition-colors">
      <div className="text-6xl mb-4">{icon}</div>
      <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-2">{title}</h3>
      <p className="text-gray-500 dark:text-gray-400 mb-4">{description}</p>
      {actionLink && (
        <Link
          href={actionLink}
          className="inline-block bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-2 rounded-lg transition"
        >
          {actionText}
        </Link>
      )}
    </div>
  )
}
