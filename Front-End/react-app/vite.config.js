import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { liveUpdatesHandler } from './server/live-updates.mjs'

const rootEnv = fileURLToPath(new URL('../../', import.meta.url))

export default defineConfig(({ mode }) => {
  const liveUpdates = liveUpdatesHandler(loadEnv(mode, rootEnv, ['DATABASE_URL', 'NEON_REALTIME_']))

  return {
    plugins: [
      react(),
      {
        name: 'live-updates',
        configureServer(server) {
          server.middlewares.use(liveUpdates)
        },
        configurePreviewServer(server) {
          server.middlewares.use(liveUpdates)
        },
      },
    ],
  }
})
