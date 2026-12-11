import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const target = `http://127.0.0.1:${env.API_PORT || '3000'}`
  const proxy = { '/api': target, '/health': target }
  return {
    plugins: [react(), tailwindcss()],
    build: { outDir: mode === 'shared' ? 'dist-shared' : 'dist' },
    server: { proxy },
    preview: { proxy },
  }
})
