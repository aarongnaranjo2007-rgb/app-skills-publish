import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    // En local la API corre aparte; en Vercel /api es el mismo dominio.
    // changeOrigin: false conserva el Host del navegador para que la defensa CSRF (Origin = Host) acepte la petición.
    proxy: { '/api': { target: 'http://localhost:3000', changeOrigin: false, xfwd: true } },
  },
})
