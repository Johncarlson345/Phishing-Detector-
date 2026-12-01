function getTier(confidence) {
    if (confidence >= 0.8) {
        return 'high'
    }
    if (confidence >= 0.6) {
        return 'moderate'
    }
    return 'low'
}

function ResultCard({ result }) {
    if (result.error) {
        return (
            <div className="result-card error">
                <p className="result-label">Scan failed</p>
                <p className="result-verdict">{result.error}</p>
            </div>
        )
    }

    const isLegit = result.prediction === 'Legitimate'
    const tier = getTier(result.confidence)
    const verdict = tier === 'low' ? 'Undetermined' : result.prediction
    const status = tier === 'low' ? 'undetermined' : isLegit ? 'legitimate' : 'phishing'
    const note =
        tier === 'moderate'
            ? isLegit
                ? 'Leaning legitimate, but not fully certain. Proceed with caution.'
                : 'Leaning phishing, but not fully certain. Proceed with caution.'
            : tier === 'low'
                ? 'The model can’t confidently classify this URL. Use your own judgment before clicking.'
                : null
    const confidence = (result.confidence * 100).toFixed(1)

    return (
        <div className={`result-card ${status} ${tier}`}>
            <p className="result-label">Scan result</p>
            <div className="result-summary">
                <p className="result-verdict">{verdict}</p>
                <p className="result-confidence">{confidence}% confidence</p>
            </div>
            <meter className="confidence-meter" aria-label="Model confidence" max="100" value={confidence} />
            {note && <p className="result-note">{note}</p>}
        </div>
    )
}

function Results({ result }) {
    return (
        <div className="result-panel" role="status">
            {result && <ResultCard result={result} />}
        </div>
    )
}

export default Results
