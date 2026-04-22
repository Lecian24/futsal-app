// Wraps a route to require authentication.
// If the user isn't logged in, we redirect to /login.
// While we're still checking the session on first load, show a placeholder.
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <div className="min-h-[60vh] grid place-items-center font-mono text-sm text-moss">
        loading session…
      </div>
    )
  }
  if (!user) return <Navigate to="/login" replace />
  return children
}
