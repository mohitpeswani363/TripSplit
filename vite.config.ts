import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    // The lazy 3D chunk (three.js + React Three Fiber, ~930 kB raw / ~250 kB gzip) only downloads
    // when a globe is shown, after the page is interactive. Everything else stays under 500 kB.
    chunkSizeWarningLimit: 1000,
    rolldownOptions: {
      output: {
        // Split the always-needed libraries into separate, long-cacheable vendor chunks.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/, priority: 3 },
            { name: 'router', test: /node_modules[\\/]react-router(-dom)?[\\/]/, priority: 2 },
            { name: 'supabase', test: /node_modules[\\/]@supabase[\\/]/, priority: 1 },
          ],
        },
      },
    },
  },
})
