import { createRealtime, rawSql } from '@neon/realtime/server'

const updates = rawSql(
  'SELECT id, message FROM public.phish_app_updates ORDER BY id DESC LIMIT 10'
)

export function liveUpdatesHandler(env) {
  return async (request, response, next) => {
    if (request.url?.split('?')[0] !== '/api/live-updates') {
      next()
      return
    }

    response.setHeader('Cache-Control', 'no-store')
    response.setHeader('Content-Type', 'application/json; charset=utf-8')

    if (request.method !== 'GET') {
      response.writeHead(405, { Allow: 'GET' }).end('{"error":"Method not allowed"}')
      return
    }

    const { DATABASE_URL, NEON_REALTIME_URL, NEON_REALTIME_SECRET } = env
    if (!DATABASE_URL || !NEON_REALTIME_URL || !NEON_REALTIME_SECRET) {
      response.writeHead(503).end('{"error":"Live updates are not configured"}')
      return
    }

    try {
      const db = decodeURIComponent(new URL(DATABASE_URL).pathname.slice(1))
      const realtime = createRealtime({ secret: NEON_REALTIME_SECRET, db })
      const query = await realtime.seal({ query: updates })
      response.end(JSON.stringify({ url: NEON_REALTIME_URL, query }))
    } catch {
      response.writeHead(500).end('{"error":"Could not start live updates"}')
    }
  }
}
