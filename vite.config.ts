import { defineConfig, type ProxyOptions } from 'vite'
import react from '@vitejs/plugin-react'

const API = 'http://localhost:8788'

// Forward to the Cloudflare dev server, presenting the request as same-origin
// (the API refuses changes from other origins; live, the site and API share one).
const toApi: ProxyOptions = {
  target: API,
  changeOrigin: true,
  configure: (proxy) => proxy.on('proxyReq', (req) => req.getHeader('origin') && req.setHeader('origin', API)),
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // The API and uploaded files come from the Cloudflare dev server (npm run dev:api).
    // If it isn't running, the site falls back to its bundled content.
    proxy: {
      '/api': toApi,
      '/media': toApi,
    },
  },
})
