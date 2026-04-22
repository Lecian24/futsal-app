import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Standard Vite + React config — nothing fancy.
export default defineConfig({
  plugins: [react()],
})
