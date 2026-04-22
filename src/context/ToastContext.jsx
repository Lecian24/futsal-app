// Simple toast / notification system.
// Any component can dispatch a toast via the useToast() hook:
//   const { push } = useToast(); push('Request accepted!', 'success')
//
// We keep this purposely tiny — no third-party toast library needed.

import { createContext, useCallback, useContext, useState } from 'react'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const push = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random()
    setToasts(t => [...t, { id, message, type }])
    // Auto-dismiss after 3.5 seconds.
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500)
  }, [])

  return (
    <ToastContext.Provider value={{ push }}>
      {children}
      {/* Toast stack rendered in a fixed container at the bottom */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 items-center pointer-events-none">
        {toasts.map(t => (
          <div
            key={t.id}
            className={`rise pointer-events-auto px-5 py-3 font-mono text-sm shadow-lg border-2 ${
              t.type === 'success'
                ? 'bg-forest text-paper border-forest'
                : t.type === 'error'
                ? 'bg-rust text-paper border-rust'
                : 'bg-ink text-paper border-ink'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>')
  return ctx
}
