import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Configuração enxuta: apenas o necessário para React + TypeScript.
// A API local é consumida em http://127.0.0.1:8000 (ainda não usada na Fase 1).
export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
})
