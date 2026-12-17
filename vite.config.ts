/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type ProxyOptions } from 'vite'
import tailwindcss from '@tailwindcss/vite'

import { cspPlugin } from './build/csp.ts'

/**
 * Proxy de `pnpm dev`: el navegador ve un solo origen (sin CORS) y las cookies del API quedan en el host del
 * sistema. Las cookies no distinguen puerto: para no compartir sesión con panel-admin en `localhost`, sirve uno de
 * los dos con `pnpm dev --host 127.0.0.1`.
 */
function createBackendProxy(targetUrl: string | undefined): Record<string, ProxyOptions> | undefined {
  if (!targetUrl) return undefined
  return { '/api': { target: new URL(targetUrl).origin, changeOrigin: true } }
}

export default defineConfig(({ mode }) => ({
  plugins: [
    // El plugin del router va antes que el de React: genera src/app/routeTree.gen.ts a partir de las rutas.
    tanstackRouter({
      target: 'react',
      autoCodeSplitting: true,
      routesDirectory: './src/app/routes',
      generatedRouteTree: './src/app/routeTree.gen.ts',
      quoteStyle: 'single',
      semicolons: false,
    }),
    react(),
    tailwindcss(),
    cspPlugin(loadEnv(mode, process.cwd()).VITE_API_URL),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5174,
    proxy: createBackendProxy(loadEnv(mode, process.cwd(), '').BACKEND_PROXY_URL),
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/testing/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
  },
}))
