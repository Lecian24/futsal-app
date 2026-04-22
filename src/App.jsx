// Top-level App component.
// Wraps the whole tree in our providers (auth + toasts), sets up the routes,
// and renders the shared Navbar.
import { Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import Navbar from './components/Navbar'
import ProtectedRoute from './components/ProtectedRoute'
import NotificationWatcher from './components/NotificationWatcher'

import Home from './pages/Home'
import Login from './pages/Login'
import Signup from './pages/Signup'
import Matches from './pages/Matches'
import MatchDetail from './pages/MatchDetail'
import HostMatch from './pages/HostMatch'
import Dashboard from './pages/Dashboard'

export default function App() {
  return (
    // Order matters: ToastProvider needs to wrap AuthProvider if auth ever
    // wants to push toasts, but we can also keep them siblings. Either works.
    <ToastProvider>
      <AuthProvider>
        {/* Invisible background listener that pops toasts on accept/decline */}
        <NotificationWatcher />

        {/* Shared chrome */}
        <Navbar />

        {/* z-index:1 so content sits above the paper grain overlay */}
        <main className="relative z-10 min-h-[calc(100vh-70px)]">
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/matches" element={<Matches />} />
            <Route path="/matches/:id" element={<MatchDetail />} />

            {/* Protected routes — auto-redirect to /login if not signed in */}
            <Route
              path="/host"
              element={
                <ProtectedRoute>
                  <HostMatch />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />

            {/* 404 fallback */}
            <Route
              path="*"
              element={
                <div className="max-w-xl mx-auto px-5 py-20 text-center">
                  <div className="font-mono text-xs tracking-[0.3em] text-tangerine uppercase mb-3">
                    //404
                  </div>
                  <h1 className="font-display font-black text-5xl mb-3">Off the pitch.</h1>
                  <p className="text-ink/70">That page doesn't exist.</p>
                </div>
              }
            />
          </Routes>
        </main>

        {/* Footer */}
        <footer className="relative z-10 border-t-2 border-ink/10 mt-10 py-6 px-5 text-center font-mono text-[11px] tracking-widest uppercase text-ink/50">
          PITCH · Indoor pickup · Built with React + Supabase
        </footer>
      </AuthProvider>
    </ToastProvider>
  )
}
