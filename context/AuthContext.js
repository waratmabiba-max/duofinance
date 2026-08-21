// context/AuthContext.js
import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useRouter } from 'next/router'

const AuthContext = createContext({})

// Mapping email ke nama
const USER_NAMES = {
  'waratmabiba@gmail.com': '👨 Suami',
  'nisadinifebriana92@gmail.com': '👩 Istri',
  // Tambahkan email lain jika perlu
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
          // Set nama berdasarkan email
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
    
    // Set nama setelah login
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
