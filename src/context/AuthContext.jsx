// AuthContext — a React Context that exposes the current user + auth helpers
// to every component in the tree. This means we don't have to prop-drill `user`
// through 5 layers of components.
//
// Supabase handles the heavy lifting:
// - supabase.auth.signUp / signInWithPassword / signOut do the actual auth
// - supabase.auth.onAuthStateChange fires whenever the session changes,
//   so the UI automatically reflects login/logout in real time
// - Sessions are persisted in localStorage by Supabase, so refreshing the
//   page keeps you logged in.

import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true) // true while we check for existing session

  useEffect(() => {
    // 1. On mount, check if there's already a session stored.
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      setLoading(false)
    })

    // 2. Subscribe to future auth changes (login, logout, token refresh).
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })

    // Cleanup the subscription when the provider unmounts.
    return () => sub.subscription.unsubscribe()
  }, [])

  // --- Auth helpers the rest of the app can call ---

  const signUp = async (email, password, displayName) => {
    // Supabase creates the auth user. We stash the display name in user_metadata
    // so we can show something friendlier than an email later.
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName } },
    })
    return { data, error }
  }

  const signIn = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    return { data, error }
  }

  const signOut = async () => {
    await supabase.auth.signOut()
  }

  const value = { user, loading, signUp, signIn, signOut }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// Convenience hook — any component can do `const { user } = useAuth()`.
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
