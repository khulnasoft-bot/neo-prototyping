import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'jsdom',
    setupFiles: ['./test/setupTests.ts'],
    globals: true,
    css: true,
    include: ['test/**/*.test.ts', 'test/**/*.test.tsx'],
    exclude: [
      'node_modules/**',
      'tests/e2e/**',
      'dist/**',
      '.next/**',
    ],
  },
  esbuild: {
    jsx: 'automatic',
    jsxDev: true,
  },
})

