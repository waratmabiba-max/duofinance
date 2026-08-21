// pages/index.js
import Layout from '../components/Layout'
import { useAuth } from '../context/AuthContext'

export default function Home() {
  const { user } = useAuth()

  return (
    <Layout>
      <div className="py-6">
        <h1 className="text-2xl font-bold text-gray-800">
          Selamat Datang! 👋
        </h1>
        <p className="text-gray-600 mt-2">
          Anda login sebagai: {user?.email}
        </p>
      </div>
    </Layout>
  )
}
