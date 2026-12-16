import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The dev server and preview server both forward /api to the Express server,
// so the browser can call /api/... without knowing the API port.
// Change API_URL if your backend runs on a different port.
const API_URL = process.env.API_URL || 'http://localhost:5005'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': API_URL
    }
  },
  preview: {
    port: 4173,
    proxy: {
      '/api': API_URL
    }
  }
})
