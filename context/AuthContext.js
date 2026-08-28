// context/AuthContext.js
import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useRouter } from 'next/router'

const AuthContext = createContext({})

// Mapping email ke nama
const USER_NAMES = {
  'waratmabiba@gmail.com': 'Suami',
  'nisadinifebriana92@gmail.com': 'Istri',
}

// Function untuk get nama dari user_id
export function getUserNameById(userId) {
  // Ini perlu diupdate dengan user ID dari Supabase
  // Bisa cek di Supabase Dashboard → Authentication → Users
  const USER_IDS = {
    // Format: 'user_id_dari_supabase': 'Suami'
    // Nanti kita update setelah tau ID-nya
  }
  return USER_IDS[userId] || 'Unknown'
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [userName, setUserName] = useState('')
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (session) {
          setUser(session.user)
          const name = USER_NAMES[session.user.email] || session.user.email
          setUserName(name)
        } else {
          setUser(null)
          setUserName('')
        }
        setLoading(false)
      }
    )

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setUser(session.user)
        const name = USER_NAMES[session.user.email] || session.user.email
        setUserName(name)
      }
      setLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  const signIn = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    if (error) throw error
    
    const name = USER_NAMES[email] || email
    setUserName(name)
    
    return data
  }

  const signOut = async () => {
    await supabase.auth.signOut()
    setUserName('')
    router.push('/login')
  }

  const value = {
    user,
    userName,
    loading,
    signIn,
    signOut,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
