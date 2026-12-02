import { useState } from 'react'
import './App.css'
import Header from './Header.jsx'
import Enter from './Enter.jsx'
import Results from './results.jsx'
import LiveUpdates from './LiveUpdates.jsx'

function App() {
  const [result, setResult] = useState(null)

  return (
    <div className="app-shell">
      <Header />
      <main>
        <section className="hero" aria-labelledby="hero-title">
          <p className="hero-label">Phishing URL checker</p>
          <h1 id="hero-title">Check the link<span> before you click.</span></h1>
          <p className="hero-description">
            Paste a suspicious URL to see how likely it is to be a phishing link.
          </p>
        </section>
        <section className="scanner" id="scanner" aria-labelledby="scanner-title">
          <Enter onResult={setResult} />
          <Results result={result} />
        </section>
        <LiveUpdates />
        <section className="about" id="about" aria-labelledby="about-title">
          <h2 id="about-title">How it works</h2>
          <p>
            A machine learning model looks for patterns associated with phishing. Each
            verdict comes with a confidence score. When confidence is low, the result is
            marked undetermined.
          </p>
        </section>
      </main>
    </div>
  )
}

export default App
