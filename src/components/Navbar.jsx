// Top navigation bar. Shows:
// - The logo (which links home)
// - Links that depend on whether the user is signed in
// - A sign-out button when signed in
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await signOut()
    navigate('/')
  }

  // Shared style for nav links — highlights the active route.
  const linkClass = ({ isActive }) =>
    `font-mono text-xs tracking-widest uppercase transition-colors ${
      isActive ? 'text-tangerine' : 'text-ink hover:text-forest'
    }`

  // Display name — fall back to email if metadata is missing.
  const name =
    user?.user_metadata?.display_name || user?.email?.split('@')[0] || ''

  return (
    <header className="sticky top-0 z-30 bg-paper/90 backdrop-blur border-b border-ink/10">
      <div className="max-w-6xl mx-auto px-5 py-4 flex items-center justify-between">
        {/* Logo / home link */}
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 bg-forest relative overflow-hidden">
            {/* Little football pattern inside the logo square */}
            <div className="absolute inset-1 bg-paper rounded-full" />
            <div className="absolute inset-2 bg-forest rounded-full" />
          </div>
          <span className="font-display font-black text-2xl tracking-tight leading-none">
            PITCH
          </span>
          <span className="font-mono text-[10px] text-tangerine tracking-widest ml-1 hidden sm:inline">
            /INDOOR
          </span>
        </Link>

        {/* Right side — links + auth state */}
        <nav className="flex items-center gap-5 sm:gap-7">
          <NavLink to="/matches" className={linkClass} end>
            Matches
          </NavLink>

          {user ? (
            <>
              <NavLink to="/host" className={linkClass}>
                Host
              </NavLink>
              <NavLink to="/dashboard" className={linkClass}>
                Mine
              </NavLink>
              <div className="hidden sm:block h-6 w-px bg-ink/20" />
              <span className="hidden sm:inline font-mono text-[11px] text-moss">
                ◆ {name}
              </span>
              <button
                onClick={handleSignOut}
                className="font-mono text-xs tracking-widest uppercase text-ink/60 hover:text-rust transition-colors"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={linkClass}>
                Log in
              </NavLink>
              <Link
                to="/signup"
                className="font-mono text-xs tracking-widest uppercase bg-forest text-paper px-4 py-2 hover:bg-moss transition-colors"
              >
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}
