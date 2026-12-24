import { defineConfig } from 'vitest/config'

export default defineConfig({
  // tsconfig leaves JSX untouched for Next; component tests need it compiled.
  esbuild: { jsx: 'automatic' },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
})
