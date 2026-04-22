// Login page. Mirrors Signup but only needs email + password.
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { AuthShell } from './Signup'

export default function Login() {
  const { signIn } = useAuth()
  const { push } = useToast()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setBusy(true)
    const { error } = await signIn(email, password)
    setBusy(false)
    if (error) {
      push(error.message, 'error')
      return
    }
    push('Welcome back', 'success')
    navigate('/matches')
  }

  const inputClass =
    'w-full bg-paper border-2 border-ink/20 px-4 py-3 text-base focus:outline-none focus:border-forest transition-colors'

  return (
    <AuthShell title="Log in" subtitle="Welcome back to the pitch.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          <span className="block font-mono text-[11px] tracking-widest uppercase text-ink/60 mb-1.5">
            Email
          </span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
            placeholder="you@example.com"
          />
        </label>
        <label className="block">
          <span className="block font-mono text-[11px] tracking-widest uppercase text-ink/60 mb-1.5">
            Password
          </span>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </label>
        <button
          type="submit"
          disabled={busy}
          className="w-full bg-forest text-paper py-3.5 font-mono text-sm tracking-widest uppercase hover:bg-moss transition-colors disabled:opacity-50"
        >
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
      <p className="mt-6 text-center font-mono text-xs tracking-wide text-ink/60">
        New here?{' '}
        <Link to="/signup" className="text-tangerine underline">
          Create an account
        </Link>
      </p>
    </AuthShell>
  )
}
