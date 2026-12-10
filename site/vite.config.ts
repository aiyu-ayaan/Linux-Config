/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Served from https://aiyu-ayaan.github.io/Linux-Config/ ; routes live in the hash so no 404 fallback is needed.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { fs: { allow: ['..'] } },
  test: { environment: 'node' },
})
