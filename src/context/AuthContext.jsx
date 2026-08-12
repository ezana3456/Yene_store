import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { getTelegramWebApp, isTelegramMiniApp } from '../lib/telegram'

const AuthContext = createContext(undefined)

async function authenticateWithTelegram(initData) {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
  const res = await fetch(`${supabaseUrl}/functions/v1/telegram-auth`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ initData }),
  })
  const json = await res.json()
  if (!res.ok) throw new Error(json.error || 'Telegram sign-in failed')

  const { error } = await supabase.auth.verifyOtp({
    email: json.email,
    token_hash: json.token_hash,
    type: 'magiclink',
  })
  if (error) throw error
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [telegramAuthError, setTelegramAuthError] = useState(null)

  async function loadProfile(userId) {
    if (!userId) {
      setProfile(null)
      return
    }
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()
    setProfile(data ?? null)
  }

  useEffect(() => {
    async function init() {
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (session?.user) {
        setUser(session.user)
        await loadProfile(session.user.id)
        setLoading(false)
        return
      }

      // No existing session — if we're running inside Telegram, sign in
      // automatically using Telegram's identity instead of showing a
      // login form.
      if (isTelegramMiniApp()) {
        try {
          const webApp = getTelegramWebApp()
          await authenticateWithTelegram(webApp.initData)
          // supabase.auth.verifyOtp() triggers onAuthStateChange below,
          // which picks up the new session.
        } catch (err) {
          setTelegramAuthError(err.message)
        }
      }

      setLoading(false)
    }

    init()

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      loadProfile(session?.user?.id)
    })

    return () => listener.subscription.unsubscribe()
  }, [])

  async function signUp(email, password, fullName) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    })
    return { data, error }
  }

  async function signIn(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    return { data, error }
  }

  async function signOut() {
    await supabase.auth.signOut()
  }

  const value = {
    user,
    profile,
    loading,
    isAdmin: profile?.role === 'admin',
    isTelegram: isTelegramMiniApp(),
    telegramAuthError,
    signUp,
    signIn,
    signOut,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (ctx === undefined) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
