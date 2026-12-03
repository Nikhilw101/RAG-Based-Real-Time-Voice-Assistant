import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// During local development the frontend runs on :5173 and the backend on :3000.
// Proxying /api and /socket.io keeps the app same-origin in every environment,
// so no localhost URL is baked into the production build.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const devApiTarget = env.VITE_DEV_API_TARGET || 'http://localhost:3000'

  return {
    plugins: [react()],
    server: {
      proxy: {
        '/api': {
          target: devApiTarget,
          changeOrigin: true,
        },
        '/socket.io': {
          target: devApiTarget,
          changeOrigin: true,
          ws: true,
        },
      },
    },
  }
})
