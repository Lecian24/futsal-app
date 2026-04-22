// Centralized Supabase client.
// We create ONE client here and reuse it everywhere — that's the standard pattern.
//
// The credentials come from environment variables (see .env.example).
// The "anon public" key is safe to ship to the browser — it's designed for that,
// and Row-Level Security policies on the database control what anyone can actually do.

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  // Helpful error early in development rather than confusing auth failures later.
  console.error(
    '[Supabase] Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. ' +
    'Create a .env file — see .env.example.'
  )
}

export const supabase = createClient(supabaseUrl, supabaseKey)
