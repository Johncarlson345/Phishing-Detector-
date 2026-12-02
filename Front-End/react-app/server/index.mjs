import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import sirv from 'sirv'
import { liveUpdatesHandler } from './live-updates.mjs'

const assets = sirv(fileURLToPath(new URL('../dist/', import.meta.url)))
const liveUpdates = liveUpdatesHandler(process.env)
const port = Number(process.env.PORT ?? 3000)
const host = process.env.HOST ?? '127.0.0.1'

createServer((request, response) => {
  liveUpdates(request, response, () => {
    assets(request, response, () => response.writeHead(404).end())
  })
}).listen(port, host, () => {
  console.log(`Frontend listening on port ${port}`)
})
