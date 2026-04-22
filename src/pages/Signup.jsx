// Signup page. Uses Supabase auth under the hood (via AuthContext).
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function Signup() {
  const { signUp } = useAuth()
  const { push } = useToast()
  const navigate = useNavigate()

  // Controlled form state.
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (password.length < 6) {
      push('Password must be at least 6 characters', 'error')
      return
    }
    setBusy(true)
    const { data, error } = await signUp(email, password, name)
    setBusy(false)
    if (error) {
      push(error.message, 'error')
      return
    }
    // Supabase's default setting requires email confirmation. If that's on,
    // `data.session` will be null until they click the link.
    // For easy local dev, the setup guide tells you to disable confirmation.
    if (data.session) {
      push('Welcome aboard — lace up', 'success')
      navigate('/matches')
    } else {
      push('Account created. Check your email to confirm, then log in.', 'info')
      navigate('/login')
    }
  }

  return (
    <AuthShell title="Sign up" subtitle="Create an account to post and join matches.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Display name">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
            placeholder="e.g. Nikhiel"
          />
        </Field>
        <Field label="Email">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
            placeholder="you@example.com"
          />
        </Field>
        <Field label="Password">
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
            placeholder="min 6 characters"
          />
        </Field>
        <button
          type="submit"
          disabled={busy}
          className="w-full bg-forest text-paper py-3.5 font-mono text-sm tracking-widest uppercase hover:bg-moss transition-colors disabled:opacity-50"
        >
          {busy ? 'Creating…' : 'Create account'}
        </button>
      </form>
      <p className="mt-6 text-center font-mono text-xs tracking-wide text-ink/60">
        Already have an account?{' '}
        <Link to="/login" className="text-tangerine underline">
          Log in
        </Link>
      </p>
    </AuthShell>
  )
}

/* Small reusable pieces for both auth pages ----------------------------- */
const inputClass =
  'w-full bg-paper border-2 border-ink/20 px-4 py-3 text-base focus:outline-none focus:border-forest transition-colors'

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="block font-mono text-[11px] tracking-widest uppercase text-ink/60 mb-1.5">
        {label}
      </span>
      {children}
    </label>
  )
}

export function AuthShell({ title, subtitle, children }) {
  return (
    <div className="max-w-md mx-auto px-5 py-16 rise">
      <div className="font-mono text-xs tracking-[0.3em] text-tangerine uppercase mb-3">
        //access
      </div>
      <h1 className="font-display font-black text-5xl leading-none mb-3">{title}</h1>
      <p className="text-ink/70 mb-8">{subtitle}</p>
      {children}
    </div>
  )
}
