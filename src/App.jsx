import { useState } from 'react'
import { Terminal, Send, CheckCircle2, ShieldAlert, Code2 } from 'lucide-react'
import './App.css'

function App() {
  const [count, setCount] = useState(0)

  return (
    <div style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
      <header className="card-panel" style={{ padding: '1.5rem', marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <Terminal className="text-cyan" size={32} style={{ color: 'var(--accent-cyan)' }} />
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--text-primary)' }}>API Tester Application</h1>
          <p className="text-secondary" style={{ fontSize: '0.875rem' }}>Design System & Scaffolding Test</p>
        </div>
      </header>

      <section className="card-panel" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.125rem', marginBottom: '1rem' }}>Design Tokens & Components</h2>
        
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
          <button className="btn btn-primary" onClick={() => setCount(c => c + 1)}>
            <Send size={16} /> Primary Button ({count})
          </button>
          <button className="btn btn-secondary">
            <Code2 size={16} /> Secondary Button
          </button>
          <button className="btn btn-cyan">
            <Terminal size={16} /> Accent Cyan Button
          </button>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
          <span className="badge badge-2xx"><CheckCircle2 size={12} /> 200 OK</span>
          <span className="badge badge-3xx">304 Not Modified</span>
          <span className="badge badge-4xx"><ShieldAlert size={12} /> 404 Not Found</span>
          <span className="badge badge-5xx">500 Server Error</span>
        </div>

        <div style={{ display: 'flex', gap: '1rem', flexDirection: 'column' }}>
          <input className="input" placeholder="Enter request URL..." defaultValue="https://api.example.com/v1/resource" />
          <input className="input input-mono" placeholder="Monospace Input..." defaultValue='{"key": "value"}' />
        </div>
      </section>
    </div>
  )
}

export default App
