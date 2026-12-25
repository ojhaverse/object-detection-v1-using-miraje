import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Requests to /api (including the live WebSocket) go to the local FastAPI server.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': { target: 'http://127.0.0.1:8000', ws: true } },
  },
})
