import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// Configuração de testes isolada da build de produção.
// Ambiente jsdom porque os testes cobrem componentes React e fluxos de tela.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    restoreMocks: true,
    css: false,
  },
})
