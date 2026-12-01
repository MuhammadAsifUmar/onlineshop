/// <reference types="vitest" />
import { defineConfig } from 'vitest/config'
import path from 'path'

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    alias: {
      'server-only': path.resolve(__dirname, 'tests/mocks/empty.ts'),
    },
  },
  resolve: {
    alias: {
      'server-only': path.resolve(__dirname, 'tests/mocks/empty.ts'),
      '@': path.resolve(__dirname, 'src'),
    },
  },
})
