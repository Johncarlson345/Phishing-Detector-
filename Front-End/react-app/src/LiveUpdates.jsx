import { useEffect, useState } from 'react'
import { createRealtimeClient } from '@neon/realtime/client'
import { RealtimeProvider, useLiveQuery } from '@neon/realtime-react'

async function fetchSubscription(signal) {
  const response = await fetch('/api/live-updates', { cache: 'no-store', signal })
  if (!response.ok) {
    throw new Error('Could not start live updates')
  }
  return response.json()
}

async function refreshQuery() {
  const { query } = await fetchSubscription()
  return query
}

function UpdatesList({ query }) {
  const { data, status } = useLiveQuery(query, { refreshQuery })

  if (status === 'error' || status === 'closed') {
    return <p role="status">Live updates are unavailable.</p>
  }
  if (!data) {
    return <p role="status">Connecting to live updates…</p>
  }

  return (
    <>
      <p role="status">{status === 'live' ? 'Live' : 'Reconnecting…'}</p>
      {data.length === 0 ? <p>No updates yet.</p> : (
        <ul>
          {data.map(({ id, message }) => <li key={id}>{message}</li>)}
        </ul>
      )}
    </>
  )
}

export default function LiveUpdates() {
  const [subscription, setSubscription] = useState(null)
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    let client

    fetchSubscription(controller.signal).then(({ url, query }) => {
      if (controller.signal.aborted) return
      client = createRealtimeClient({ url })
      setSubscription({ client, query })
    }).catch(() => {
      if (!controller.signal.aborted) setUnavailable(true)
    })

    return () => {
      controller.abort()
      client?.close()
    }
  }, [])

  return (
    <section className="live-updates" aria-labelledby="live-updates-title">
      <h2 id="live-updates-title">Live updates</h2>
      {unavailable && <p role="status">Live updates are unavailable.</p>}
      {!unavailable && !subscription && <p role="status">Connecting to live updates…</p>}
      {subscription && (
        <RealtimeProvider client={subscription.client}>
          <UpdatesList query={subscription.query} />
        </RealtimeProvider>
      )}
    </section>
  )
}
