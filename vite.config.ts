import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // The API and uploaded files come from the Cloudflare dev server (npm run dev:api).
    // If it isn't running, the site falls back to its bundled content.
    proxy: {
      '/api': 'http://localhost:8788',
      '/media': 'http://localhost:8788',
    },
  },
})
