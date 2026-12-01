import { useState } from 'react'

function Enter({ onResult }) {
    const [url, setUrl] = useState('')
    const [loading, setLoading] = useState(false)

    async function handleSubmit(event) {
        event.preventDefault()
        setLoading(true)
        onResult(null)

        try {
            const response = await fetch('https://08p8c2b5me.execute-api.us-east-1.amazonaws.com/', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url }),
            })

            onResult(await response.json())
        } catch {
            onResult({ error: 'Something went wrong. Try again.' })
        } finally {
            setLoading(false)
        }
    }

    return (
        <form className="entry-form" onSubmit={handleSubmit}>
            <div className="scanner-heading">
                <h2 id="scanner-title">Scan a URL</h2>
                <p>Enter the full link you want to check.</p>
            </div>
            <label htmlFor="website">Website URL</label>
            <div className="entry-controls">
                <input
                    type="text"
                    inputMode="url"
                    id="website"
                    placeholder="https://example.com"
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={url}
                    onChange={(event) => setUrl(event.target.value)}
                    required
                />
                <button type="submit" disabled={loading}>
                    {loading ? 'Checking…' : 'Check URL'}
                </button>
            </div>
            <span className="sr-only" role="status">{loading ? 'Checking URL…' : ''}</span>
        </form>
    )
}

export default Enter
