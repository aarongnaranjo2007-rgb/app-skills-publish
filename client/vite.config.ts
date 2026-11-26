import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    // En local la API corre aparte; en Vercel /api es el mismo dominio.
    proxy: { '/api': 'http://localhost:3000' },
  },
})
