import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    __APP_SESSION_ID__: JSON.stringify(Date.now().toString() + Math.random().toString(36).substring(2))
  }
})
