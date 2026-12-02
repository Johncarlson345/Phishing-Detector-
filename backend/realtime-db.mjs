import { readFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { neon } from '@neondatabase/serverless'

async function main() {
  const action = process.argv[2]
  if (!process.env.DATABASE_URL || !['migrate', 'insert'].includes(action)) {
    throw new Error('Missing database configuration or command')
  }

  const sql = neon(process.env.DATABASE_URL)
  if (action === 'migrate') {
    const ddl = await readFile(new URL('./realtime-updates.sql', import.meta.url), 'utf8')
    await sql.query(ddl)
    console.log('Live updates table is ready.')
    return
  }

  const message = `Realtime test ${randomUUID()}`
  const [row] = await sql`
    INSERT INTO public.phish_app_updates (message)
    VALUES (${message})
    RETURNING id, message
  `
  console.log(JSON.stringify(row))
}

main().catch(() => {
  console.error('Neon database operation failed. Check the connection and table setup.')
  process.exitCode = 1
})
